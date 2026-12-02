import { test, describe, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { iniciar } from './helpers.js';

describe('anotações e resumo', () => {
  let api, token, objetivo, outro;
  before(async () => {
    api = await iniciar();
    ({ token } = await api.novoUsuario());
    objetivo = await api.novoObjetivo(token, 'Estudos');
    outro = await api.novoObjetivo(token, 'Outro');
  });
  after(() => api.fechar());

  test('CRUD completo de anotação', async () => {
    const criada = await api.req('POST', '/anotacoes', {
      token, corpo: { titulo: 'JOINs', conteudo: 'INNER x LEFT', objetivoId: objetivo.id },
    });
    assert.equal(criada.status, 201);
    assert.ok(criada.corpo.criadaEm);
    const id = criada.corpo.id;

    const lida = await api.req('GET', `/anotacoes/${id}`, { token });
    assert.equal(lida.corpo.conteudo, 'INNER x LEFT');

    const editada = await api.req('PUT', `/anotacoes/${id}`, { token, corpo: { conteudo: 'novo texto' } });
    assert.equal(editada.status, 200);
    assert.equal(editada.corpo.conteudo, 'novo texto');
    assert.equal(editada.corpo.titulo, 'JOINs');

    assert.equal((await api.req('DELETE', `/anotacoes/${id}`, { token })).status, 204);
    assert.equal((await api.req('GET', `/anotacoes/${id}`, { token })).status, 404);
  });

  test('conteúdo é opcional e título obrigatório', async () => {
    const ok = await api.req('POST', '/anotacoes', { token, corpo: { titulo: 'Só título', objetivoId: objetivo.id } });
    assert.equal(ok.status, 201);
    assert.equal(ok.corpo.conteudo, '');
    const ruim = await api.req('POST', '/anotacoes', { token, corpo: { objetivoId: objetivo.id } });
    assert.equal(ruim.status, 400);
  });

  test('objetivo inexistente dá 422; sem objetivoId dá 400', async () => {
    assert.equal((await api.req('POST', '/anotacoes', { token, corpo: { titulo: 'x', objetivoId: 99999 } })).status, 422);
    assert.equal((await api.req('POST', '/anotacoes', { token, corpo: { titulo: 'x' } })).status, 400);
  });

  test('limite de tamanho do conteúdo (10.000 caracteres)', async () => {
    const r = await api.req('POST', '/anotacoes', {
      token, corpo: { titulo: 'grande', conteudo: 'a'.repeat(10001), objetivoId: objetivo.id },
    });
    assert.equal(r.status, 400);
  });

  test('filtra por objetivo e busca no título ou no conteúdo', async () => {
    await api.req('POST', '/anotacoes', { token, corpo: { titulo: 'Receita', conteudo: 'bolo de cenoura', objetivoId: outro.id } });
    const porObjetivo = await api.req('GET', `/anotacoes?objetivoId=${outro.id}`, { token });
    assert.ok(porObjetivo.corpo.length >= 1 && porObjetivo.corpo.every((a) => a.objetivoId === outro.id));
    const porConteudo = await api.req('GET', '/anotacoes?busca=cenoura', { token });
    assert.equal(porConteudo.corpo.length, 1);
    const porTitulo = await api.req('GET', '/anotacoes?busca=receita', { token });
    assert.equal(porTitulo.corpo.length, 1);
  });

  test('objetivo com anotações não pode ser removido (409), em vez de dar erro 500', async () => {
    const r = await api.req('DELETE', `/objetivos/${outro.id}`, { token });
    assert.equal(r.status, 409);
  });

  test('resumo: contagens, atrasadas e hoje seguem a data informada pelo cliente', async () => {
    const t = (corpo) => api.req('POST', '/tarefas', { token, corpo: { objetivoId: objetivo.id, ...corpo } });
    await t({ titulo: 'atrasada', prazo: '2026-11-28' });
    await t({ titulo: 'hoje', prazo: '2026-11-30' });
    await t({ titulo: 'futura', prazo: '2026-12-15' });
    await t({ titulo: 'feita antiga', prazo: '2026-11-01', status: 'CONCLUIDA' });

    const r = await api.req('GET', '/resumo?hoje=2026-11-30', { token });
    assert.equal(r.status, 200);
    assert.equal(r.corpo.hoje, '2026-11-30');
    assert.deepEqual(r.corpo.tarefas, { total: 4, pendentes: 3, concluidas: 1, atrasadas: 1, hoje: 1 });

    const o = r.corpo.objetivos.find((x) => x.id === objetivo.id);
    assert.equal(o.totalTarefas, 4);
    assert.equal(o.concluidas, 1);
    assert.equal(o.progresso, 25);
    const vazio = r.corpo.objetivos.find((x) => x.id === outro.id);
    assert.equal(vazio.progresso, 0, 'objetivo sem tarefas tem 0%, sem divisão por zero');
    assert.equal(r.corpo.anotacoes, 2); // "Só título" e "Receita" (a do CRUD foi apagada)
  });

  test('resumo com data inválida dá 400; sem data usa o dia do servidor', async () => {
    assert.equal((await api.req('GET', '/resumo?hoje=amanha', { token })).status, 400);
    const r = await api.req('GET', '/resumo', { token });
    assert.match(r.corpo.hoje, /^\d{4}-\d{2}-\d{2}$/);
  });
});
