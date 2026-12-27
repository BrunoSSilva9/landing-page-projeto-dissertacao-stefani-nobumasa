import { describe, expect, it } from 'vitest';
import { descreverRecorte } from './leitura';

const vazia = { curso: [], turno: [], renda: [], pnaes: [] };

describe('descreverRecorte', () => {
  it('sem filtros fala de todos os participantes', () => {
    expect(descreverRecorte(vazia, 417)).toBe('Todos os 417 participantes');
  });

  it('opções da mesma dimensão se juntam com "ou"; dimensões, com vírgula', () => {
    expect(descreverRecorte(
      { ...vazia, curso: ['Administração', 'Ciências Contábeis', 'Letras – Língua Portuguesa'], turno: ['Noturno'] }, 120,
    )).toBe('120 participantes de Administração, Ciências Contábeis ou Letras – Língua Portuguesa, do turno noturno');
  });

  it('renda e PNAES', () => {
    expect(descreverRecorte({ ...vazia, renda: ['Até R$ 1.621'], pnaes: ['Sim'] }, 80))
      .toBe('80 participantes com renda familiar até R$ 1.621, que recebem ou receberam PNAES');
  });

  it('PNAES "Não" e renda do meio têm redação própria', () => {
    expect(descreverRecorte({ ...vazia, renda: ['R$ 1.621 a R$ 3.300'], pnaes: ['Não'] }, 90))
      .toBe('90 participantes com renda familiar entre R$ 1.621 e R$ 3.300, que não recebem nem receberam PNAES');
  });

  it('PNAES com Sim e Não juntos não restringe nada', () => {
    expect(descreverRecorte({ ...vazia, pnaes: ['Sim', 'Não'] }, 417)).toBe('Todos os 417 participantes');
  });

  it('singular e recorte vazio', () => {
    expect(descreverRecorte({ ...vazia, turno: ['Não informado'] }, 1)).toBe('1 participante do turno não informado');
    expect(descreverRecorte(vazia, 0)).toBe('Nenhum participante neste recorte');
  });
});
