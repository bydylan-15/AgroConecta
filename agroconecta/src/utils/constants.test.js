import { describe, it, expect } from 'vitest';
import {
  normalizarTexto,
  validarTelefonoRD,
  formatearTelefonoRD,
  buildWhatsAppUrl,
  safeJsonParse,
} from './constants';
import { traducirErrorAuth } from './authErrors';

describe('utilidades de dominio RD y errores de auth', () => {
  it('normaliza acentos, mayúsculas y espacios', () => {
    expect(normalizarTexto('  San Cristóbal  ')).toBe('san cristobal');
    expect(normalizarTexto('Baní')).toBe('bani');
  });

  it('valida y formatea teléfonos dominicanos (809, 829, 849)', () => {
    expect(validarTelefonoRD('809-555-0142')).toBe(true);
    expect(validarTelefonoRD('+1 (829) 555-0199')).toBe(true);
    expect(validarTelefonoRD('8495550101')).toBe(true);
    expect(validarTelefonoRD('555-123-4567')).toBe(false);
    expect(formatearTelefonoRD('18095550142')).toBe('809-555-0142');
  });

  it('genera enlaces válidos de WhatsApp con prefijo internacional +1', () => {
    const url = buildWhatsAppUrl('809-555-0142', 'Hola AgroConecta');
    expect(url).toBe('https://wa.me/18095550142?text=Hola%20AgroConecta');
  });

  it('protege JSON.parse ante datos corruptos en localStorage', () => {
    expect(safeJsonParse('{malformado', [])).toEqual([]);
    expect(safeJsonParse('{"ok":true}', null)).toEqual({ ok: true });
  });

  it('traduce códigos de Firebase Auth a mensajes claros en español', () => {
    expect(traducirErrorAuth({ code: 'auth/email-already-in-use' })).toContain('Ya existe una cuenta');
    expect(traducirErrorAuth({ code: 'auth/invalid-credential' })).toContain('Correo o contraseña incorrectos');
  });
});
