# Versão imersiva, com os 417 pontos em 3D: design (26/12/2026)

Direção aprovada pelo autor (Bruno Santos) na conversa de 26/12/2026. Este documento aguarda a aprovação dele.
Branch: `painel-imersivo`, criado a partir de `painel-proprio`.

## Intenção
A cliente (autora da dissertação) achou a página atual possivelmente simples. A nova versão precisa causar impacto ao
abrir, com 3D e movimento, sem tirar o foco dos dados. Não sabemos ainda o que exatamente ela achou simples; por isso
o esforço se divide entre a abertura e o painel.

**Ideia central:** cada participante é um ponto. Os 417 pontos abrem a página como uma nuvem em 3D e, ao rolar,
montam torres que são gráficos de verdade. No painel, os mesmos 417 pontos acendem conforme o filtro.

**Metas:** impacto na primeira tela; dados tão legíveis quanto hoje; funcionar bem no celular.
**Fora do escopo:** script Python, JSON, agregação, regras de privacidade, textos das seções existentes, Looker.
**Seria um fracasso:** animação que atrase o acesso ao painel, número ilegível ou ponto que não represente ninguém.

## Abordagens
- **A (escolhida): 417 pontos em 3D.** O impacto nasce dos dados. Custa uma biblioteca 3D (~130 KB comprimidos).
- **B: campus em 3D.** Bonito, mas não mostra dados e exigiria modelar a cena; a foto tem só 720×470.
- **C: movimento sem 3D real.** Leve, mas pode continuar parecendo simples. A inclinação dos cartões vem daqui.

## A página, de cima para baixo

| Trecho | Fundo | O que muda |
|---|---|---|
| Menu | escuro | botão "Ver o painel" sempre visível, também no celular |
| Abertura | escuro | nuvem 3D no lugar da foto; textos iguais |
| História (nova) | escuro | quatro cenas ao rolar |
| A pesquisa | branco | recebe a foto do campus, com o crédito |
| Sete dimensões | escuro | cartões com profundidade |
| Painel | névoa | gráficos em cartões brancos, malha de 417 pontos, barras animadas |
| Método, créditos, rodapé | como hoje | só o acabamento |

### História: cenas e textos
Cada cena traz título, frase e uma lista com nome, número e porcentagem de cada grupo. A lista é HTML comum: funciona
sem 3D, sem JavaScript e em leitor de tela.

| Cena | Pontos | Título | Frase |
|---|---|---|---|
| `todos` | um bloco | Cada ponto é uma pessoa | 417 participantes responderam ao questionário. |
| `curso` | 5 torres | Os cinco cursos estão representados | Cada curso tem entre 71 e 95 participantes. |
| `renda` | 3 torres | Cerca de metade tem renda familiar de até R$ 1.621 | São 212 dos 417 participantes, ou 51%. |
| `pnaes` | 2 torres | Quase um em cada três recebe ou recebeu PNAES | São 132 dos 417 participantes, ou 32%. |

- Na cena `todos`, a nota: "Os pontos mostram totais. Um ponto não acompanha a mesma pessoa de uma cena para outra."
- A última cena termina com o link "Explorar os dados no painel".
- **Listas:** Administração 95 (23%), Ciências Biológicas 88 (21%), Ciências Contábeis 85 (20%), Letras – Língua
  Portuguesa 78 (19%), Engenharia Agrícola 71 (17%). Até R$ 1.621 212 (51%), R$ 1.621 a R$ 3.300 139 (33%), Acima de
  R$ 3.300 66 (16%). Sim 132 (32%), Não 285 (68%).
- **Torres:** na mesma cena, todas têm a mesma base e altura proporcional ao número de pessoas.
- **Turno não vira cena:** a opção "Não informado" tem uma única pessoa.

### Sete dimensões
Os mesmos sete links, na mesma ordem e nos mesmos dois grupos, agora como cartões. Com mouse, o cartão inclina até 8° e
número, título e texto ficam em profundidades diferentes. No toque e com movimento reduzido, ficam parados.

### Painel
- **Malha de participantes:** 417 pontos ao lado da frase do recorte. Ficam acesos tantos quantos o filtro deixar.
- **Barras:** crescem quando o gráfico aparece na tela e mudam de tamanho ao filtrar. A ordem das categorias não muda:
  renda e semestre têm sequência natural, e reordenar atrapalharia a comparação.
- **Gráficos em 2D**, cada um num cartão. Trocar de aba faz uma entrada curta (≤ 300 ms).

## Visual
- **Cores novas:** `--noite:#06231B` (fundo escuro), `--ponto:#8FE0C2` (pontos), `--acai-claro:#D58BC4` (destaque no
  escuro). As demais continuam.
- **Destaque nas cenas:** só o grupo de que o título fala ("Até R$ 1.621" e "Sim"). Sem destaque em `todos` e `curso`.
- **Fontes:** as mesmas. Título da abertura em `clamp(44px,7vw,104px)`.
- **Raios:** 14 px em cartões, 6 px em controles, 2 px em dados. Sombra só onde indica profundidade real (cartões).
- Sem partículas decorativas: há exatamente 417 pontos.

**Regras anteriores que esta versão substitui:** fundo só branco ou névoa; ausência de sombras; só dois raios; foto na
abertura; açaí como único acento no fundo escuro. Continuam valendo o efeito `.revelar`, a abertura sem números, os
códigos do questionário escondidos e o açaí no painel.

## Restrições
- **Privacidade:** cada cena usa só o total de uma dimensão. Os pontos são sorteados de novo a cada cena, para não
  revelar cruzamentos. A regra de grupos com menos de 10 pessoas continua igual.
- **Desempenho:** texto primeiro; o 3D é baixado depois da carga da página. A animação para fora da tela e em aba oculta.
- **Versão parada:** desenho simples em 2D dos mesmos pontos. Aparece enquanto o 3D carrega e fica quando há movimento
  reduzido, economia de dados, falta de WebGL, falha no download ou aparelho lento (média acima de 40 ms por quadro).
- **Acessibilidade:** contraste AA, teclado, 360 px sem rolagem horizontal e botão "Pausar animação" (a WCAG 2.2.2 pede
  isso para movimento automático com mais de 5 segundos).
- **Compatibilidade:** o link `?aba=…#painel` continua abrindo no lugar certo.

## Bibliotecas
- **Entram:** `three` 0.188.0 (MIT) e, só no desenvolvimento, `@types/three` 0.188.0. Conferidas no npm em 26/12/2026.
- **Não entra: GSAP.** Estava na proposta aprovada, mas a posição fixa em CSS e um cálculo curto de rolagem fazem o mesmo.
  Isso evita uma dependência e uma licença própria. É fácil incluir depois se alguma cena pedir.

## Decisões minhas, para conferir
Os textos das quatro cenas; as torres; a malha de pontos no painel; a foto em "A pesquisa"; a saída do GSAP; a ordem
fixa das barras; o botão de pausa.

## Fica com quem implementa
Luz, velocidade, curvas de animação e espaçamentos finos, conferidos em 360, 768 e 1440 px.
