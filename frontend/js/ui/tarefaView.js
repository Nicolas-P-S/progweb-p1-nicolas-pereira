import { hojeLocal } from '../utils/data.js';

const el = {
  form: document.querySelector('#form-tarefa'),
  objetivo: document.querySelector('#tarefa-objetivo'),
  salvar: document.querySelector('#tarefa-salvar'),
  cancelar: document.querySelector('#tarefa-cancelar'),
  carregando: document.querySelector('#tarefas-carregando'),
  erro: document.querySelector('#tarefas-erro'),
  erroMsg: document.querySelector('#tarefas-erro-msg'),
  recarregar: document.querySelector('#tarefas-recarregar'),
  vazio: document.querySelector('#tarefas-vazio'),
  vazioFiltro: document.querySelector('#tarefas-vazio-filtro'),
  fBusca: document.querySelector('#filtro-tarefa-busca'),
  fStatus: document.querySelector('#filtro-tarefa-status'),
  fObjetivo: document.querySelector('#filtro-tarefa-objetivo'),
  fLimpar: document.querySelector('#filtro-tarefa-limpar'),
  sucesso: document.querySelector('#tarefas-sucesso'),
  linhas: document.querySelector('#tarefas-linhas'),
};

const NOME_STATUS = { PENDENTE: 'Pendente', CONCLUIDA: 'Concluída' };

// id → título do objetivo, para mostrar o nome sem outra requisição
let tituloDoObjetivo = new Map();

function formatarData(texto) {
  if (!texto) return '—';
  const [ano, mes, dia] = texto.slice(0, 10).split('-');
  return `${dia}/${mes}/${ano}`;
}

function celula(texto, classe = '') {
  const td = document.createElement('td');
  td.textContent = texto;
  td.className = classe;
  return td;
}

function botao(texto, acao, id, classe) {
  const b = document.createElement('button');
  b.type = 'button';
  b.textContent = texto;
  b.className = `btn btn-sm ${classe}`;
  b.dataset.acao = acao;
  b.dataset.id = id;
  return b;
}

function celulaPrazo(tarefa) {
  const td = celula(formatarData(tarefa.prazo), 'numero text-nowrap');
  // Atrasada = pendente com prazo anterior a hoje (data local de quem usa)
  if (tarefa.status === 'PENDENTE' && tarefa.prazo < hojeLocal()) {
    td.classList.add('prazo-atrasado');
    const marca = document.createElement('span');
    marca.className = 'tag-atraso';
    marca.textContent = 'atrasada';
    td.append(marca);
  }
  return td;
}

function celulaStatus(tarefa) {
  const td = document.createElement('td');
  const pilula = document.createElement('span');
  pilula.className = `estado ${tarefa.status === 'CONCLUIDA' ? 'concluida' : 'pendente'}`;
  pilula.textContent = NOME_STATUS[tarefa.status] ?? tarefa.status;
  td.append(pilula);
  return td;
}

function linha(tarefa, editandoId) {
  const tr = document.createElement('tr');
  if (tarefa.id === editandoId) tr.className = 'editando';

  const objetivo = tituloDoObjetivo.get(tarefa.objetivoId)
    ?? `objetivo #${tarefa.objetivoId} (removido)`;

  // Concluir/Reabrir: um clique, sem abrir o formulário de edição
  const concluida = tarefa.status === 'CONCLUIDA';
  const alternar = botao(
    concluida ? 'Reabrir' : 'Concluir',
    'alternar',
    tarefa.id,
    concluida ? 'btn-outline-secondary me-1' : 'btn-outline-success me-1',
  );
  alternar.dataset.status = concluida ? 'PENDENTE' : 'CONCLUIDA';

  const acoes = celula('', 'text-end text-nowrap');
  acoes.append(
    alternar,
    botao('Editar', 'editar', tarefa.id, 'btn-outline-primary me-1'),
    botao('Remover', 'remover', tarefa.id, 'btn-outline-danger'),
  );

  tr.append(
    celula(tarefa.id),
    celula(objetivo),
    celula(tarefa.titulo),
    celulaPrazo(tarefa),
    celulaStatus(tarefa),
    acoes,
  );
  return tr;
}

function lerFiltros() {
  return { busca: el.fBusca.value, status: el.fStatus.value, objetivoId: el.fObjetivo.value };
}

export const tarefaView = {
  // Preenche o <select> com os objetivos que existem agora
  preencherObjetivos(objetivos) {
    tituloDoObjetivo = new Map(objetivos.map((o) => [o.id, o.titulo]));
    const escolhido = el.objetivo.value;

    const opcoes = objetivos.map((o) => new Option(`${o.titulo} (#${o.id})`, o.id));
    el.objetivo.replaceChildren(new Option('Selecione…', ''), ...opcoes);

    if (tituloDoObjetivo.has(Number(escolhido))) el.objetivo.value = escolhido;

    const filtro = el.fObjetivo.value;
    el.fObjetivo.replaceChildren(
      new Option('Todos os objetivos', ''),
      ...objetivos.map((o) => new Option(o.titulo, o.id)),
    );
    if (tituloDoObjetivo.has(Number(filtro))) el.fObjetivo.value = filtro;
  },

  render({ status, tarefas, erro, editandoId, salvando }) {
    el.carregando.classList.toggle('d-none', status !== 'carregando');
    el.erro.classList.toggle('d-none', status !== 'erro');
    el.vazio.classList.toggle('d-none', status !== 'vazio');
    el.vazioFiltro.classList.toggle('d-none', status !== 'vazio-filtro');
    el.sucesso.classList.toggle('d-none', status !== 'sucesso');

    el.erroMsg.textContent = erro ?? '';
    el.linhas.replaceChildren(...tarefas.map((t) => linha(t, editandoId)));

    el.salvar.disabled = salvando;
    el.salvar.textContent = salvando
      ? 'Salvando…'
      : editandoId ? 'Salvar alterações' : 'Criar tarefa';
    el.cancelar.classList.toggle('d-none', !editandoId);
  },

  preencherForm(tarefa) {
    el.form.objetivoId.value = tarefa.objetivoId;
    el.form.titulo.value = tarefa.titulo;
    el.form.prazo.value = tarefa.prazo ?? '';
    el.form.status.value = tarefa.status;
    el.form.titulo.focus();
  },

  limparForm() {
    el.form.reset();
  },

  aoEnviar(fn) {
    el.form.addEventListener('submit', (evento) => {
      evento.preventDefault();
      fn(Object.fromEntries(new FormData(el.form)));
    });
  },

  aoCancelar(fn) {
    el.cancelar.addEventListener('click', fn);
  },

  aoRecarregar(fn) {
    el.recarregar.addEventListener('click', fn);
  },

  limparFiltros() {
    el.fBusca.value = '';
    el.fStatus.value = '';
    el.fObjetivo.value = '';
  },

  // Selects agem na hora; a busca espera a pessoa parar de digitar
  aoFiltrar(fn) {
    let espera;
    el.fStatus.addEventListener('change', () => fn(lerFiltros()));
    el.fObjetivo.addEventListener('change', () => fn(lerFiltros()));
    el.fBusca.addEventListener('input', () => {
      clearTimeout(espera);
      espera = setTimeout(() => fn(lerFiltros()), 300);
    });
    el.fLimpar.addEventListener('click', () => {
      this.limparFiltros();
      fn(lerFiltros());
    });
  },

  aoClicarNaLista({ editar, remover, alternar }) {
    el.linhas.addEventListener('click', (evento) => {
      const alvo = evento.target.closest('button[data-acao]');
      if (!alvo) return;
      const id = Number(alvo.dataset.id);
      if (alvo.dataset.acao === 'editar') editar(id);
      if (alvo.dataset.acao === 'remover') remover(id);
      if (alvo.dataset.acao === 'alternar') alternar(id, alvo.dataset.status);
    });
  },
};