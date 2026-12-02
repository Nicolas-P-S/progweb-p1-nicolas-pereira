import { test, describe, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { iniciar } from './helpers.js';

describe('tarefas: CRUD, filtros e regras', () => {
  let api, token, sql, ingles;
  const criar = (corpo) => api.req('POST', '/tarefas', { token, corpo });

  before(async () => {
    api = await iniciar();
    ({ token } = await api.novoUsuario());
    sql = await api.novoObjetivo(token, 'SQL');
    ingles = await api.novoObjetivo(token, 'Inglês');
    await criar({ titulo: 'Revisar JOINs', prazo: '2026-12-10', objetivoId: sql.id });
    await criar({ titulo: 'Praticar GROUP BY', prazo: '2026-12-05', status: 'CONCLUIDA', objetivoId: sql.id });
    await criar({ titulo: 'Ver série 100% sem legenda', prazo: '2026-12-20', objetivoId: ingles.id });
    await criar({ titulo: 'Ler artigo_técnico', prazo: '2026-12-01', objetivoId: ingles.id });
  });
  after(() => api.fechar());

  test('criar devolve 201 e status PENDENTE por padrão', async () => {
    const r = await criar({ titulo: 'Nova', prazo: '2027-01-01', objetivoId: sql.id });
    assert.equal(r.status, 201);
    assert.equal(r.corpo.status, 'PENDENTE');
    assert.equal(r.corpo.objetivoId, sql.id);
  });

  test('listagem vem ordenada por prazo', async () => {
    const r = await api.req('GET', '/tarefas', { token });
    const prazos = r.corpo.map((t) => t.prazo);
    assert.deepEqual(prazos, [...prazos].sort());
  });

  test('filtro por status', async () => {
    const r = await api.req('GET', '/tarefas?status=CONCLUIDA', { token });
    assert.equal(r.corpo.length, 1);
    assert.equal(r.corpo[0].titulo, 'Praticar GROUP BY');
  });

  test('filtro por objetivo', async () => {
    const r = await api.req('GET', `/tarefas?objetivoId=${ingles.id}`, { token });
    assert.equal(r.corpo.length, 2);
    assert.ok(r.corpo.every((t) => t.objetivoId === ingles.id));
  });

  test('filtro por intervalo de prazo', async () => {
    const r = await api.req('GET', '/tarefas?prazoDe=2026-12-05&prazoAte=2026-12-10', { token });
    assert.deepEqual(r.corpo.map((t) => t.prazo), ['2026-12-05', '2026-12-10']);
  });

  test('busca por texto (sem diferenciar maiúsculas)', async () => {
    const r = await api.req('GET', '/tarefas?busca=joins', { token });
    assert.equal(r.corpo.length, 1);
  });

  test('busca trata % e _ como texto comum, não como curinga', async () => {
    const pct = await api.req('GET', '/tarefas?busca=100%25', { token });
    assert.equal(pct.corpo.length, 1);
    const sub = await api.req('GET', '/tarefas?busca=artigo_t', { token });
    assert.equal(sub.corpo.length, 1);
    const curinga = await api.req('GET', '/tarefas?busca=%25', { token });
    assert.equal(curinga.corpo.length, 1, '"%" sozinho só casa com o título que tem "%"');
  });

  test('filtros combinados', async () => {
    const r = await api.req('GET', `/tarefas?objetivoId=${sql.id}&status=PENDENTE`, { token });
    assert.ok(r.corpo.every((t) => t.objetivoId === sql.id && t.status === 'PENDENTE'));
  });

  test('filtro inválido dá 400', async () => {
    assert.equal((await api.req('GET', '/tarefas?status=XYZ', { token })).status, 400);
    assert.equal((await api.req('GET', '/tarefas?prazoDe=ontem', { token })).status, 400);
    assert.equal((await api.req('GET', '/tarefas?objetivoId=abc', { token })).status, 400);
  });

  test('concluir uma tarefa com PUT parcial (só o status)', async () => {
    const t = (await criar({ titulo: 'Concluir', prazo: '2027-02-02', objetivoId: sql.id })).corpo;
    const r = await api.req('PUT', `/tarefas/${t.id}`, { token, corpo: { status: 'CONCLUIDA' } });
    assert.equal(r.status, 200);
    assert.equal(r.corpo.status, 'CONCLUIDA');
    assert.equal(r.corpo.titulo, 'Concluir', 'os outros campos não mudam');
  });

  test('apagar devolve 204 e depois 404', async () => {
    const t = (await criar({ titulo: 'Apagar', prazo: '2027-02-02', objetivoId: sql.id })).corpo;
    assert.equal((await api.req('DELETE', `/tarefas/${t.id}`, { token })).status, 204);
    assert.equal((await api.req('GET', `/tarefas/${t.id}`, { token })).status, 404);
  });

  test('objetivo com tarefas não pode ser removido (409); vazio pode (204)', async () => {
    assert.equal((await api.req('DELETE', `/objetivos/${sql.id}`, { token })).status, 409);
    const vazio = await api.novoObjetivo(token, 'Vazio');
    assert.equal((await api.req('DELETE', `/objetivos/${vazio.id}`, { token })).status, 204);
  });
});
