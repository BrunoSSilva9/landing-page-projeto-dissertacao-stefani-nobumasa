import json
import os
import sys
import unittest

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from gerar_dados import conferir, dividir, ler_xlsx, montar, normalizar  # noqa: E402

PLANILHA = 'C:/Slides/PLANILHA DE RESPOSTAS DOS QUESTIONÁRIOS.xlsx'
ALVOS = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'alvos_looker.json')


class TestNormalizar(unittest.TestCase):
    def test_moradia(self):
        self.assertEqual(normalizar('moradia', 'mãe'), 'Com os pais')
        self.assertEqual(normalizar('moradia', 'Tia e tio'), 'Com outros familiares')
        self.assertEqual(normalizar('moradia', 'de aluguel'), 'Outra / não informado')

    def test_subsistencia(self):
        self.assertEqual(normalizar('subsistencia', 'Apoio familiar, Bico'), 'Apoio familiar + Trabalho próprio')
        self.assertEqual(normalizar('subsistencia', 'Deus'), 'Outra / não informado')

    def test_ingresso_modalidades(self):
        self.assertEqual(
            sorted(normalizar('ingresso_modalidades', 'Cora racial; renda/social; Escola Pública')),
            ['Cota escola pública', 'Cota racial', 'Cota renda/social'])

    def test_afirmacao(self):
        self.assertEqual(normalizar('s7_abandonar', 'Concordo totalmente'), 'Concorda')
        self.assertEqual(normalizar('s7_abandonar', None), 'Não informado')


class TestDividir(unittest.TestCase):
    def test_abertas_saem_do_painel_principal(self):
        painel = {'populacao': [1], 'abertas': [{'id': 'Q18', 'pergunta': 'p', 'respostas': []}]}
        principal, abertas = dividir(painel)
        self.assertNotIn('abertas', principal)
        self.assertEqual(principal['populacao'], [1])
        self.assertEqual(abertas, [{'id': 'Q18', 'pergunta': 'p', 'respostas': []}])
        self.assertIn('abertas', painel)  # não altera o original


class TestPlanilhaReal(unittest.TestCase):
    @unittest.skipUnless(os.path.exists(PLANILHA), 'planilha ausente')
    def test_planilha_real_confere_com_looker(self):
        painel = montar(ler_xlsx(PLANILHA))
        self.assertEqual(sum(painel['populacao']), 417)
        with open(ALVOS, encoding='utf-8') as f:
            self.assertEqual(conferir(painel, json.load(f)), [])


class TestBaseMultipla(unittest.TestCase):
    @unittest.skipUnless(os.path.exists(PLANILHA), 'planilha ausente')
    def test_base_e_quem_marcou_ao_menos_uma_opcao(self):
        painel = montar(ler_xlsx(PLANILHA))
        esperado = {'ingresso_modalidades': 411, 'modalidades': 133, 'como_conheceu': 356, 'sustento': 396}
        for cid, total in esperado.items():
            c = painel['contagens'][cid]
            self.assertEqual(sum(c['base']), total, cid)
            self.assertEqual(len(c['base']), len(painel['combinacoes']), cid)
            for b, pop, vals in zip(c['base'], painel['populacao'], c['valores']):
                self.assertLessEqual(b, pop)                 # ninguém fora do recorte
                self.assertGreaterEqual(b, max(vals, default=0))  # cada opção cabe na base

    @unittest.skipUnless(os.path.exists(PLANILHA), 'planilha ausente')
    def test_resposta_unica_nao_leva_base(self):
        painel = montar(ler_xlsx(PLANILHA))
        self.assertNotIn('base', painel['contagens']['curso'])


if __name__ == '__main__':
    unittest.main()
