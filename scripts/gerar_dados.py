"""Gera src/dados/painel.json a partir da planilha de respostas.

Lê a planilha só localmente (biblioteca padrão) e escreve apenas contagens
somadas por combinação de filtros. Nenhuma linha individual sai daqui.
Falha (código 1) se algum número divergir dos alvos do Looker Studio.

Uso: python scripts/gerar_dados.py [caminho_xlsx]
"""
import collections
import json
import os
import re
import sys
import unicodedata
import xml.etree.ElementTree as ET
import zipfile

PLANILHA_PADRAO = 'C:/Slides/PLANILHA DE RESPOSTAS DOS QUESTIONÁRIOS.xlsx'
RAIZ = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SAIDA = os.path.join(RAIZ, 'src', 'dados', 'painel.json')
SAIDA_ABERTAS = os.path.join(RAIZ, 'src', 'dados', 'abertas.json')
ALVOS = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'alvos_looker.json')

OUTRA = 'Outra / não informado'
AFIRM = ['Concorda', 'Neutro', 'Discorda', 'Não informado']

DIMENSOES = {
    'curso': ['Administração', 'Ciências Biológicas', 'Ciências Contábeis', 'Letras – Língua Portuguesa', 'Engenharia Agrícola'],
    'turno': ['Noturno', 'Integral', 'Não informado'],
    'renda': ['Até R$ 1.621', 'R$ 1.621 a R$ 3.300', 'Acima de R$ 3.300'],
    'pnaes': ['Sim', 'Não'],
}

# índice da coluna na planilha
COL = {
    'curso': 3, 'turno': 4, 'semestre': 5, 'origem': 6, 'moradia': 7, 'deslocamento': 8,
    'cor': 9, 'ingresso': 10, 'trabalho': 11, 'renda': 12, 'subsistencia': 13,
    'conhecimento': 14, 'pnaes': 15, 'modalidades': 16, 'como_conheceu': 17,
    's4_dificuldades': 18, 's4_confio': 19, 's5_acolhido': 21, 's5_valorizado': 22,
    's6_objetivos': 24, 's6_praticas': 25, 's7_concluir': 27, 's7_abandonar': 28,
}
ABERTAS = [('Q18', 20), ('Q21', 23), ('Q24', 26), ('Q27', 29), ('Q28', 30), ('Q29', 31)]

ROTULOS_AFIRM = [
    ('s4_confio', 'S4 · Confio no meu desempenho acadêmico'),
    ('s4_dificuldades', 'S4 · Consigo lidar com dificuldades acadêmicas'),
    ('s5_acolhido', 'S5 · Sinto-me acolhido(a) na UFRA'),
    ('s5_valorizado', 'S5 · Sinto-me valorizado(a) na universidade'),
    ('s6_praticas', 'S6 · Práticas pedagógicas contribuem para a aprendizagem'),
    ('s6_objetivos', 'S6 · Vejo relação do curso com meus objetivos'),
    ('s7_abandonar', 'S7 · Já pensei em abandonar o curso'),
    ('s7_concluir', 'S7 · Pretendo concluir o curso'),
]

# (id, campo de origem, múltipla?, ordem fixa ou None = por total decrescente)
CONTAGENS = [
    ('curso', 'curso', False, DIMENSOES['curso']),
    ('turno', 'turno', False, DIMENSOES['turno']),
    ('semestre', 'semestre', False, ['1º ao 4º semestre', '5º semestre ou mais', 'Concluiu o curso']),
    ('moradia', 'moradia', False, None),
    ('origem', 'origem', False, ['Escola pública', 'Escola privada ou mista']),
    ('deslocamento', 'deslocamento', False, ['Menos de 30 minutos', 'Entre 30 minutos e 1 hora', 'Mais de 1 hora']),
    ('cor', 'cor', False, None),
    ('renda', 'renda', False, DIMENSOES['renda']),
    ('trabalho', 'trabalho', False, ['Não trabalha', 'Trabalho formal', 'Trabalho informal', 'Autônomo(a)', OUTRA]),
    ('subsistencia', 'subsistencia', False, None),
    ('ingresso_resumo', 'ingresso_resumo', False, None),
    ('ingresso_modalidades', 'ingresso_modalidades', True, None),
    ('conhecimento', 'conhecimento', False, ['Não conhecia', 'Já tinha ouvido falar', 'Sim, conhecia bem']),
    ('modalidades', 'modalidades', True, None),
    ('como_conheceu', 'como_conheceu', True, None),
    ('sustento', 'sustento', True, None),
] + [(i, i, False, AFIRM) for i, _ in ROTULOS_AFIRM]

# campo de origem na planilha -> coluna (alguns campos derivam da mesma coluna)
COLUNA_DO_CAMPO = {
    'ingresso_resumo': 10, 'ingresso_modalidades': 10, 'sustento': 13, **COL,
}


def base(s):
    """Minúsculas, sem acento, sem espaços sobrando."""
    if s is None:
        return ''
    s = unicodedata.normalize('NFD', str(s))
    s = ''.join(c for c in s if unicodedata.category(c) != 'Mn')
    return re.sub(r'\s+', ' ', s).strip().lower()


# ---------------------------------------------------------------- leitura xlsx
_NS = {'m': 'http://schemas.openxmlformats.org/spreadsheetml/2006/main',
       'r': 'http://schemas.openxmlformats.org/officeDocument/2006/relationships'}


def _indice_coluna(ref):
    letras = re.match(r'[A-Z]+', ref).group(0)
    n = 0
    for ch in letras:
        n = n * 26 + ord(ch) - 64
    return n - 1


def ler_xlsx(caminho):
    """Primeira aba, com cabeçalho, como lista de linhas (valores str ou None)."""
    z = zipfile.ZipFile(caminho)
    compartilhadas = []
    if 'xl/sharedStrings.xml' in z.namelist():
        for si in ET.fromstring(z.read('xl/sharedStrings.xml')).findall('m:si', _NS):
            compartilhadas.append(''.join(t.text or '' for t in si.iter('{%s}t' % _NS['m'])))
    wb = ET.fromstring(z.read('xl/workbook.xml'))
    rels = {r.get('Id'): r.get('Target') for r in ET.fromstring(z.read('xl/_rels/workbook.xml.rels'))}
    aba = wb.find('m:sheets', _NS)[0]
    alvo = rels[aba.get('{%s}id' % _NS['r'])].lstrip('/')
    if not alvo.startswith('xl/'):
        alvo = 'xl/' + alvo
    linhas = []
    for row in ET.fromstring(z.read(alvo)).iter('{%s}row' % _NS['m']):
        vals = {}
        for c in row.findall('m:c', _NS):
            t, v = c.get('t'), c.find('m:v', _NS)
            if t == 's' and v is not None:
                val = compartilhadas[int(v.text)]
            elif t == 'inlineStr':
                val = ''.join(x.text or '' for x in c.iter('{%s}t' % _NS['m']))
            else:
                val = v.text if v is not None else None
            vals[_indice_coluna(c.get('r'))] = val
        if vals:
            linhas.append([vals.get(i) for i in range(max(vals) + 1)])
    return linhas


# ----------------------------------------------------------------- normalização
def _moradia(b):
    if b.startswith('sozinho'):
        return 'Sozinho(a)'
    if 'conjuge' in b:
        return 'Com cônjuge e/ou filhos'
    if re.search(r'\b(pais|pai|mae)\b', b):
        return 'Com os pais'
    if b == 'com amigos':
        return 'Com amigos'
    if re.search(r'\b(irma|irmas|tia|tias|tio|tios|avo|avos|prima|primas|primo|primos|parente|parentes|cunhado)\b', b):
        return 'Com outros familiares'
    return OUTRA


def _tokens_subsistencia(v):
    achados = set()
    for tok in re.split(r'[,;]', base(v)):
        tok = tok.strip()
        if tok.startswith('apoio familiar'):
            achados.add('A')
        elif tok.startswith('trabalho') or tok in ('clt', 'bico') or 'estagio' in tok:
            achados.add('T')
        elif tok.startswith('auxilio') or 'bolsa' in tok:
            achados.add('B')
    return achados


_NOME_SUBS = {'A': 'Apoio familiar', 'T': 'Trabalho próprio', 'B': 'Auxílios/bolsas'}


def _ingresso_modalidades(b):
    achados = []
    if 'ampla' in b:
        achados.append('Ampla concorrência')
    if 'racial' in b:
        achados.append('Cota racial')
    if 'escola' in b:
        achados.append('Cota escola pública')
    if 'renda' in b or 'social' in b:
        achados.append('Cota renda/social')
    if 'indigena' in b or 'quilombola' in b:
        achados.append('Cota indígena ou quilombola')
    if 'deficiencia' in b or 'pse' in b.split() or 'processo seletivo especial' in b or 'mobex' in b or 'outra' in b:
        achados.append('Outra modalidade')
    return achados


def _ingresso_resumo(b):
    if b == 'ampla concorrencia':
        return 'Ampla concorrência'
    if (not b or b.startswith('sem resposta') or 'processo seletivo especial' in b
            or 'mobex' in b or 'outra' in b):
        return OUTRA
    return 'Cotas / ações afirmativas'


def _modalidades(b):
    achados = []
    if 'alimenta' in b:
        achados.append('Alimentação')
    if 'transporte' in b:
        achados.append('Transporte')
    if 'moradia' in b:
        achados.append('Moradia')
    if any(p in b for p in ('auxilio', 'bolsa', 'creche', 'permanencia', 'eventual')):
        achados.append('Auxílio financeiro/bolsa ou outros')
    return achados


def _como_conheceu(b):
    achados = []
    if 'colegas' in b:
        achados.append('Colegas de curso')
    if 'editais' in b:
        achados.append('Editais institucionais')
    if 'site' in b or 'redes' in b:
        achados.append('Site/redes sociais da UFRA')
    if 'professores' in b:
        achados.append('Professores ou servidores')
    if 'coordena' in b:
        achados.append('Coordenação/assistência estudantil')
    return achados


def normalizar(campo, valor):
    """Categoria (str), lista de categorias (campos múltiplos) ou None (excluir)."""
    b = base(valor)
    cru = (valor or '').strip()
    if campo[:3] in ('s4_', 's5_', 's6_', 's7_'):
        if b.startswith('concordo'):
            return 'Concorda'
        if b.startswith('nem'):
            return 'Neutro'
        if b.startswith('discordo'):
            return 'Discorda'
        return 'Não informado'
    if campo == 'curso':
        return cru or None
    if campo == 'turno':
        return cru if cru in ('Noturno', 'Integral') else 'Não informado'
    if campo == 'semestre':
        if b.startswith('1'):
            return '1º ao 4º semestre'
        if b.startswith(('5', '9')):
            return '5º semestre ou mais'
        if b.startswith('conclui'):
            return 'Concluiu o curso'
        return None
    if campo == 'origem':
        return 'Escola pública' if b.startswith('escola publica') else 'Escola privada ou mista'
    if campo == 'moradia':
        return _moradia(b)
    if campo == 'deslocamento':
        return cru or None
    if campo == 'cor':
        if b.startswith('pard'):
            return 'Parda'
        if b.startswith('pret'):
            return 'Preta'
        if b.startswith('bran'):
            return 'Branca'
        if b.startswith(('amarel', 'indigen')):
            return 'Amarela ou indígena'
        return 'Não informado'
    if campo == 'renda':
        if b.startswith('ate'):
            return 'Até R$ 1.621'
        if b.startswith('acima'):
            return 'Acima de R$ 3.300'
        if '1.621' in b and '3.300' in b:
            return 'R$ 1.621 a R$ 3.300'
        return None
    if campo == 'trabalho':
        if b.startswith('nao trabalho'):
            return 'Não trabalha'
        if b == 'trabalho formal' or b.startswith('servidor'):
            return 'Trabalho formal'
        if b == 'trabalho informal':
            return 'Trabalho informal'
        if b.startswith('autonomo'):
            return 'Autônomo(a)'
        return OUTRA
    if campo == 'subsistencia':
        t = _tokens_subsistencia(valor)
        if not t:
            return OUTRA
        return ' + '.join(_NOME_SUBS[k] for k in 'ATB' if k in t)
    if campo == 'sustento':
        return [_NOME_SUBS[k] for k in 'ATB' if k in _tokens_subsistencia(valor)]
    if campo == 'ingresso_resumo':
        return _ingresso_resumo(b)
    if campo == 'ingresso_modalidades':
        return _ingresso_modalidades(b)
    if campo == 'conhecimento':
        return cru or None
    if campo == 'pnaes':
        return 'Sim' if b.startswith('sim') else 'Não'
    if campo == 'modalidades':
        return _modalidades(b)
    if campo == 'como_conheceu':
        return _como_conheceu(b)
    raise KeyError(campo)


# ---------------------------------------------------------------------- montagem
def _pct(num, den):
    return int(100 * num / den + 0.5) if den else None


def _cel(linha, i):
    return linha[i] if i < len(linha) else None


def montar(linhas):
    cabecalho = linhas[0]
    validas = [r for r in linhas[1:] if (_cel(r, 1) or '').startswith('Li o TCLE e concordo')]

    pessoas = []
    for r in validas:
        p = {campo: normalizar(campo, _cel(r, COLUNA_DO_CAMPO[campo]))
             for campo in set(c[1] for c in CONTAGENS) | {'pnaes'}}
        for dim in DIMENSOES:
            if p[dim] not in DIMENSOES[dim]:
                raise ValueError(f'valor fora da dimensão {dim}: {p[dim]!r}')
        p['_combo'] = tuple(DIMENSOES[d].index(p[d]) for d in DIMENSOES)
        pessoas.append(p)

    combos = sorted(set(p['_combo'] for p in pessoas))
    pos = {c: i for i, c in enumerate(combos)}
    populacao = [0] * len(combos)
    for p in pessoas:
        populacao[pos[p['_combo']]] += 1

    contagens = {}
    for cid, campo, multipla, ordem in CONTAGENS:
        por_combo = [collections.Counter() for _ in combos]
        total = collections.Counter()
        # base de uma pergunta de várias respostas: quem marcou ao menos uma opção
        base = [0] * len(combos)
        for p in pessoas:
            v = p[campo]
            marcadas = v if isinstance(v, list) else ([v] if v else [])
            if marcadas:
                base[pos[p['_combo']]] += 1
            for cat in marcadas:
                por_combo[pos[p['_combo']]][cat] += 1
                total[cat] += 1
        cats = list(ordem) if ordem else sorted(total, key=lambda c: (c.startswith('Outra'), -total[c], c))
        contagens[cid] = {
            'categorias': cats, 'multipla': multipla,
            'valores': [[c[cat] for cat in cats] for c in por_combo],
        }
        if multipla:
            contagens[cid]['base'] = base

    def taxa(grupo_fn, num_fn, den_fn, grupos=None):
        num = collections.defaultdict(collections.Counter)
        den = collections.defaultdict(collections.Counter)
        for p in pessoas:
            g = grupo_fn(p)
            if den_fn(p):
                den[p['_combo']][g] += 1
            if num_fn(p):
                num[p['_combo']][g] += 1
        todos = collections.Counter()
        for c in den.values():
            todos.update(c)
        nums = collections.Counter()
        for c in num.values():
            nums.update(c)
        ordem = grupos or sorted(todos, key=lambda g: (-(_pct(nums[g], todos[g]) or 0), g))
        return {
            'grupos': ordem,
            'num': [[num[c][g] for g in ordem] for c in combos],
            'den': [[den[c][g] for g in ordem] for c in combos],
        }

    aband = lambda p: p['s7_abandonar'] == 'Concorda'
    resp = lambda p: p['s7_abandonar'] != 'Não informado'
    sim = lambda p: p['pnaes'] == 'Sim'
    todos = lambda p: True
    taxas = {
        'abandono_por_curso': taxa(lambda p: p['curso'], aband, resp),
        'abandono_por_trabalho': taxa(lambda p: p['trabalho'], aband, resp, contagens['trabalho']['categorias']),
        'abandono_por_renda': taxa(lambda p: p['renda'], aband, resp, DIMENSOES['renda']),
        'abandono_por_pnaes': taxa(lambda p: p['pnaes'], aband, resp, ['Não', 'Sim']),
        'pnaes_por_renda': taxa(lambda p: p['renda'], sim, todos, DIMENSOES['renda']),
        'pnaes_por_conhecimento': taxa(lambda p: p['conhecimento'], sim, todos,
                                       contagens['conhecimento']['categorias']),
    }

    abertas = []
    for qid, col in ABERTAS:
        c = collections.Counter()
        for r in validas:
            t = (_cel(r, col) or '').strip()
            if t:
                c[t] += 1
        abertas.append({
            'id': qid,
            'pergunta': f'{qid} · {(cabecalho[col] or "").strip()}',
            'respostas': [{'texto': t, 'n': n} for t, n in sorted(c.items(), key=lambda x: (-x[1], x[0]))],
        })

    return {
        'dimensoes': DIMENSOES,
        'combinacoes': [list(c) for c in combos],
        'populacao': populacao,
        'contagens': contagens,
        'taxas': taxas,
        'afirmacoes': [{'id': i, 'rotulo': r} for i, r in ROTULOS_AFIRM],
        'abertas': abertas,
    }


# -------------------------------------------------------------------- conferência
def _total(painel, cid):
    c = painel['contagens'][cid]
    return {cat: sum(l[i] for l in c['valores']) for i, cat in enumerate(c['categorias'])}


def indicadores(painel):
    n = sum(painel['populacao'])
    renda = _total(painel, 'renda')['Até R$ 1.621']
    pn = sum(p for c, p in zip(painel['combinacoes'], painel['populacao']) if c[3] == 0)
    ab = _total(painel, 's7_abandonar')
    co = _total(painel, 's7_concluir')
    return {
        'participantes': n,
        'renda_ate_1621': _pct(renda, n),
        'pnaes': _pct(pn, n),
        'abandonar': _pct(ab['Concorda'], n - ab['Não informado']),
        'concluir': _pct(co['Concorda'], n - co['Não informado']),
    }


def conferir(painel, alvos):
    erros = []
    for cid, esperado in alvos['contagens'].items():
        real = _total(painel, cid)
        for cat, n in esperado.items():
            if real.get(cat) != n:
                erros.append(f'contagem {cid} / {cat}: esperado {n}, obtido {real.get(cat)}')
        extras = set(real) - set(esperado)
        for cat in extras:
            if real[cat]:
                erros.append(f'contagem {cid}: categoria inesperada {cat!r} = {real[cat]}')
    for tid, esperado in alvos['taxas'].items():
        t = painel['taxas'][tid]
        for g, pct in esperado.items():
            i = t['grupos'].index(g) if g in t['grupos'] else None
            real = None if i is None else _pct(sum(l[i] for l in t['num']), sum(l[i] for l in t['den']))
            if real != pct:
                erros.append(f'taxa {tid} / {g}: esperado {pct}%, obtido {real}%')
    for aid, (c, n, d) in alvos['afirmacoes'].items():
        real = _total(painel, aid)
        if [real['Concorda'], real['Neutro'], real['Discorda']] != [c, n, d]:
            erros.append(f'afirmação {aid}: esperado {[c, n, d]}, obtido '
                         f"{[real['Concorda'], real['Neutro'], real['Discorda']]}")
    ind = indicadores(painel)
    for k, v in alvos['indicadores'].items():
        if ind[k] != v:
            erros.append(f'indicador {k}: esperado {v}, obtido {ind[k]}')
    return erros


def dividir(painel):
    """Separa as respostas abertas do resto, que é carregado antes: (principal, abertas)."""
    principal = {k: v for k, v in painel.items() if k != 'abertas'}
    return principal, painel['abertas']


def main(argv):
    caminho = argv[1] if len(argv) > 1 else PLANILHA_PADRAO
    painel = montar(ler_xlsx(caminho))
    with open(ALVOS, encoding='utf-8') as f:
        erros = conferir(painel, json.load(f))
    if erros:
        print(f'Conferência FALHOU: {len(erros)} divergências')
        for e in erros:
            print(' -', e)
        return 1
    principal, abertas = dividir(painel)
    os.makedirs(os.path.dirname(SAIDA), exist_ok=True)
    for caminho, conteudo in ((SAIDA, principal), (SAIDA_ABERTAS, abertas)):
        with open(caminho, 'w', encoding='utf-8') as f:
            json.dump(conteudo, f, ensure_ascii=False, separators=(',', ':'))
    print('Conferência ok: 0 divergências')
    for caminho in (SAIDA, SAIDA_ABERTAS):
        print(f'Escrito {caminho} ({os.path.getsize(caminho) // 1024} KB)')
    return 0


if __name__ == '__main__':
    sys.exit(main(sys.argv))
