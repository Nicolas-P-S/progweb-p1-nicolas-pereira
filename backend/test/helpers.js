// Sobe a API de verdade (porta aleatória, banco em memória) e oferece um cliente HTTP simples.
// O ambiente precisa ser definido ANTES de importar o app (o db.js lê DB_FILE ao carregar).
export async function iniciar(ambiente = {}) {
  Object.assign(process.env, {
    NODE_ENV: 'test',
    DB_FILE: ':memory:',
    JWT_SECRET: 'segredo-de-teste',
    LIMITE_CADASTRO: '1000',
    ...ambiente,
  });

  const { default: app } = await import('../src/app.js');
  const servidor = await new Promise((ok) => {
    const s = app.listen(0, '127.0.0.1', () => ok(s));
  });
  const base = `http://127.0.0.1:${servidor.address().port}`;

  // `corpo` é serializado como JSON; `bruto` é enviado exatamente como veio (para testar JSON quebrado)
  async function req(metodo, caminho, { corpo, bruto, token, cabecalhos } = {}) {
    const headers = { ...cabecalhos };
    if (token) headers.Authorization = `Bearer ${token}`;
    let body;
    if (bruto !== undefined) body = bruto;
    else if (corpo !== undefined) body = JSON.stringify(corpo);
    if (body !== undefined) headers['Content-Type'] = 'application/json';

    const r = await fetch(base + caminho, { method: metodo, headers, body });
    const texto = await r.text();
    let json = null;
    try { json = texto ? JSON.parse(texto) : null; } catch { json = texto; }
    return { status: r.status, corpo: json, headers: r.headers };
  }

  let contador = 0;
  async function novoUsuario(nome = 'Teste') {
    contador += 1;
    const r = await req('POST', '/auth/registrar', {
      corpo: { nome, email: `u${contador}@teste.com`, senha: '123456' },
    });
    return { token: r.corpo.token, usuario: r.corpo.usuario };
  }

  async function novoObjetivo(token, titulo = `Objetivo ${Math.random()}`) {
    const r = await req('POST', '/objetivos', { token, corpo: { titulo } });
    return r.corpo;
  }

  async function fechar() {
    servidor.closeAllConnections?.();
    await new Promise((ok) => servidor.close(ok));
  }

  return { req, novoUsuario, novoObjetivo, fechar };
}
