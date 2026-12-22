import { useState } from 'react';

// Formulário controlado: o que está em cada campo mora no estado.
// O formulário não sabe o que é "cadastrar": ele entrega os campos ao pai (onCadastrar).
export default function FormCliente({ onCadastrar }) {
  const [nome, setNome] = useState('');
  const [cpf, setCpf] = useState('');
  const [email, setEmail] = useState('');

  function handleSubmit(evento) {
    evento.preventDefault(); // sem isto, o navegador recarrega a página
    const deuCerto = onCadastrar({ nome, cpf, email });
    if (deuCerto) {
      // Limpar o formulário é limpar o estado.
      setNome('');
      setCpf('');
      setEmail('');
    }
  }

  return (
    <form onSubmit={handleSubmit} noValidate>
      <div className="mb-3">
        <label htmlFor="cli-nome" className="form-label">Nome</label>
        <input
          id="cli-nome"
          type="text"
          className="form-control"
          autoComplete="name"
          value={nome}
          onChange={(evento) => setNome(evento.target.value)}
        />
      </div>
      <div className="mb-3">
        <label htmlFor="cli-cpf" className="form-label">CPF</label>
        <input
          id="cli-cpf"
          type="text"
          className="form-control"
          inputMode="numeric"
          placeholder="000.000.000-00"
          value={cpf}
          onChange={(evento) => setCpf(evento.target.value)}
        />
      </div>
      <div className="mb-3">
        <label htmlFor="cli-email" className="form-label">E-mail (opcional)</label>
        <input
          id="cli-email"
          type="email"
          className="form-control"
          autoComplete="email"
          value={email}
          onChange={(evento) => setEmail(evento.target.value)}
        />
      </div>
      <button type="submit" className="btn btn-primary">Cadastrar cliente</button>
    </form>
  );
}
