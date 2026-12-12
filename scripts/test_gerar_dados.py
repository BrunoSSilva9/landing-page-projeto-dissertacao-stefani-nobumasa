import json
import os
import sys
import unittest

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from gerar_dados import conferir, ler_xlsx, montar, normalizar  # noqa: E402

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


class TestPlanilhaReal(unittest.TestCase):
    @unittest.skipUnless(os.path.exists(PLANILHA), 'planilha ausente')
    def test_planilha_real_confere_com_looker(self):
        painel = montar(ler_xlsx(PLANILHA))
        self.assertEqual(sum(painel['populacao']), 417)
        with open(ALVOS, encoding='utf-8') as f:
            self.assertEqual(conferir(painel, json.load(f)), [])


if __name__ == '__main__':
    unittest.main()
