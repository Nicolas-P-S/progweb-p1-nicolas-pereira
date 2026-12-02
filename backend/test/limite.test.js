import { test, describe, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { iniciar } from './helpers.js';

describe('proteção contra força bruta no login', () => {
  let api;
  before(async () => { api = await iniciar({ LIMITE_LOGIN: '3' }); });
  after(() => api.fechar());

  test('depois de 3 senhas erradas, a 4ª tentativa recebe 429', async () => {
    await api.req('POST', '/auth/registrar', { corpo: { nome: 'A', email: 'a@teste.com', senha: '123456' } });
    const erradas = { email: 'a@teste.com', senha: 'errada!' };

    for (let i = 0; i < 3; i += 1) {
      assert.equal((await api.req('POST', '/auth/login', { corpo: erradas })).status, 401);
    }
    const bloqueada = await api.req('POST', '/auth/login', { corpo: erradas });
    assert.equal(bloqueada.status, 429);
    assert.match(bloqueada.corpo.erro, /tentativas/i);
  });
});
