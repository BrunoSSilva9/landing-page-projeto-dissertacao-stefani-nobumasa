type Props = { titulo: string; colunas: string[]; linhas: (string | number)[][]; visivel?: boolean };

/** Tabela com os mesmos números do gráfico. Oculta (só leitores de tela) ou, com `visivel`, no lugar do desenho.
 *  O recorte fica no <div>: num <table> o clip/overflow não contém o conteúdo e alarga a página. */
export default function TabelaAcessivel({ titulo, colunas, linhas, visivel = false }: Props) {
  return (
    <div className={visivel ? 'pn-tabela' : 'pn-sr'}>
      <table>
        <caption className={visivel ? 'pn-sr' : undefined}>{titulo}</caption>
        <thead>
          <tr>{colunas.map((c) => <th key={c} scope="col">{c}</th>)}</tr>
        </thead>
        <tbody>
          {linhas.map((l, i) => (
            <tr key={i}>{l.map((c, j) => (j === 0 ? <th key={j} scope="row">{c}</th> : <td key={j}>{c}</td>))}</tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
