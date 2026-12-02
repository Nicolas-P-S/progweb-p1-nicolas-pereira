// Datas no fuso de quem usa o navegador.
// toISOString() usa UTC: à noite no Brasil ele já devolveria o dia seguinte.
export function hojeLocal() {
  const d = new Date();
  const mes = String(d.getMonth() + 1).padStart(2, '0');
  const dia = String(d.getDate()).padStart(2, '0');
  return `${d.getFullYear()}-${mes}-${dia}`;
}

// "2026-12-05" → "05/12/2026" (sem passar por Date, para não deslocar o dia)
export function formatarData(texto) {
  if (!texto) return '—';
  const [ano, mes, dia] = texto.slice(0, 10).split('-');
  return `${dia}/${mes}/${ano}`;
}

// Instante ISO em UTC vindo da API → data local
export function formatarDataLocal(iso) {
  const d = new Date(iso);
  return Number.isNaN(d.getTime()) ? '—' : d.toLocaleDateString('pt-BR');
}
