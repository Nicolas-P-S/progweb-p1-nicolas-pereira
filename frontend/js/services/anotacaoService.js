import { api } from '../api.js';
import { consulta } from '../utils/consulta.js';

function preparar({ titulo, conteudo, objetivoId }) {
  if (!objetivoId) throw new Error('Selecione o objetivo da anotação.');
  const dados = {
    titulo: (titulo ?? '').trim(),
    conteudo: (conteudo ?? '').trim(),
    objetivoId: Number(objetivoId), // o formulário só entrega string
  };
  if (!dados.titulo) throw new Error('Informe o título da anotação.');
  return dados;
}

export const anotacaoService = {
  // filtros opcionais: { objetivoId, busca }
  listar(filtros) {
    return api.get(`/anotacoes${consulta(filtros)}`);
  },

  criar(dados) {
    return api.post('/anotacoes', preparar(dados));
  },

  atualizar(id, dados) {
    return api.put(`/anotacoes/${id}`, preparar(dados));
  },

  remover(id) {
    return api.delete(`/anotacoes/${id}`);
  },
};
