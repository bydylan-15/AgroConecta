import { describe, it, expect } from 'vitest';
import {
  calcularDistanciaKmRD,
  calcularScoreUbicacionRD,
  estimarTiempoTransporteRD,
} from './distanciasRD';

describe('distancias reales y cercanía progresiva en República Dominicana', () => {
  it('calcula 0 km y 20/20 puntos para la misma zona (sin distinguir tildes)', () => {
    expect(calcularDistanciaKmRD('San Cristóbal', 'san cristobal')).toBe(0);
    const res = calcularScoreUbicacionRD('Constanza', 'Constanza');
    expect(res.score).toBe(20);
    expect(res.distanciaKm).toBe(0);
    expect(estimarTiempoTransporteRD(0)).toContain('local');
  });

  it('otorga mayor puntaje a rutas cortas (Santo Domingo - San Cristóbal) que a rutas largas (Barahona - Higüey)', () => {
    const corta = calcularScoreUbicacionRD('Santo Domingo', 'San Cristóbal');
    const media = calcularScoreUbicacionRD('Constanza', 'Santo Domingo');
    const larga = calcularScoreUbicacionRD('Barahona', 'Higüey');

    expect(corta.distanciaKm).toBeLessThan(55);
    expect(corta.score).toBe(17);
    expect(media.score).toBeGreaterThan(larga.score);
    expect(larga.distanciaKm).toBeGreaterThan(200);
    expect(larga.score).toBe(5);
  });
});
