// Regras do lado do front, as mesmas do clienteService.js da Semana 4.
// Funções puras: não conhecem React, nem DOM, nem fetch.

export function formatarCpf(cpf) {
  return cpf.replace(/^(\d{3})(\d{3})(\d{3})(\d{2})$/, '$1.$2.$3-$4');
}

// Limpa e valida o que veio do formulário. Se algo estiver errado, lança um Error.
export function prepararCliente({ nome, cpf, email }) {
  const dados = {
    nome: (nome ?? '').trim(),
    cpf: (cpf ?? '').replace(/\D/g, ''), // fica só com os dígitos
    email: (email ?? '').trim() || null,
  };
  if (!dados.nome) throw new Error('Informe o nome.');
  if (dados.cpf.length !== 11) throw new Error('O CPF precisa ter 11 dígitos.');
  return dados;
}
