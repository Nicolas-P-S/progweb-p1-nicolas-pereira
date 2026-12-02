import { test, describe, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { iniciar } from './helpers.js';

describe('CORS', () => {
  let api;
  // Espaço depois da vírgula e "/" no fim: erros comuns ao preencher a variável no painel do Render
  before(async () => { api = await iniciar({ CORS_ORIGIN: 'https://meu-front.vercel.app/, https://outro.app ' }); });
  after(() => api.fechar());

  test('origem permitida recebe o cabeçalho, mesmo com "/" e espaços na configuração', async () => {
    for (const o of ['https://meu-front.vercel.app', 'https://outro.app']) {
      const r = await api.req('GET', '/saude', { cabecalhos: { Origin: o } });
      assert.equal(r.headers.get('access-control-allow-origin'), o);
    }
  });

  test('origem desconhecida NÃO recebe o cabeçalho', async () => {
    const r = await api.req('GET', '/saude', { cabecalhos: { Origin: 'https://site-malicioso.com' } });
    assert.equal(r.headers.get('access-control-allow-origin'), null);
  });
});
