import { describe, it, expect } from 'vitest';
import {
  formatearInputTelefonoRD,
  validarCorreoEstricto,
  validarNombreEstricto,
  validarPasswordEstricto,
  validarTelefonoEstrictoRD,
} from './validators';

describe('validadores estrictos de registro y perfil', () => {
  it('rechaza correos con extensiones inventadas como .comjj y sugiere corrección', () => {
    const res = validarCorreoEstricto('dylancabreraarias@gmail.comjj');
    expect(res.valido).toBe(false);
    expect(res.sugerencia).toBe('dylancabreraarias@gmail.com');

    expect(validarCorreoEstricto('usuario@dominio.xyzfake').valido).toBe(false);
    expect(validarCorreoEstricto('dylancabreraarias@gmail.com').valido).toBe(true);
    expect(validarCorreoEstricto('productor@agro.do').valido).toBe(true);
  });

  it('bloquea contraseñas débiles como 123456 y exige 8+ chars, mayúscula, minúscula y número', () => {
    expect(validarPasswordEstricto('123456').valido).toBe(false);
    expect(validarPasswordEstricto('12345678').valido).toBe(false);
    expect(validarPasswordEstricto('password123').valido).toBe(false);
    expect(validarPasswordEstricto('sinmayus1').valido).toBe(false);
    expect(validarPasswordEstricto('SINMINUS1').valido).toBe(false);
    expect(validarPasswordEstricto('SinNumero').valido).toBe(false);
    expect(validarPasswordEstricto('AgroRD2026').valido).toBe(true);
  });

  it('valida nombres reales y rechaza valores vacíos o solo números', () => {
    expect(validarNombreEstricto('12345').valido).toBe(false);
    expect(validarNombreEstricto('ab').valido).toBe(false);
    expect(validarNombreEstricto('Dylan Cabrera').valido).toBe(true);
    expect(validarNombreEstricto('Finca 3 Hermanos').valido).toBe(true);
  });

  it('valida y autoformatea teléfonos dominicanos bloqueando secuencias falsas', () => {
    expect(formatearInputTelefonoRD('809 5550142')).toBe('809-555-0142');
    expect(validarTelefonoEstrictoRD('809-000-0000').valido).toBe(false);
    expect(validarTelefonoEstrictoRD('809-123-4567').valido).toBe(false);
    expect(validarTelefonoEstrictoRD('555-234-5678').valido).toBe(false);
    expect(validarTelefonoEstrictoRD('809-555-0142').valido).toBe(true);
  });
});
