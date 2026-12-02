import { test, describe, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { iniciar } from './helpers.js';

// Reproduz EXATAMENTE o que o JS do front (frontend/js/services) envia e espera.
// Se este arquivo passar, o site que está no ar continua funcionando com o back novo.
describe('contrato com o front existente', () => {
  let api, token;
  before(async () => { api = await iniciar(); });
  after(() => api.fechar());

  test('cadastro e login: { usuario, token }', async () => {
    const c = await api.req('POST', '/auth/registrar', { corpo: { nome: 'Nicolas', email: 'n@teste.com', senha: 'abc123' } });
    assert.equal(c.status, 201);
    assert.ok(c.corpo.token && c.corpo.usuario.nome === 'Nicolas');
    const l = await api.req('POST', '/auth/login', { corpo: { email: 'n@teste.com', senha: 'abc123' } });
    assert.equal(l.status, 200);
    token = l.corpo.token;
  });

  test('objetivo como o formulário envia: descricao "" e prazo omitido', async () => {
    const r = await api.req('POST', '/objetivos', { token, corpo: { titulo: 'Aprender SQL', descricao: '', status: 'EM_ANDAMENTO' } });
    assert.equal(r.status, 201);
    assert.deepEqual(Object.keys(r.corpo).sort(), ['descricao', 'id', 'prazo', 'status', 'titulo']);
  });

  test('objetivo com prazo; edição completa via PUT', async () => {
    const o = (await api.req('POST', '/objetivos', { token, corpo: { titulo: 'Inglês', descricao: 'viagem', prazo: '2027-03-01', status: 'EM_ANDAMENTO' } })).corpo;
    const r = await api.req('PUT', `/objetivos/${o.id}`, { token, corpo: { titulo: 'Inglês B2', descricao: 'viagem', prazo: '2027-03-01', status: 'CONCLUIDO' } });
    assert.equal(r.status, 200);
    assert.equal(r.corpo.status, 'CONCLUIDO');
  });

  test('tarefa como o formulário envia: objetivoId numérico, prazo de <input type=date>', async () => {
    const objetivos = (await api.req('GET', '/objetivos', { token })).corpo;
    assert.ok(Array.isArray(objetivos));
    const r = await api.req('POST', '/tarefas', {
      token, corpo: { titulo: 'Revisar JOINs', prazo: '2026-12-05', status: 'PENDENTE', objetivoId: objetivos[0].id },
    });
    assert.equal(r.status, 201);
    assert.deepEqual(Object.keys(r.corpo).sort(), ['id', 'objetivoId', 'prazo', 'status', 'titulo']);
  });

  test('GET /tarefas continua devolvendo um array simples (não paginado)', async () => {
    const r = await api.req('GET', '/tarefas', { token });
    assert.ok(Array.isArray(r.corpo));
  });

  test('mensagens de erro continuam no formato { erro } que o front mostra', async () => {
    const r = await api.req('POST', '/objetivos', { token, corpo: { titulo: '' } });
    assert.equal(r.status, 400);
    assert.equal(typeof r.corpo.erro, 'string');
  });

  test('401 em rota protegida (o front volta para o login nesse caso)', async () => {
    const r = await api.req('GET', '/tarefas', { token: 'expirado' });
    assert.equal(r.status, 401);
    assert.equal(typeof r.corpo.erro, 'string');
  });
});
