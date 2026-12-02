import { api } from '../api.js';
import { hojeLocal } from '../utils/data.js';

export const resumoService = {
  // Quem decide o que é "hoje" é o navegador: o servidor roda em UTC.
  obter() {
    return api.get(`/resumo?hoje=${hojeLocal()}`);
  },
};
