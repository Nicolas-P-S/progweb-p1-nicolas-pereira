import { test, describe, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { iniciar } from './helpers.js';
import { errorHandler } from '../src/middleware/errorHandler.js';

describe('cabeçalhos e erros', () => {
  let api;
  before(async () => { api = await iniciar(); });
  after(() => api.fechar());

  test('não anuncia a tecnologia (sem X-Powered-By) e traz cabeçalhos do helmet', async () => {
    const r = await api.req('GET', '/');
    assert.equal(r.headers.get('x-powered-by'), null);
    assert.equal(r.headers.get('x-content-type-options'), 'nosniff');
    assert.ok(r.headers.get('strict-transport-security'));
  });

  test('/saude responde sem login (usado pelo keep-alive)', async () => {
    const r = await api.req('GET', '/saude');
    assert.equal(r.status, 200);
    assert.deepEqual(r.corpo, { status: 'ok' });
  });

  test('rota inexistente dá 404 em JSON', async () => {
    const r = await api.req('GET', '/nao-existe');
    assert.equal(r.status, 404);
    assert.ok(r.corpo.erro);
  });

  test('erro inesperado vira 500 genérico: detalhe interno NUNCA chega ao cliente', () => {
    let status, corpo;
    const res = { headersSent: false, status(s) { status = s; return this; }, json(c) { corpo = c; } };
    errorHandler(new Error('SQLITE: no such table usuarios — caminho /home/app/secreto'), { method: 'GET', path: '/x' }, res, () => {});
    assert.equal(status, 500);
    assert.deepEqual(corpo, { erro: 'Erro interno do servidor' });
  });

  test('erro de regra (4xx) mantém a mensagem para o usuário', () => {
    let status, corpo;
    const res = { headersSent: false, status(s) { status = s; return this; }, json(c) { corpo = c; } };
    const e = Object.assign(new Error('Tarefa não encontrada'), { status: 404 });
    errorHandler(e, { method: 'GET', path: '/x' }, res, () => {});
    assert.equal(status, 404);
    assert.equal(corpo.erro, 'Tarefa não encontrada');
  });
});
