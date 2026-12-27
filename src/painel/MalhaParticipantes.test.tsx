import { render } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import MalhaParticipantes from './MalhaParticipantes';

describe('MalhaParticipantes', () => {
  it('acende um ponto por pessoa do recorte', () => {
    const { container, rerender } = render(<MalhaParticipantes total={417} n={95} />);
    expect(container.querySelectorAll('circle')).toHaveLength(417);
    expect(container.querySelectorAll('circle.aceso')).toHaveLength(95);
    rerender(<MalhaParticipantes total={417} n={0} />);
    expect(container.querySelectorAll('circle.aceso')).toHaveLength(0);
  });

  it('é escondida do leitor de tela: a frase do recorte já diz o número', () => {
    const { container } = render(<MalhaParticipantes total={417} n={95} />);
    expect(container.querySelector('svg')!.getAttribute('aria-hidden')).toBe('true');
  });
});
