import { formatarDataLocal } from '../utils/data.js';

const el = {
  form: document.querySelector('#form-anotacao'),
  objetivo: document.querySelector('#nota-objetivo'),
  salvar: document.querySelector('#nota-salvar'),
  cancelar: document.querySelector('#nota-cancelar'),
  fBusca: document.querySelector('#filtro-nota-busca'),
  fObjetivo: document.querySelector('#filtro-nota-objetivo'),
  fLimpar: document.querySelector('#filtro-nota-limpar'),
  carregando: document.querySelector('#notas-carregando'),
  erro: document.querySelector('#notas-erro'),
  erroMsg: document.querySelector('#notas-erro-msg'),
  recarregar: document.querySelector('#notas-recarregar'),
  vazio: document.querySelector('#notas-vazio'),
  vazioFiltro: document.querySelector('#notas-vazio-filtro'),
  sucesso: document.querySelector('#notas-sucesso'),
  lista: document.querySelector('#notas-lista'),
};

// id → título do objetivo, para mostrar o nome sem outra requisição
let tituloDoObjetivo = new Map();

function botao(texto, acao, id, classe) {
  const b = document.createElement('button');
  b.type = 'button';
  b.textContent = texto;
  b.className = `btn btn-sm ${classe}`;
  b.dataset.acao = acao;
  b.dataset.id = id;
  return b;
}

function cartao(nota, editandoId) {
  const card = document.createElement('article');
  card.className = `note-card${nota.id === editandoId ? ' editando' : ''}`;

  const titulo = document.createElement('h4');
  titulo.textContent = nota.titulo;

  const meta = document.createElement('small');
  const objetivo = tituloDoObjetivo.get(nota.objetivoId) ?? 'objetivo removido';
  meta.textContent = `${objetivo} · ${formatarDataLocal(nota.atualizadaEm)}`;

  const corpo = document.createElement('p');
  corpo.className = 'note-body';
  corpo.textContent = nota.conteudo || '(sem conteúdo)';

  const acoes = document.createElement('div');
  acoes.className = 'note-actions';
  acoes.append(
    botao('Editar', 'editar', nota.id, 'btn-outline-primary'),
    botao('Remover', 'remover', nota.id, 'btn-outline-danger'),
  );

  card.append(titulo, meta, corpo, acoes);
  return card;
}

function lerFiltros() {
  return { objetivoId: el.fObjetivo.value, busca: el.fBusca.value };
}

export const anotacaoView = {
  // Preenche o formulário e o filtro com os objetivos que existem agora
  preencherObjetivos(objetivos) {
    tituloDoObjetivo = new Map(objetivos.map((o) => [o.id, o.titulo]));

    const preencher = (select, primeira) => {
      const escolhido = select.value;
      select.replaceChildren(
        new Option(primeira, ''),
        ...objetivos.map((o) => new Option(o.titulo, o.id)),
      );
      if (tituloDoObjetivo.has(Number(escolhido))) select.value = escolhido;
    };
    preencher(el.objetivo, 'Selecione um objetivo...');
    preencher(el.fObjetivo, 'Todos os objetivos');
  },

  render({ status, anotacoes, erro, editandoId, salvando }) {
    el.carregando.classList.toggle('d-none', status !== 'carregando');
    el.erro.classList.toggle('d-none', status !== 'erro');
    el.vazio.classList.toggle('d-none', status !== 'vazio');
    el.vazioFiltro.classList.toggle('d-none', status !== 'vazio-filtro');
    el.sucesso.classList.toggle('d-none', status !== 'sucesso');

    el.erroMsg.textContent = erro ?? '';
    el.lista.replaceChildren(...anotacoes.map((n) => cartao(n, editandoId)));

    el.salvar.disabled = salvando;
    el.salvar.textContent = salvando
      ? 'Salvando…'
      : editandoId ? 'Salvar alterações' : 'Salvar anotação';
    el.cancelar.classList.toggle('d-none', !editandoId);
  },

  preencherForm(nota) {
    el.form.objetivoId.value = nota.objetivoId;
    el.form.titulo.value = nota.titulo;
    el.form.conteudo.value = nota.conteudo ?? '';
    el.form.titulo.focus();
  },

  limparForm() {
    el.form.reset();
  },

  limparFiltros() {
    el.fBusca.value = '';
    el.fObjetivo.value = '';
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

  // Filtro por objetivo age na hora; a busca espera a pessoa parar de digitar
  aoFiltrar(fn) {
    let espera;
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

  aoClicarNaLista({ editar, remover }) {
    el.lista.addEventListener('click', (evento) => {
      const alvo = evento.target.closest('button[data-acao]');
      if (!alvo) return;
      const id = Number(alvo.dataset.id);
      if (alvo.dataset.acao === 'editar') editar(id);
      if (alvo.dataset.acao === 'remover') remover(id);
    });
  },
};
