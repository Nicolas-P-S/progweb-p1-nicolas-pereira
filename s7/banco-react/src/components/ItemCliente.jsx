import { formatarCpf } from '../services/clienteRegras.js';

// Uma linha da tabela. Recebe UM cliente por props e só lê: props são somente leitura.
// Para remover, a linha não mexe em lista nenhuma: ela AVISA o pai, chamando onRemover.
export default function ItemCliente({ cliente, onRemover }) {
  return (
    <tr>
      <td>{cliente.id}</td>
      <td>{cliente.nome}</td>
      <td className="text-nowrap">{formatarCpf(cliente.cpf)}</td>
      <td>{cliente.email ?? '—'}</td>
      <td className="text-end">
        <button
          type="button"
          className="btn btn-sm btn-outline-danger"
          onClick={() => onRemover(cliente)}
        >
          Remover
          {/* Semana 6: sem isto, o leitor de tela diz "Remover, Remover, Remover". */}
          <span className="visually-hidden"> {cliente.nome}</span>
        </button>
      </td>
    </tr>
  );
}
