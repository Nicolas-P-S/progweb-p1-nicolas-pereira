import { test, describe, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import jwt from 'jsonwebtoken';
import { iniciar } from './helpers.js';

// Carrega o módulo num processo separado para simular ambientes diferentes
// (aqui NODE_ENV fica sem valor, como pode estar no Render).
function carregarToken(env) {
  const limpo = { PATH: process.env.PATH };
  return spawnSync(
    process.execPath,
    ['--input-type=module', '-e', "await import('./src/utils/token.js')"],
    { cwd: new URL('..', import.meta.url), env: { ...limpo, ...env }, encoding: 'utf8' },
  );
}

describe('segredo do JWT (falha fechada)', () => {
  test('sem JWT_SECRET a API não sobe, MESMO sem NODE_ENV=production', () => {
    const r = carregarToken({});
    assert.notEqual(r.status, 0);
    assert.match(r.stderr, /JWT_SECRET/);
  });

  test('valores de exemplo (públicos no GitHub) são recusados', () => {
    for (const JWT_SECRET of ['segredo-so-para-desenvolvimento', 'troque-por-um-segredo-longo-e-aleatorio']) {
      const r = carregarToken({ JWT_SECRET });
      assert.notEqual(r.status, 0, JWT_SECRET);
      assert.match(r.stderr, /valor de exemplo/);
    }
  });

  test('um segredo próprio e longo é aceito sem aviso', () => {
    const r = carregarToken({ JWT_SECRET: 'a'.repeat(48) });
    assert.equal(r.status, 0);
    assert.equal(r.stderr.includes('menos de 32'), false);
  });

  test('segredo curto sobe, mas com aviso (não derruba um deploy existente)', () => {
    const r = carregarToken({ JWT_SECRET: 'curto123' });
    assert.equal(r.status, 0);
    assert.match(r.stderr, /menos de 32/);
  });
});

describe('verificação do token na API', () => {
  let api, usuario;
  before(async () => {
    api = await iniciar();
    usuario = await api.novoUsuario();
  });
  after(() => api.fechar());

  const SEGREDO = 'segredo-de-teste';
  const sub = () => String(usuario.usuario.id);

  test('token válido funciona (controle do teste)', async () => {
    const t = jwt.sign({ sub: sub() }, SEGREDO, { algorithm: 'HS256', expiresIn: '1h' });
    assert.equal((await api.req('GET', '/objetivos', { token: t })).status, 200);
  });

  test('token expirado dá 401', async () => {
    const t = jwt.sign({ sub: sub() }, SEGREDO, { algorithm: 'HS256', expiresIn: -10 });
    assert.equal((await api.req('GET', '/objetivos', { token: t })).status, 401);
  });

  test('token assinado com segredo errado dá 401', async () => {
    const t = jwt.sign({ sub: sub() }, 'outro-segredo', { algorithm: 'HS256' });
    assert.equal((await api.req('GET', '/objetivos', { token: t })).status, 401);
  });

  test('token com algoritmo diferente (HS512) é recusado, mesmo com o segredo certo', async () => {
    const t = jwt.sign({ sub: sub() }, SEGREDO, { algorithm: 'HS512' });
    assert.equal((await api.req('GET', '/objetivos', { token: t })).status, 401);
  });

  test('token sem assinatura ("alg: none") dá 401', async () => {
    const b64 = (o) => Buffer.from(JSON.stringify(o)).toString('base64url');
    const falso = `${b64({ alg: 'none', typ: 'JWT' })}.${b64({ sub: sub() })}.`;
    assert.equal((await api.req('GET', '/objetivos', { token: falso })).status, 401);
  });

  test('token sem o campo sub (usuário) não passa', async () => {
    const t = jwt.sign({ qualquer: 1 }, SEGREDO, { algorithm: 'HS256' });
    const r = await api.req('GET', '/objetivos', { token: t });
    assert.equal(r.status, 401);
  });
});
