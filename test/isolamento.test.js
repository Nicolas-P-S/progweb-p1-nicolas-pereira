import { test, describe, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { iniciar } from './helpers.js';

// A regra de ouro de um sistema multiusuário: ninguém enxerga nem altera dado de outra pessoa.
describe('isolamento entre usuários', () => {
  let api, dono, intruso, objetivo, tarefa, anotacao;
  before(async () => {
    api = await iniciar();
    dono = await api.novoUsuario('Dono');
    intruso = await api.novoUsuario('Intruso');
    objetivo = await api.novoObjetivo(dono.token, 'Do dono');
    tarefa = (await api.req('POST', '/tarefas', {
      token: dono.token, corpo: { titulo: 'T', prazo: '2026-12-01', objetivoId: objetivo.id },
    })).corpo;
    anotacao = (await api.req('POST', '/anotacoes', {
      token: dono.token, corpo: { titulo: 'N', conteudo: 'segredo', objetivoId: objetivo.id },
    })).corpo;
  });
  after(() => api.fechar());

  test('listas do intruso vêm vazias', async () => {
    for (const rota of ['objetivos', 'tarefas', 'anotacoes']) {
      const r = await api.req('GET', `/${rota}`, { token: intruso.token });
      assert.equal(r.status, 200);
      assert.deepEqual(r.corpo, [], rota);
    }
  });

  test('ler, alterar e apagar recurso alheio dá 404 (não revela que existe)', async () => {
    const alvos = [['objetivos', objetivo.id], ['tarefas', tarefa.id], ['anotacoes', anotacao.id]];
    for (const [rota, id] of alvos) {
      assert.equal((await api.req('GET', `/${rota}/${id}`, { token: intruso.token })).status, 404, `GET ${rota}`);
      assert.equal((await api.req('PUT', `/${rota}/${id}`, { token: intruso.token, corpo: { titulo: 'hack' } })).status, 404, `PUT ${rota}`);
      assert.equal((await api.req('DELETE', `/${rota}/${id}`, { token: intruso.token })).status, 404, `DELETE ${rota}`);
    }
  });

  test('intruso não consegue criar tarefa/anotação dentro do objetivo alheio (422)', async () => {
    const t = await api.req('POST', '/tarefas', {
      token: intruso.token, corpo: { titulo: 'x', prazo: '2026-12-01', objetivoId: objetivo.id },
    });
    const n = await api.req('POST', '/anotacoes', {
      token: intruso.token, corpo: { titulo: 'x', objetivoId: objetivo.id },
    });
    assert.equal(t.status, 422);
    assert.equal(n.status, 422);
  });

  test('intruso não consegue MOVER a própria tarefa para o objetivo alheio', async () => {
    const meu = await api.novoObjetivo(intruso.token, 'Meu');
    const minha = (await api.req('POST', '/tarefas', {
      token: intruso.token, corpo: { titulo: 'm', prazo: '2026-12-01', objetivoId: meu.id },
    })).corpo;
    const r = await api.req('PUT', `/tarefas/${minha.id}`, { token: intruso.token, corpo: { objetivoId: objetivo.id } });
    assert.equal(r.status, 422);
  });

  test('filtrar por objetivoId alheio não vaza nada', async () => {
    const r = await api.req('GET', `/tarefas?objetivoId=${objetivo.id}`, { token: intruso.token });
    assert.deepEqual(r.corpo, []);
  });

  test('o resumo de um usuário sem dados não conta nada do dono', async () => {
    const vazio = await api.novoUsuario('Vazio');
    const r = await api.req('GET', '/resumo', { token: vazio.token });
    assert.equal(r.corpo.tarefas.total, 0);
    assert.equal(r.corpo.anotacoes, 0);
  });

  test('dados do dono continuam intactos depois das tentativas', async () => {
    const r = await api.req('GET', `/anotacoes/${anotacao.id}`, { token: dono.token });
    assert.equal(r.status, 200);
    assert.equal(r.corpo.conteudo, 'segredo');
  });
});
