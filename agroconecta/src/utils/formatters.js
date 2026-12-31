export function formatDOP(monto) {
  const num = Number(monto) || 0;
  const signo = num < 0 ? '-' : '';
  const formatted = new Intl.NumberFormat('es-DO', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(Math.abs(num));
  return `${signo}RD$${formatted}`;
}

export function calcularDiasRestantes(fechaLimiteStr) {
  if (!fechaLimiteStr) return 99;
  const hoy = new Date();
  hoy.setHours(0, 0, 0, 0);
  const limite = new Date(fechaLimiteStr + 'T00:00:00');
  return Math.ceil((limite - hoy) / (1000 * 60 * 60 * 24));
}
