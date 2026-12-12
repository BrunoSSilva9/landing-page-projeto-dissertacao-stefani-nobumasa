type Props = { titulo: string; colunas: string[]; linhas: (string | number)[][] };

/** Tabela visualmente oculta, lida por leitores de tela, com os mesmos números do gráfico.
 *  O recorte fica no <div>: num <table> o clip/overflow não contém o conteúdo e alarga a página. */
export default function TabelaAcessivel({ titulo, colunas, linhas }: Props) {
  return (
    <div className="pn-sr">
      <table>
        <caption>{titulo}</caption>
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
