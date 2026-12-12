# Painel próprio de dados: design

Data: 11/12/2026
Situação: aguardando aprovação

## 1. Intenção

O painel do Looker Studio incorporado na landing page fica ilegível no celular: o relatório tem layout livre e tamanho fixo, então é encolhido inteiro para caber na tela. Além disso, o iframe faz a página pular de rolagem ao trocar de página.

O objetivo é recriar o painel dentro da própria página, com **todos os gráficos e os mesmos filtros de recorte**, para que qualquer pessoa, principalmente no celular, consiga filtrar por curso, turno, renda e PNAES e ler os resultados com conforto. O painel novo substitui o Looker em todas as telas. Fica apenas um link "Ver no Looker Studio".

## 2. Metas, não metas e anti-metas

**Metas**
- Reproduzir os gráficos das páginas 1 a 6 do Looker com **os mesmos números**.
- Os 4 filtros (curso, turno, renda familiar e PNAES) recalculam todos os gráficos, com seleção múltipla, como no Looker.
- Leitura confortável em telas a partir de 360 px de largura, sem zoom e sem rolagem horizontal.
- Visual coerente com a landing aprovada (`index.html`): paleta, Fraunces e Inter.

**Não metas**
- Atualizar dados em tempo real. A coleta terminou em 03/11/2026, então os dados são fixos.
- Ter backend, login ou banco de dados.
- Recriar a página 7 ("Sobre a pesquisa"). Esse conteúdo já está na landing.
- Editar ou exportar dados pela página.

**Anti-metas** (falha, mesmo que funcione)
- Publicar respostas individuais ou a planilha original no site ou no GitHub.
- Números que divergem do Looker sem explicação.
- Página pesada ou lenta no celular.
- Alterar o visual aprovado do restante da landing.

## 3. Restrições

- **Privacidade (LGPD e CEP):** o site recebe apenas contagens já somadas por combinação de filtros. A planilha `C:\Slides\PLANILHA DE RESPOSTAS DOS QUESTIONÁRIOS.xlsx` é lida só localmente e nunca é copiada para o repositório. O `.gitignore` bloqueia `*.xlsx`.
- **Hospedagem:** Vercel, site estático, publicado a cada push no GitHub.
- **Base de respostas:** 417 participantes, ou seja, as linhas com "Li o TCLE e concordo". As 2 linhas sem consentimento são descartadas.
- **Idioma:** português do Brasil, com números no formato brasileiro.
- **Acessibilidade:** contraste nível AA, navegação por teclado, foco visível, respeito à preferência por menos movimento e resumo textual de cada gráfico.

## 4. Abordagens consideradas

| | Abordagem | Prós | Contras |
|---|---|---|---|
| A | React + TypeScript com gráficos próprios em SVG | O mais leve, com controle total no celular | Mais código para escrever os gráficos |
| **B (escolhida)** | **React + TypeScript + biblioteca de gráficos** | Animação, tooltip e eixos prontos, implementação mais rápida | Página mais pesada; rótulos longos no celular exigem componentes próprios |
| C | JavaScript puro no `index.html` | Sem build | Gerenciar filtros, abas e 26 gráficos fica difícil de manter |

**Escolha:** B, decisão sua.

**Biblioteca:** Recharts (decisão minha). É feita para React, aceita componentes próprios para rótulos e eixos, o que resolve os rótulos longos no celular, e pesa menos que o ECharts completo. Limite de peso: o pacote do painel deve ficar **abaixo de 200 KB comprimido**. Ele só é carregado quando a pessoa chega perto da seção do painel.

## 5. Arquitetura

```
projeto-dashboard-dissertação-ste/
├─ index.html                 landing aprovada; a seção #painel passa a ter <div id="painel-app">
├─ src/
│  ├─ main.tsx                monta o React em #painel-app com carregamento tardio
│  ├─ painel/                 componentes: filtros, abas, gráficos, respostas abertas
│  ├─ dados/painel.json       contagens somadas (gerado pelo script, versionado no Git)
│  └─ dados/agregacao.ts      funções puras: aplicar filtros, somar, calcular percentuais
├─ scripts/gerar_dados.py     lê a planilha, agrupa as respostas e gera painel.json
├─ scripts/alvos_looker.json  números do Looker usados na conferência
├─ vite.config.ts, package.json, tsconfig.json
└─ .gitignore                 node_modules, dist, *.xlsx
```

- **Vite** usa o `index.html` atual como entrada. A landing continua sendo HTML e CSS, como está hoje. O React vive só dentro da seção do painel.
- **O script de dados é Python só com a biblioteca padrão**, sem nada para instalar. Ele é rodado manualmente e o JSON gerado entra no Git. A Vercel não precisa da planilha.
- **Deploy:** framework "Vite" na Vercel, com `npm run build` e saída em `dist`.

## 6. Dados

### 6.1 Formato do arquivo `painel.json`

- **Combinações dos filtros:** curso (5) × turno (Noturno, Integral, Não informado) × renda (3) × PNAES (Sim, Não). São no máximo 90 combinações, e só as que existem entram no arquivo.
- **Para cada pergunta:** `{ combinação: { categoria: contagem } }`.
- **Perguntas de múltipla escolha** (subsistência, modalidades, como conheceu): contagem por opção, e uma pessoa pode contar em mais de uma.
- **Gráficos de percentual** (por exemplo, % que pensou em abandonar por renda): numerador e denominador por combinação e por grupo, para recalcular com filtros.
- **Filtro na tela:** o painel soma as combinações que batem com a seleção. Um filtro sem seleção vale "todos".

**Privacidade:** esse formato mostra o mesmo nível de detalhe que o Looker já mostra hoje a qualquer pessoa que combine filtros. Nenhuma linha individual sai do computador.

### 6.2 Agrupamento das respostas escritas à mão

O Looker junta respostas livres em categorias. O script precisa reproduzir isso e **conferir contra os números abaixo**, capturados do Looker sem filtros em 11/12/2026. Se algum número divergir, o script para com erro.

| Gráfico | Números do Looker |
|---|---|
| Participantes por curso | Administração 95, Ciências Biológicas 88, Ciências Contábeis 85, Letras 78, Engenharia Agrícola 71 |
| % que pensou em abandonar, por curso | Ciências Biológicas 63%, Letras 51%, Administração 44%, Ciências Contábeis 42%, Engenharia Agrícola 41% |
| Turno | Noturno 255, Integral 161, Não informado 1 |
| Semestre | 1º ao 4º 211, 5º ou mais 160, Concluiu 46 |
| Moradia | Com os pais 220, Cônjuge e/ou filhos 81, Sozinho(a) 64, Amigos 24, Outros familiares 17, Outra/não informado 11 |
| Origem escolar | Pública 406, Privada ou mista 11 |
| Deslocamento | 30 min a 1 h 199, menos de 30 min 181, mais de 1 h 37 |
| Cor/raça | Parda 256, Preta 83, Branca 60, Amarela ou indígena 11, Não informado 7 |
| Renda | Até R$ 1.621: 212, R$ 1.621 a 3.300: 139, acima de R$ 3.300: 66 |
| Trabalho | Não trabalha 216, Formal 117, Informal 48, Autônomo 27, Outra/não informado 9 |
| Subsistência (combinações) | Apoio familiar 159, Trabalho próprio 74, Auxílios/bolsas 57, Apoio familiar + Auxílios 55, Apoio familiar + Trabalho 26, Outra/não informado 21, Apoio familiar + Trabalho + Auxílios 14, Trabalho próprio + Auxílios 11 |
| Ingresso (resumo) | Cotas/ações afirmativas 251, Ampla concorrência 157, Outra/não informado 9 |
| Ingresso (todas as modalidades) | Ampla 161, Cota racial 119, Escola pública 114, Renda/social 51, Indígena ou quilombola 12, Outra 8 |
| Conhecimento do PNAES | Não conhecia 173, Já tinha ouvido falar 166, Conhecia bem 78 |
| % que recebe PNAES, por renda | 45%, 21%, 11% |
| % que recebe PNAES, por conhecimento | Não conhecia 20%, Ouviu falar 24%, Conhecia bem 73% |
| Modalidades recebidas | Alimentação 102, Transporte 57, Moradia 33, Auxílio financeiro/bolsa ou outros 28 |
| Como conheceu o PNAES | Colegas 109, Editais 101, Site/redes 97, Professores/servidores 38, Coordenação 20 |
| Como se sustenta | Apoio familiar 254, Auxílios/bolsas 137, Trabalho próprio 125 |
| % que pensou em abandonar, por trabalho | Não trabalha 54%, Formal 41%, Informal 48%, Autônomo 48%, Outra 22% |
| % que pensou em abandonar, por renda | 53%, 45%, 42% |
| % que pensou em abandonar, por PNAES | Não 47%, Sim 52% |
| Afirmações (concorda / neutro / discorda) | S4 confio 317/80/20 · S4 lido com dificuldades 242/130/45 · S5 acolhido 264/129/24 · S5 valorizado 192/186/39 · S6 práticas 335/71/11 · S6 objetivos 348/57/12 · S7 pensei em abandonar 202/61/153 · S7 pretendo concluir 376/33/7 |
| Indicadores | 417 participantes; 51% renda até R$ 1.621 (212/417); 32% PNAES (132/417); 49% pensaram em abandonar (202/414); 90% pretendem concluir (376/414) |

"Concorda" soma Concordo e Concordo totalmente; "Discorda" soma Discordo e Discordo totalmente.

### 6.3 Respostas abertas

As 6 perguntas abertas e suas colunas na planilha: Q18 (coluna 20, dificuldades acadêmicas), Q21 (23, exclusão ou desmotivação), Q24 (26, como os conteúdos foram trabalhados), Q27 (29, o que influenciou a permanência), Q28 (30, os auxílios contribuíram?) e Q29 (31, opinião sobre o PNAES).

Como no Looker, textos idênticos são agrupados com a contagem e ordenados da mais frequente para a menos frequente, **sem nenhum dado de perfil**. Os filtros de curso, turno, renda e PNAES não se aplicam a essa aba.

## 7. Experiência

**Abas:** Visão geral · Perfil · Socioeconômico · PNAES · Percepções · Respostas abertas. Elas seguem as páginas do Looker.

**No celular:**
```
┌──────────────────────────────┐
│ [Filtros (2)]   n = 143      │  barra fixa ao rolar o painel
│ Visão geral  Perfil  Socio… →│  abas com rolagem lateral
├──────────────────────────────┤
│ Participantes por curso      │
│ Administração            95  │  rótulo acima da barra,
│ ███████████████████████      │  valor na ponta
│ Ciências Biológicas      88  │
│ █████████████████████        │
└──────────────────────────────┘
  Gaveta de filtros (abre de baixo):
  Curso   [Adm] [Bio] [Cont] [Letras] [Eng]
  Turno   [Noturno] [Integral]
  Renda   [até 1.621] [1.621–3.300] [3.300+]
  PNAES   [Sim] [Não]
  [Limpar]            [Ver 143 resultados]
```

**No computador:** os filtros ficam numa barra acima das abas, e os gráficos em grade de 2 ou 3 colunas. O rótulo fica à esquerda da barra quando houver espaço.

**Recorte atual sempre visível:** "n = 143 participantes", mais etiquetas removíveis com cada filtro ativo.

**Grupos pequenos:**
- Se o recorte inteiro tiver menos de 10 pessoas, os gráficos dão lugar à mensagem "Grupo pequeno demais para exibir com segurança (n < 10). Remova algum filtro."
- Nos gráficos de percentual por grupo, as barras com denominador menor que 10 aparecem hachuradas, com a nota "n < 10".

**Tipos de gráfico:**
- Barras horizontais para contagens e percentuais.
- Barras empilhadas a 100% para as afirmações: Concorda em verde, Neutro em areia, Discorda em urucum e Não informado em cinza claro, com legenda.

**Respostas abertas:** seletor da pergunta, campo de busca no texto, lista em cartões com "×N" para textos repetidos e botão "Mostrar mais" de 30 em 30.

**Movimento:** as barras crescem ao trocar de filtro (cerca de 400 ms). Sem animação para quem pede menos movimento.

**Acessibilidade:** cada gráfico tem título como cabeçalho e uma tabela oculta, lida por leitor de tela, com os mesmos números. Filtros e abas funcionam pelo teclado.

## 8. Mudanças na landing

- **A seção `#painel`:** o iframe e as 3 dicas dão lugar ao painel React. A dica sobre "percentuais sobre respostas válidas" é mantida como nota.
- **Removido do `index.html`:** a moldura do Looker e o script que segurava o pulo de rolagem, que deixa de ser necessário.
- **Mantido:** link discreto "Ver no Looker Studio".

O resto da landing não muda.

## 9. Testes e conferência

- **O script `gerar_dados.py`** confere todos os números da seção 6.2 e falha se algum divergir.
- **Testes automatizados (Vitest)** das funções de agregação: soma por filtro, seleção múltipla, base dos percentuais e regra de n < 10.
- **Capturas de tela** em 360, 390, 768 e 1440 px de largura, sem filtros e com 2 filtros combinados.
- **Peso** do pacote do painel conferido no build: menos de 200 KB comprimido.
- **Conferência por amostragem:** 3 recortes filtrados (por exemplo, Administração + Noturno) comparados lado a lado com o Looker.

## 10. Decisões que deixo para quem implementar

Nomes de componentes e arquivos internos, como organizar o estado (React puro, sem biblioteca de estado), detalhes da animação e da gaveta, e cores exatas de hachura e grade, dentro da paleta da landing.

## 11. Decisões tomadas por mim (para sua conferência)

1. Recharts como biblioteca de gráficos.
2. Filtros com seleção múltipla, como no Looker.
3. A regra de n < 10 esconde o recorte inteiro e hachura grupos pequenos dentro dos gráficos.
4. A página 7 do Looker não é recriada.
5. O script de dados é em Python, sem dependências. O JSON gerado entra no Git e a planilha não.
6. Os filtros não se aplicam às respostas abertas, como no Looker.
