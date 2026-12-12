import { useEffect, useState } from 'react';

function usaConsulta(consulta: string): boolean {
  const [confere, setConfere] = useState(() => window.matchMedia(consulta).matches);
  useEffect(() => {
    const mq = window.matchMedia(consulta);
    const atualizar = () => setConfere(mq.matches);
    atualizar();
    mq.addEventListener('change', atualizar);
    return () => mq.removeEventListener('change', atualizar);
  }, [consulta]);
  return confere;
}

/** Largura menor que 640 px. */
export function usaCelular(): boolean {
  return usaConsulta('(max-width: 639px)');
}

/** A pessoa pediu menos movimento no sistema. */
export function usaMenosMovimento(): boolean {
  return usaConsulta('(prefers-reduced-motion: reduce)');
}
