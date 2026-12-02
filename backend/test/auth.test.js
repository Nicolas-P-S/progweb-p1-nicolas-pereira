import { test, describe, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { inspect } from 'node:util';
import { iniciar } from './helpers.js';

describe('autenticação', () => {
  let api;
  before(async () => { api = await iniciar(); });
  after(() => api.fechar());

  test('registrar devolve usuário e token, sem expor o hash da senha', async () => {
    const r = await api.req('POST', '/auth/registrar', {
      corpo: { nome: 'Ana', email: 'ana@teste.com', senha: '123456' },
    });
    assert.equal(r.status, 201);
    assert.ok(r.corpo.token);
    assert.equal(r.corpo.usuario.email, 'ana@teste.com');
    assert.equal(JSON.stringify(r.corpo).includes('hash'), false);
  });

  test('e-mail repetido (mesmo com maiúsculas) dá 409', async () => {
    const r = await api.req('POST', '/auth/registrar', {
      corpo: { nome: 'Ana 2', email: 'ANA@teste.com', senha: '123456' },
    });
    assert.equal(r.status, 409);
  });

  test('senha curta, e-mail inválido e tipos errados dão 400', async () => {
    const casos = [
      { nome: 'X', email: 'x@teste.com', senha: '123' },
      { nome: 'X', email: 'sem-arroba', senha: '123456' },
      { nome: 123, email: 'x@teste.com', senha: '123456' },
      { nome: 'X', email: 'x@teste.com', senha: 123456 },
      { nome: '   ', email: 'x@teste.com', senha: '123456' },
    ];
    for (const corpo of casos) {
      const r = await api.req('POST', '/auth/registrar', { corpo });
      assert.equal(r.status, 400, `esperava 400 para ${JSON.stringify(corpo)}`);
    }
  });

  test('login certo devolve token; /auth/me usa o token', async () => {
    const login = await api.req('POST', '/auth/login', { corpo: { email: 'ana@teste.com', senha: '123456' } });
    assert.equal(login.status, 200);
    const me = await api.req('GET', '/auth/me', { token: login.corpo.token });
    assert.equal(me.status, 200);
    assert.equal(me.corpo.nome, 'Ana');
  });

  test('e-mail inexistente e senha errada têm a MESMA resposta (não revela qual falhou)', async () => {
    const a = await api.req('POST', '/auth/login', { corpo: { email: 'ninguem@teste.com', senha: '123456' } });
    const b = await api.req('POST', '/auth/login', { corpo: { email: 'ana@teste.com', senha: 'errada!' } });
    assert.equal(a.status, 401);
    assert.equal(b.status, 401);
    assert.deepEqual(a.corpo, b.corpo);
  });

  test('sem token e token adulterado dão 401', async () => {
    const { token } = await api.novoUsuario();
    assert.equal((await api.req('GET', '/objetivos')).status, 401);
    assert.equal((await api.req('GET', '/objetivos', { token: `${token}x` })).status, 401);
    assert.equal((await api.req('GET', '/objetivos', { token: 'lixo' })).status, 401);
  });
});

// A senha nunca pode aparecer em log: o back original imprimia o corpo inteiro do cadastro.
describe('logs não vazam credenciais', () => {
  let api;
  before(async () => { api = await iniciar(); });
  after(() => api.fechar());

  test('senha e token não aparecem em nenhuma saída de console (cadastro, login certo e errado)', async () => {
    const SENHA = 'SenhaMuitoSecreta-9d8f7';
    const capturado = [];
    const originais = {};
    for (const nivel of ['log', 'info', 'warn', 'error', 'debug']) {
      originais[nivel] = console[nivel];
      // inspect() expande objetos (String() viraria "[object Object]" e esconderia a senha)
      console[nivel] = (...args) => capturado.push(args.map((a) => (typeof a === 'string' ? a : inspect(a, { depth: 8 }))).join(' '));
    }
    let token;
    try {
      const c = await api.req('POST', '/auth/registrar', { corpo: { nome: 'Log', email: 'log@teste.com', senha: SENHA } });
      token = c.corpo.token;
      await api.req('POST', '/auth/login', { corpo: { email: 'log@teste.com', senha: SENHA } });
      await api.req('POST', '/auth/login', { corpo: { email: 'log@teste.com', senha: `${SENHA}x` } });
      await api.req('GET', '/auth/me', { token });
    } finally {
      Object.assign(console, originais);
    }
    const tudo = capturado.join('\n');
    assert.equal(tudo.includes(SENHA), false, 'a senha apareceu no log');
    assert.equal(tudo.includes(token), false, 'o token apareceu no log');
  });
});
