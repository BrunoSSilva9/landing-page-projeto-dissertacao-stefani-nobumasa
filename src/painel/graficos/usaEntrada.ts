import { useEffect, useState, type RefObject } from 'react';

/** true a partir do momento em que o elemento aparece na tela (e já de início sem IntersectionObserver). */
export function usaEntrada(ref: RefObject<HTMLElement | null>): boolean {
  const [visto, setVisto] = useState(() => !('IntersectionObserver' in window));
  useEffect(() => {
    if (visto || !ref.current) return;
    const observador = new IntersectionObserver(
      (entradas) => {
        if (entradas.some((e) => e.isIntersecting)) setVisto(true);
      },
      { threshold: 0.15 },
    );
    observador.observe(ref.current);
    return () => observador.disconnect();
  }, [ref, visto]);
  return visto;
}
