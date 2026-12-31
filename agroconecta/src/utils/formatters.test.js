import { describe, it, expect } from 'vitest';
import { formatDOP, calcularDiasRestantes } from './formatters';

describe('formatters', () => {
  it('formatea montos positivos, cero y negativos con prefijo RD$', () => {
    expect(formatDOP(2520)).toBe('RD$2,520.00');
    expect(formatDOP(0)).toBe('RD$0.00');
    expect(formatDOP(-150.5)).toBe('-RD$150.50');
    expect(formatDOP('abc')).toBe('RD$0.00');
  });

  it('calcula días restantes respecto a hoy', () => {
    const manana = new Date(Date.now() + 86400000).toISOString().split('T')[0];
    const ayer = new Date(Date.now() - 86400000).toISOString().split('T')[0];
    expect(calcularDiasRestantes(manana)).toBeGreaterThanOrEqual(1);
    expect(calcularDiasRestantes(ayer)).toBeLessThanOrEqual(0);
    expect(calcularDiasRestantes('')).toBe(99);
  });
});
