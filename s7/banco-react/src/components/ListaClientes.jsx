import ItemCliente from './ItemCliente.jsx';

export default function ListaClientes({ clientes, onRemover }) {
  // Estado vazio (Semana 4): renderização condicional com um if antes do return.
  if (clientes.length === 0) {
    return (
      <p className="text-muted text-center py-4 mb-0">
        Nenhum cliente ainda. Cadastre o primeiro no formulário.
      </p>
    );
  }

  return (
    <div className="table-responsive">
      <table className="table table-hover align-middle mb-0">
        <caption className="visually-hidden">Clientes cadastrados</caption>
        <thead>
          <tr>
            <th scope="col">#</th>
            <th scope="col">Nome</th>
            <th scope="col">CPF</th>
            <th scope="col">E-mail</th>
            <th scope="col" className="text-end">Ações</th>
          </tr>
        </thead>
        <tbody>
          {/* Um array de clientes vira um array de <ItemCliente />. A key identifica cada um. */}
          {clientes.map((cliente) => (
            <ItemCliente key={cliente.id} cliente={cliente} onRemover={onRemover} />
          ))}
        </tbody>
      </table>
    </div>
  );
}
