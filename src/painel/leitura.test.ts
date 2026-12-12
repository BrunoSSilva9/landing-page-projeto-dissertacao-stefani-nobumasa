import { describe, expect, it } from 'vitest';
import { descreverRecorte } from './leitura';

const vazia = { curso: [], turno: [], renda: [], pnaes: [] };
const ind = { participantes: 417, rendaAte1621: 51, pnaes: 32, abandonar: 49, concluir: 90 };

describe('descreverRecorte', () => {
  it('sem filtros fala de todos os participantes e dos quatro números', () => {
    expect(descreverRecorte(vazia, ind)).toEqual({
      quem: 'Você está vendo 417 participantes.',
      numeros:
        '51% têm renda familiar de até R$ 1.621, 32% recebem ou receberam PNAES, ' +
        '49% já pensaram em abandonar o curso e 90% pretendem concluir.',
    });
  });

  it('opções da mesma dimensão se juntam com "ou"; dimensões, com vírgula', () => {
    const r = descreverRecorte(
      { ...vazia, curso: ['Administração', 'Ciências Contábeis', 'Letras – Língua Portuguesa'], turno: ['Noturno'] },
      { ...ind, participantes: 120 },
    );
    expect(r.quem).toBe(
      'Você está vendo 120 participantes de Administração, Ciências Contábeis ou Letras – Língua Portuguesa, do turno noturno.',
    );
  });

  it('não repete como número o que já é filtro', () => {
    const r = descreverRecorte({ ...vazia, renda: ['Até R$ 1.621'], pnaes: ['Sim'] }, { ...ind, participantes: 80 });
    expect(r.quem).toBe('Você está vendo 80 participantes com renda familiar até R$ 1.621, que recebem ou receberam PNAES.');
    expect(r.numeros).toBe('49% já pensaram em abandonar o curso e 90% pretendem concluir.');
  });

  it('PNAES "Não" e renda do meio têm redação própria', () => {
    const r = descreverRecorte({ ...vazia, renda: ['R$ 1.621 a R$ 3.300'], pnaes: ['Não'] }, ind);
    expect(r.quem).toBe('Você está vendo 417 participantes com renda familiar entre R$ 1.621 e R$ 3.300, que não recebem nem receberam PNAES.');
  });

  it('número sem base some da frase', () => {
    expect(descreverRecorte(vazia, { ...ind, abandonar: null, concluir: null }).numeros).toBe(
      '51% têm renda familiar de até R$ 1.621 e 32% recebem ou receberam PNAES.',
    );
  });

  it('grupo pequeno não ganha números', () => {
    expect(descreverRecorte(vazia, { ...ind, participantes: 9 }).numeros).toBe('');
  });

  it('singular e recorte vazio', () => {
    expect(descreverRecorte(vazia, { ...ind, participantes: 1 }).quem).toBe('Você está vendo 1 participante.');
    expect(descreverRecorte(vazia, { ...ind, participantes: 0 }).quem).toBe('Nenhum participante neste recorte.');
  });
});
