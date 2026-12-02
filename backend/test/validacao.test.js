import { test, describe, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { iniciar } from './helpers.js';

// Cada caso aqui era um problema real encontrado nos experimentos manuais.
describe('validação de entrada', () => {
  let api, token, objetivo;
  before(async () => {
    api = await iniciar();
    ({ token } = await api.novoUsuario());
    objetivo = await api.novoObjetivo(token, 'Base');
  });
  after(() => api.fechar());

  test('título numérico dá 400 (antes dava 500 vazando "titulo.trim is not a function")', async () => {
    const r = await api.req('POST', '/objetivos', { token, corpo: { titulo: 123 } });
    assert.equal(r.status, 400);
    assert.doesNotMatch(r.corpo.erro, /trim|undefined|function/);
  });

  test('prazo fora do formato AAAA-MM-DD é rejeitado', async () => {
    for (const prazo of ['March 5, 2027', '05/03/2027', '2027-3-5', '2027-03-05T10:00:00Z', 20270305]) {
      const r = await api.req('POST', '/objetivos', { token, corpo: { titulo: `p ${prazo}`, prazo } });
      assert.equal(r.status, 400, `aceitou prazo ${prazo}`);
    }
  });

  test('datas que não existem no calendário são rejeitadas (31/02, mês 13)', async () => {
    for (const prazo of ['2026-02-31', '2026-13-01', '2027-02-29', '2026-04-31']) {
      const r = await api.req('POST', '/objetivos', { token, corpo: { titulo: `d ${prazo}`, prazo } });
      assert.equal(r.status, 400, `aceitou ${prazo}`);
    }
  });

  test('ano bissexto é respeitado (29/02/2028 vale)', async () => {
    const r = await api.req('POST', '/objetivos', { token, corpo: { titulo: 'bissexto', prazo: '2028-02-29' } });
    assert.equal(r.status, 201);
  });

  test('título só com espaços ou acima do limite dá 400', async () => {
    assert.equal((await api.req('POST', '/objetivos', { token, corpo: { titulo: '    ' } })).status, 400);
    assert.equal((await api.req('POST', '/objetivos', { token, corpo: { titulo: 'a'.repeat(121) } })).status, 400);
  });

  test('status inválido dá 400', async () => {
    const r = await api.req('POST', '/objetivos', { token, corpo: { titulo: 'S', status: 'FEITO' } });
    assert.equal(r.status, 400);
  });

  test('JSON quebrado dá 400 com mensagem amigável (sem detalhe do parser)', async () => {
    const r = await api.req('POST', '/objetivos', { token, bruto: '{"titulo":' });
    assert.equal(r.status, 400);
    assert.equal(r.corpo.erro, 'JSON inválido no corpo da requisição');
  });

  test('corpo gigante dá 413', async () => {
    const r = await api.req('POST', '/objetivos', { token, corpo: { titulo: 'x', descricao: 'a'.repeat(200_000) } });
    assert.equal(r.status, 413);
  });

  test('id que não é número inteiro positivo dá 400, em qualquer rota', async () => {
    for (const id of ['abc', '1.5', '-3', '0']) {
      for (const rota of ['objetivos', 'tarefas', 'anotacoes']) {
        const r = await api.req('GET', `/${rota}/${id}`, { token });
        assert.equal(r.status, 400, `/${rota}/${id}`);
      }
    }
  });

  test('id válido mas inexistente continua 404', async () => {
    assert.equal((await api.req('GET', '/objetivos/999999', { token })).status, 404);
  });

  test('tarefa: título/prazo/objetivoId com tipo errado dão 400, não 500', async () => {
    const base = { titulo: 'T', prazo: '2026-12-01', objetivoId: objetivo.id };
    const ruins = [{ titulo: 5 }, { prazo: 'amanhã' }, { objetivoId: 'abc' }, { status: 'XYZ' }];
    for (const ruim of ruins) {
      const r = await api.req('POST', '/tarefas', { token, corpo: { ...base, ...ruim } });
      assert.equal(r.status, 400, JSON.stringify(ruim));
    }
  });

  test('tarefa sem campos obrigatórios dá 400', async () => {
    const r = await api.req('POST', '/tarefas', { token, corpo: {} });
    assert.equal(r.status, 400);
  });

  test('prazo do objetivo pode ser limpo com null (antes não havia como remover)', async () => {
    const o = (await api.req('POST', '/objetivos', { token, corpo: { titulo: 'Com prazo', prazo: '2027-01-01' } })).corpo;
    assert.equal(o.prazo, '2027-01-01');
    const r = await api.req('PUT', `/objetivos/${o.id}`, { token, corpo: { prazo: null } });
    assert.equal(r.status, 200);
    assert.equal(r.corpo.prazo, null);
  });

  test('título duplicado do mesmo usuário dá 409, ignorando maiúsculas', async () => {
    await api.req('POST', '/objetivos', { token, corpo: { titulo: 'Duplicado' } });
    const r = await api.req('POST', '/objetivos', { token, corpo: { titulo: 'dUPLICADO' } });
    assert.equal(r.status, 409);
  });
});
