const el = {
  hoje: document.querySelector('#stat-hoje'),
  atrasadas: document.querySelector('#stat-atrasadas'),
  pendentes: document.querySelector('#stat-pendentes'),
  concluidas: document.querySelector('#stat-concluidas'),
  cardAtrasadas: document.querySelector('#card-atrasadas'),
  lista: document.querySelector('#painel-progresso'),
  mensagem: document.querySelector('#painel-progresso-vazio'),
};

function itemProgresso(objetivo) {
  const li = document.createElement('li');
  li.className = 'progress-row';

  const topo = document.createElement('div');
  topo.className = 'progress-top';
  const titulo = document.createElement('span');
  titulo.className = 'progress-title';
  titulo.textContent = objetivo.titulo;
  const contagem = document.createElement('span');
  contagem.className = 'progress-count numero';
  contagem.textContent = `${objetivo.concluidas}/${objetivo.totalTarefas} · ${objetivo.progresso}%`;
  topo.append(titulo, contagem);

  const trilho = document.createElement('div');
  trilho.className = 'progress';
  trilho.setAttribute('role', 'progressbar');
  trilho.setAttribute('aria-label', `Progresso de ${objetivo.titulo}`);
  trilho.setAttribute('aria-valuemin', '0');
  trilho.setAttribute('aria-valuemax', '100');
  trilho.setAttribute('aria-valuenow', String(objetivo.progresso));
  const barra = document.createElement('div');
  barra.className = `progress-bar${objetivo.progresso === 100 ? ' completo' : ''}`;
  barra.style.width = `${objetivo.progresso}%`;
  trilho.append(barra);

  li.append(topo, trilho);
  return li;
}

export const painelView = {
  render({ status, dados }) {
    const pronto = status === 'sucesso' && dados;
    const t = pronto ? dados.tarefas : null;

    el.hoje.textContent = t ? t.hoje : '—';
    el.atrasadas.textContent = t ? t.atrasadas : '—';
    el.pendentes.textContent = t ? t.pendentes : '—';
    el.concluidas.textContent = t ? t.concluidas : '—';
    el.cardAtrasadas.classList.toggle('alerta', Boolean(t && t.atrasadas > 0));

    const objetivos = pronto ? dados.objetivos : [];
    el.lista.replaceChildren(...objetivos.map(itemProgresso));

    // Uma linha de mensagem cobre os estados sem lista: carregando, erro e vazio
    let mensagem = '';
    if (status === 'carregando') mensagem = 'Carregando resumo...';
    else if (status === 'erro') mensagem = 'Não consegui carregar o resumo agora.';
    else if (!objetivos.length) mensagem = 'Cadastre um objetivo e crie tarefas para acompanhar o progresso.';
    el.mensagem.textContent = mensagem;
    el.mensagem.classList.toggle('d-none', !mensagem);
  },
};
