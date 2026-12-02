// Ponto de entrada: liga store, service e view. Nenhuma regra mora aqui.
import { criarStore } from './state/store.js';
import { objetivoService } from './services/objetivoService.js';
import { tarefaService } from './services/tarefaService.js';
import { anotacaoService } from './services/anotacaoService.js';
import { resumoService } from './services/resumoService.js';
import { objetivoView } from './ui/objetivoView.js';
import { tarefaView } from './ui/tarefaView.js';
import { anotacaoView } from './ui/anotacaoView.js';
import { painelView } from './ui/painelView.js';
import { aviso } from './ui/aviso.js';
import { api } from './api.js';
import { sessao } from './sessao.js';
import { authService } from './services/authService.js';
import { authView } from './ui/authView.js';

// ===================== ESTADOS =====================
const objetivos = criarStore({
  status: 'carregando', // 'carregando' | 'erro' | 'vazio' | 'sucesso'
  objetivos: [],
  erro: null,
  editandoId: null,
  salvando: false,
});

// Listas com filtro têm um estado a mais: 'vazio-filtro' (existem itens, mas nenhum passou no filtro)
const FILTROS_TAREFAS = { busca: '', status: '', objetivoId: '' };
const FILTROS_ANOTACOES = { busca: '', objetivoId: '' };

const tarefas = criarStore({
  status: 'carregando',
  tarefas: [],
  erro: null,
  editandoId: null,
  salvando: false,
  filtros: { ...FILTROS_TAREFAS },
});

const anotacoes = criarStore({
  status: 'carregando',
  anotacoes: [],
  erro: null,
  editandoId: null,
  salvando: false,
  filtros: { ...FILTROS_ANOTACOES },
});

const resumo = criarStore({ status: 'carregando', dados: null, erro: null });

objetivos.assinar(objetivoView.render);
tarefas.assinar(tarefaView.render);
anotacoes.assinar(anotacaoView.render);
resumo.assinar(painelView.render);

// As tarefas e as anotações dependem dos objetivos: mudou a lista de objetivos,
// refaz os <select> e redesenha os títulos nas outras listas.
objetivos.assinar((estado) => {
  tarefaView.preencherObjetivos(estado.objetivos);
  tarefaView.render(tarefas.get());
  anotacaoView.preencherObjetivos(estado.objetivos);
  anotacaoView.render(anotacoes.get());
});

// Digitou rápido na busca? Duas requisições saem e a mais lenta pode chegar por último.
// Cada carregamento anota um número; só o mais recente tem direito de atualizar a tela.
const pedido = { tarefas: 0, anotacoes: 0, resumo: 0 };

const temFiltro = (filtros) => Object.values(filtros).some((v) => String(v).trim() !== '');

// ===================== RESUMO (Visão geral) =====================
async function carregarResumo() {
  const meu = ++pedido.resumo;
  try {
    const dados = await resumoService.obter();
    if (meu === pedido.resumo) resumo.set({ status: 'sucesso', dados, erro: null });
  } catch (e) {
    if (meu === pedido.resumo) resumo.set({ status: 'erro', erro: e.message });
  }
}

// ===================== OBJETIVOS =====================
async function carregarObjetivos() {
  objetivos.set({ status: 'carregando', erro: null });
  try {
    const lista = await objetivoService.listar();
    objetivos.set({ status: lista.length ? 'sucesso' : 'vazio', objetivos: lista });
  } catch (e) {
    objetivos.set({ status: 'erro', erro: e.message });
  }
}

async function salvarObjetivo(dados) {
  const { editandoId } = objetivos.get();
  aviso.limpar();
  objetivos.set({ salvando: true });
  try {
    if (editandoId) await objetivoService.atualizar(editandoId, dados);
    else await objetivoService.criar(dados);

    aviso.sucesso(editandoId ? 'Objetivo atualizado.' : 'Objetivo cadastrado.');
    objetivoView.limparForm();
    objetivos.set({ editandoId: null });
    await carregarObjetivos();
    carregarResumo();
  } catch (e) {
    aviso.erro(e.message);
  } finally {
    objetivos.set({ salvando: false });
  }
}

function editarObjetivo(id) {
  const objetivo = objetivos.get().objetivos.find((o) => o.id === id);
  objetivoView.preencherForm(objetivo);
  objetivos.set({ editandoId: id });
}

function cancelarEdicaoObjetivo() {
  objetivoView.limparForm();
  objetivos.set({ editandoId: null });
}

async function removerObjetivo(id) {
  if (!confirm(`Remover o objetivo #${id}?`)) return;
  aviso.limpar();
  try {
    await objetivoService.remover(id);
    aviso.sucesso('Objetivo removido.');
    if (objetivos.get().editandoId === id) cancelarEdicaoObjetivo();
    await carregarObjetivos();
    carregarResumo();
  } catch (e) {
    aviso.erro(e.message); // ex.: 409 "ainda tem tarefas ou anotações"
  }
}

objetivoView.aoEnviar(salvarObjetivo);
objetivoView.aoCancelar(cancelarEdicaoObjetivo);
objetivoView.aoRecarregar(carregarObjetivos);
objetivoView.aoClicarNaLista({ editar: editarObjetivo, remover: removerObjetivo });

// ===================== TAREFAS =====================
// silencioso: ao filtrar, mantém a tabela na tela até chegar a resposta (sem piscar o spinner)
async function carregarTarefas({ silencioso = false } = {}) {
  const meu = ++pedido.tarefas;
  if (!silencioso) tarefas.set({ status: 'carregando', erro: null });
  try {
    const { filtros } = tarefas.get();
    const lista = await tarefaService.listar(filtros);
    if (meu !== pedido.tarefas) return;
    const vazio = temFiltro(filtros) ? 'vazio-filtro' : 'vazio';
    tarefas.set({ status: lista.length ? 'sucesso' : vazio, tarefas: lista, erro: null });
  } catch (e) {
    if (meu === pedido.tarefas) tarefas.set({ status: 'erro', erro: e.message });
  }
}

async function salvarTarefa(dados) {
  const { editandoId } = tarefas.get();
  aviso.limpar();
  tarefas.set({ salvando: true });
  try {
    if (editandoId) await tarefaService.atualizar(editandoId, dados);
    else await tarefaService.criar(dados);

    aviso.sucesso(editandoId ? 'Tarefa atualizada.' : 'Tarefa criada.');
    tarefaView.limparForm();
    tarefas.set({ editandoId: null });
    await carregarTarefas({ silencioso: true });
    carregarResumo();
  } catch (e) {
    aviso.erro(e.message);
  } finally {
    tarefas.set({ salvando: false });
  }
}

function editarTarefa(id) {
  const tarefa = tarefas.get().tarefas.find((t) => t.id === id);
  tarefaView.preencherForm(tarefa);
  tarefas.set({ editandoId: id });
}

function cancelarEdicaoTarefa() {
  tarefaView.limparForm();
  tarefas.set({ editandoId: null });
}

// Concluir / reabrir com um clique (PUT parcial, só o status)
async function alternarTarefa(id, novoStatus) {
  aviso.limpar();
  try {
    await tarefaService.alterarStatus(id, novoStatus);
    aviso.sucesso(novoStatus === 'CONCLUIDA' ? 'Tarefa concluída.' : 'Tarefa reaberta.');
    await carregarTarefas({ silencioso: true });
    carregarResumo();
  } catch (e) {
    aviso.erro(e.message);
  }
}

async function removerTarefa(id) {
  if (!confirm(`Remover a tarefa #${id}?`)) return;
  aviso.limpar();
  try {
    await tarefaService.remover(id);
    aviso.sucesso('Tarefa removida.');
    if (tarefas.get().editandoId === id) cancelarEdicaoTarefa();
    await carregarTarefas({ silencioso: true });
    carregarResumo();
  } catch (e) {
    aviso.erro(e.message);
  }
}

function filtrarTarefas(filtros) {
  tarefas.set({ filtros });
  carregarTarefas({ silencioso: true });
}

tarefaView.aoEnviar(salvarTarefa);
tarefaView.aoCancelar(cancelarEdicaoTarefa);
tarefaView.aoRecarregar(() => carregarTarefas());
tarefaView.aoFiltrar(filtrarTarefas);
tarefaView.aoClicarNaLista({ editar: editarTarefa, remover: removerTarefa, alternar: alternarTarefa });

// ===================== ANOTAÇÕES =====================
async function carregarAnotacoes({ silencioso = false } = {}) {
  const meu = ++pedido.anotacoes;
  if (!silencioso) anotacoes.set({ status: 'carregando', erro: null });
  try {
    const { filtros } = anotacoes.get();
    const lista = await anotacaoService.listar(filtros);
    if (meu !== pedido.anotacoes) return;
    const vazio = temFiltro(filtros) ? 'vazio-filtro' : 'vazio';
    anotacoes.set({ status: lista.length ? 'sucesso' : vazio, anotacoes: lista, erro: null });
  } catch (e) {
    if (meu === pedido.anotacoes) anotacoes.set({ status: 'erro', erro: e.message });
  }
}

async function salvarAnotacao(dados) {
  const { editandoId } = anotacoes.get();
  aviso.limpar();
  anotacoes.set({ salvando: true });
  try {
    if (editandoId) await anotacaoService.atualizar(editandoId, dados);
    else await anotacaoService.criar(dados);

    aviso.sucesso(editandoId ? 'Anotação atualizada.' : 'Anotação salva.');
    anotacaoView.limparForm();
    anotacoes.set({ editandoId: null });
    await carregarAnotacoes({ silencioso: true });
  } catch (e) {
    aviso.erro(e.message);
  } finally {
    anotacoes.set({ salvando: false });
  }
}

function editarAnotacao(id) {
  const nota = anotacoes.get().anotacoes.find((n) => n.id === id);
  anotacaoView.preencherForm(nota);
  anotacoes.set({ editandoId: id });
}

function cancelarEdicaoAnotacao() {
  anotacaoView.limparForm();
  anotacoes.set({ editandoId: null });
}

async function removerAnotacao(id) {
  if (!confirm(`Remover a anotação #${id}?`)) return;
  aviso.limpar();
  try {
    await anotacaoService.remover(id);
    aviso.sucesso('Anotação removida.');
    if (anotacoes.get().editandoId === id) cancelarEdicaoAnotacao();
    await carregarAnotacoes({ silencioso: true });
  } catch (e) {
    aviso.erro(e.message);
  }
}

function filtrarAnotacoes(filtros) {
  anotacoes.set({ filtros });
  carregarAnotacoes({ silencioso: true });
}

anotacaoView.aoEnviar(salvarAnotacao);
anotacaoView.aoCancelar(cancelarEdicaoAnotacao);
anotacaoView.aoRecarregar(() => carregarAnotacoes());
anotacaoView.aoFiltrar(filtrarAnotacoes);
anotacaoView.aoClicarNaLista({ editar: editarAnotacao, remover: removerAnotacao });

// ===================== ACESSO =====================
function iniciarApp(usuario) {
  authView.mostrarApp(usuario);
  carregarObjetivos();
  carregarTarefas();
  carregarAnotacoes();
  carregarResumo();
}

function encerrarApp() {
  // Respostas que ainda estão a caminho não podem aparecer para o próximo usuário
  pedido.tarefas += 1;
  pedido.anotacoes += 1;
  pedido.resumo += 1;

  // Zera tudo, para os dados de um usuário não aparecerem para o próximo
  const base = { status: 'carregando', erro: null, editandoId: null, salvando: false };
  objetivos.set({ ...base, objetivos: [] });
  tarefas.set({ ...base, tarefas: [], filtros: { ...FILTROS_TAREFAS } });
  anotacoes.set({ ...base, anotacoes: [], filtros: { ...FILTROS_ANOTACOES } });
  resumo.set({ status: 'carregando', dados: null, erro: null });
  objetivoView.limparForm();
  tarefaView.limparForm();
  tarefaView.limparFiltros();
  anotacaoView.limparForm();
  anotacaoView.limparFiltros();
  authView.mostrarAuth();
}

async function acessar(acao, dados) {
  aviso.limpar();
  try {
    const { usuario } = await acao(dados);
    authView.limparForms();
    iniciarApp(usuario);
  } catch (e) {
    aviso.erro(e.message);
  }
}

authView.aoEntrar((dados) => acessar(authService.entrar, dados));
authView.aoCadastrar((dados) => acessar(authService.cadastrar, dados));

authView.aoSair(() => {
  authService.sair();
  aviso.limpar();
  encerrarApp();
});

// Token expirado ou inválido: volta para o login
api.aoNaoAutorizado(() => {
  encerrarApp();
  aviso.erro('Sua sessão expirou. Entre de novo.');
});

// ===================== INÍCIO =====================
const atual = sessao.obter();
if (atual) iniciarApp(atual.usuario);
else authView.mostrarAuth();
