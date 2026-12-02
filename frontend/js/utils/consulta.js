// { status: 'PENDENTE', busca: '' } → "?status=PENDENTE" (campos vazios ficam de fora)
export function consulta(filtros = {}) {
  const params = new URLSearchParams();
  for (const [chave, valor] of Object.entries(filtros)) {
    const texto = String(valor ?? '').trim();
    if (texto) params.set(chave, texto);
  }
  const s = params.toString();
  return s ? `?${s}` : '';
}
