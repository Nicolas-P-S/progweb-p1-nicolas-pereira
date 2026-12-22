// O resultado das ações (cadastrar, remover) aparece aqui.
// Semana 6: a região com role="status" existe desde o início, mesmo vazia.
// É assim que o leitor de tela anuncia o texto que aparecer dentro dela.
const CLASSE = { sucesso: 'alert-success', erro: 'alert-danger' };
const PREFIXO = { sucesso: 'Pronto: ', erro: 'Erro: ' }; // o erro não depende só da cor

export default function Aviso({ aviso }) {
  return (
    <div role="status" aria-live="polite">
      {aviso && (
        <div className={`alert ${CLASSE[aviso.tipo]}`}>
          {PREFIXO[aviso.tipo]}
          {aviso.texto}
        </div>
      )}
    </div>
  );
}
