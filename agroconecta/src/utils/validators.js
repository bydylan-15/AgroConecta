import { limpiarDigitosTelefono, validarTelefonoRD } from './constants';

const DOMINIOS_TYPOS = {
  'gmail.comjj': 'gmail.com',
  'gmail.comm': 'gmail.com',
  'gmail.con': 'gmail.com',
  'gmail.co': 'gmail.com',
  'gamil.com': 'gmail.com',
  'gmial.com': 'gmail.com',
  'gmal.com': 'gmail.com',
  'hotmial.com': 'hotmail.com',
  'hotmail.con': 'hotmail.com',
  'hotmail.comm': 'hotmail.com',
  'outlok.com': 'outlook.com',
  'outlook.con': 'outlook.com',
  'yaho.com': 'yahoo.com',
  'yahoo.con': 'yahoo.com',
  'iclod.com': 'icloud.com',
  'icloud.con': 'icloud.com',
};

const TLDS_PERMITIDOS = new Set([
  'com',
  'do',
  'net',
  'org',
  'edu',
  'gov',
  'gob',
  'io',
  'co',
  'es',
  'me',
  'info',
  'biz',
  'app',
  'dev',
  'ai',
  'us',
  'uk',
  'mx',
  'pr',
  'tv',
  'cc',
  'pro',
  'cloud',
  'store',
  'shop',
  'online',
  'site',
  'tech',
  'ag',
]);

const PASSWORDS_COMUNES = new Set([
  '123456',
  '1234567',
  '12345678',
  '123456789',
  '1234567890',
  '000000',
  '00000000',
  '11111111',
  'password',
  'password1',
  'password123',
  'qwerty',
  'qwerty123',
  'abc12345',
  'admin123',
  'agroconecta',
  'agro1234',
  'contrasena',
]);

/**
 * Valida nombre o razón social: mínimo 3 caracteres, al menos 2 letras,
 * solo letras Unicode, espacios, números y signos de razón social (.,-'&).
 */
export function validarNombreEstricto(nombre = '') {
  const limpio = String(nombre).trim();
  if (limpio.length < 3) {
    return { valido: false, error: 'El nombre o razón social debe tener al menos 3 caracteres.' };
  }
  if (limpio.length > 80) {
    return { valido: false, error: 'El nombre no puede superar los 80 caracteres.' };
  }
  if (!/^[\p{L}\p{N} .,'&-]+$/u.test(limpio)) {
    return { valido: false, error: 'Usa solo letras, números y espacios (sin símbolos extraños).' };
  }
  const letras = limpio.match(/\p{L}/gu) || [];
  if (letras.length < 2) {
    return { valido: false, error: 'Ingresa un nombre real (no solo números o símbolos).' };
  }
  return { valido: true, error: '' };
}

/**
 * Valida formato de correo electrónico real, bloqueando TLDs inventados (.comjj)
 * y detectando errores de tipeo en proveedores populares.
 */
export function validarCorreoEstricto(correo = '') {
  const limpio = String(correo).trim().toLowerCase();
  if (!limpio) {
    return { valido: false, error: 'El correo electrónico es obligatorio.' };
  }
  if (/\s/.test(limpio)) {
    return { valido: false, error: 'El correo electrónico no puede contener espacios.' };
  }

  const partes = limpio.split('@');
  if (partes.length !== 2) {
    return { valido: false, error: 'Ingresa un correo válido (ejemplo: nombre@gmail.com).' };
  }

  const [local, dominio] = partes;
  if (!local || local.length > 64 || !/^[a-z0-9._+-]+$/.test(local) || local.startsWith('.') || local.endsWith('.') || local.includes('..')) {
    return { valido: false, error: 'El usuario del correo tiene caracteres no permitidos.' };
  }

  if (DOMINIOS_TYPOS[dominio]) {
    return {
      valido: false,
      error: `El dominio "@${dominio}" parece incorrecto. ¿Quisiste escribir "${local}@${DOMINIOS_TYPOS[dominio]}"?`,
      sugerencia: `${local}@${DOMINIOS_TYPOS[dominio]}`,
    };
  }

  if (!dominio || dominio.length > 253 || !dominio.includes('.') || dominio.startsWith('.') || dominio.endsWith('.') || dominio.includes('..')) {
    return { valido: false, error: 'El dominio del correo no es válido (ejemplo: @gmail.com o @agro.do).' };
  }

  const etiquetas = dominio.split('.');
  for (const etq of etiquetas) {
    if (!/^[a-z0-9-]+$/.test(etq) || etq.startsWith('-') || etq.endsWith('-')) {
      return { valido: false, error: 'El dominio del correo contiene caracteres inválidos.' };
    }
  }

  const tld = etiquetas[etiquetas.length - 1];
  if (!TLDS_PERMITIDOS.has(tld)) {
    return {
      valido: false,
      error: `La extensión ".${tld}" no es un dominio válido. Usa una extensión real como .com, .do, .com.do o .net.`,
    };
  }

  // Bloquear dominios tipo gmail.xyz (proveedores conocidos con extensión incorrecta)
  const proveedor = etiquetas.length >= 2 ? etiquetas[etiquetas.length - 2] : '';
  if (['gmail', 'hotmail', 'outlook', 'icloud'].includes(proveedor) && tld !== 'com') {
    return {
      valido: false,
      error: `Verifica el dominio "@${dominio}". Normalmente es "@${proveedor}.com".`,
      sugerencia: `${local}@${proveedor}.com`,
    };
  }

  return { valido: true, error: '' };
}

/**
 * Evalúa cada requisito de seguridad de contraseña de forma individual y estricta.
 */
export function evaluarRequisitosPassword(password = '') {
  const val = String(password);
  const sinEspacios = val.length > 0 && !/\s/.test(val);
  const longitud = val.length >= 8;
  const mayuscula = /[A-Z]/.test(val);
  const minuscula = /[a-z]/.test(val);
  const numero = /\d/.test(val);
  const noComun = !PASSWORDS_COMUNES.has(val.toLowerCase()) && !/^(\d)\1{5,}$/.test(val);

  return {
    longitud,
    mayuscula,
    minuscula,
    numero,
    sinEspacios,
    noComun,
    cumpleTodo: longitud && mayuscula && minuscula && numero && sinEspacios && noComun,
  };
}

export function validarPasswordEstricto(password = '') {
  const req = evaluarRequisitosPassword(password);
  if (!password) {
    return { valido: false, error: 'La contraseña es obligatoria.', requisitos: req };
  }
  if (!req.sinEspacios) {
    return { valido: false, error: 'La contraseña no puede contener espacios.', requisitos: req };
  }
  if (!req.noComun) {
    return {
      valido: false,
      error: 'Esta contraseña es muy común o fácil de adivinar (evita secuencias como 123456).',
      requisitos: req,
    };
  }
  if (!req.longitud) {
    return { valido: false, error: 'La contraseña debe tener al menos 8 caracteres.', requisitos: req };
  }
  if (!req.mayuscula || !req.minuscula) {
    return {
      valido: false,
      error: 'Incluye al menos una letra mayúscula y una minúscula.',
      requisitos: req,
    };
  }
  if (!req.numero) {
    return { valido: false, error: 'Incluye al menos un número (0–9).', requisitos: req };
  }
  return { valido: true, error: '', requisitos: req };
}

/**
 * Valida teléfono dominicano estricto (809/829/849 + 7 dígitos) y bloquea números falsos repetidos.
 */
export function validarTelefonoEstrictoRD(telefono = '', { obligatorio = true } = {}) {
  const limpio = String(telefono).trim();
  if (!limpio) {
    return obligatorio
      ? { valido: false, error: 'El teléfono dominicano es obligatorio (809, 829 o 849).' }
      : { valido: true, error: '' };
  }
  if (!validarTelefonoRD(limpio)) {
    return {
      valido: false,
      error: 'Formato inválido. Usa 10 dígitos de RD iniciando en 809, 829 o 849 (ej. 809-555-0142).',
    };
  }
  const digitos = limpiarDigitosTelefono(limpio);
  const local7 = digitos.slice(-7);
  if (/^(\d)\1{6}$/.test(local7) || local7 === '1234567' || local7 === '7654321') {
    return {
      valido: false,
      error: 'Ingresa un número de teléfono real (no secuencias como 000-0000 o 123-4567).',
    };
  }
  return { valido: true, error: '' };
}

/**
 * Autoformatea mientras el usuario escribe: solo acepta dígitos y genera XXX-XXX-XXXX (máx 10 dígitos RD).
 */
export function formatearInputTelefonoRD(valor = '') {
  let digitos = limpiarDigitosTelefono(valor);
  if (digitos.length === 11 && digitos.startsWith('1')) {
    digitos = digitos.slice(1);
  }
  digitos = digitos.slice(0, 10);
  if (digitos.length <= 3) return digitos;
  if (digitos.length <= 6) return `${digitos.slice(0, 3)}-${digitos.slice(3)}`;
  return `${digitos.slice(0, 3)}-${digitos.slice(3, 6)}-${digitos.slice(6)}`;
}
