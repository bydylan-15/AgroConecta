export const PROVINCIAS_RD = [
  'Azua',
  'Baní',
  'Barahona',
  'Constanza',
  'Higüey',
  'La Romana',
  'La Vega',
  'Mao',
  'Moca',
  'Monte Plata',
  'Puerto Plata',
  'San Cristóbal',
  'San Francisco de Macorís',
  'San Juan',
  'Santiago',
  'Santo Domingo',
];

export const CATEGORIAS_PRODUCTO = [
  'Hortalizas',
  'Frutas',
  'Víveres y Tubérculos',
  'Granos y Cereales',
];

export const UNIDADES_PRODUCTO = ['kg', 'quintal', 'unidad', 'libra', 'caja'];

export const ESTADOS_PEDIDO = {
  confirmado: {
    label: 'Confirmado',
    variant: 'blue',
    descripcion: 'Pedido registrado con stock reservado',
  },
  en_preparacion: {
    label: 'En preparación',
    variant: 'yellow',
    descripcion: 'El productor está alistando y empacando el lote',
  },
  en_transito: {
    label: 'En tránsito',
    variant: 'yellow',
    descripcion: 'Lote despachado hacia el comprador',
  },
  entregado: {
    label: 'Entregado',
    variant: 'green',
    descripcion: 'Entrega recibida y confirmada por el comprador',
  },
  cancelado: {
    label: 'Cancelado',
    variant: 'red',
    descripcion: 'Operación cancelada antes del despacho',
  },
};

export function normalizarTexto(texto = '') {
  return String(texto)
    .trim()
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '');
}

export function limpiarDigitosTelefono(telefono = '') {
  return String(telefono).replace(/\D/g, '');
}

export function validarTelefonoRD(telefono = '') {
  const digitos = limpiarDigitosTelefono(telefono);
  if (digitos.length === 10) {
    return /^(809|829|849)\d{7}$/.test(digitos);
  }
  if (digitos.length === 11 && digitos.startsWith('1')) {
    return /^1(809|829|849)\d{7}$/.test(digitos);
  }
  return false;
}

export function formatearTelefonoRD(telefono = '') {
  const digitos = limpiarDigitosTelefono(telefono);
  const local = digitos.length === 11 && digitos.startsWith('1') ? digitos.slice(1) : digitos;
  if (local.length === 10) {
    return `${local.slice(0, 3)}-${local.slice(3, 6)}-${local.slice(6)}`;
  }
  return telefono.trim();
}

export function buildWhatsAppUrl(telefono, mensaje = '') {
  const digitos = limpiarDigitosTelefono(telefono);
  if (!digitos) return '';
  const numero = digitos.length === 10 ? `1${digitos}` : digitos;
  const query = mensaje ? `?text=${encodeURIComponent(mensaje)}` : '';
  return `https://wa.me/${numero}${query}`;
}

export function safeJsonParse(raw, fallback) {
  if (!raw) return fallback;
  try {
    const parsed = JSON.parse(raw);
    return parsed ?? fallback;
  } catch {
    return fallback;
  }
}
