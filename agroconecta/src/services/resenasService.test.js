import { describe, it, expect, beforeEach } from 'vitest';
import {
  calcularResumenProductores,
  crearResena,
  eliminarResena,
  obtenerResenas,
  resetearResenasDemo,
} from './resenasService';

const storageMock = (() => {
  let store = {};
  return {
    getItem: (k) => (k in store ? store[k] : null),
    setItem: (k, v) => {
      store[k] = String(v);
    },
    removeItem: (k) => {
      delete store[k];
    },
    clear: () => {
      store = {};
    },
  };
})();

globalThis.localStorage = storageMock;

describe('resenasService (reseñas de compradores y reputación)', () => {
  beforeEach(() => {
    storageMock.clear();
    resetearResenasDemo();
  });

  it('impide auto-reseñas y comentarios demasiado cortos', async () => {
    await expect(
      crearResena({
        compradorId: 'user-1',
        agricultorId: 'user-1',
        calificacion: 5,
        comentario: 'Excelente producto y entrega rápida.',
      })
    ).rejects.toThrow(/propia cuenta/i);

    await expect(
      crearResena({
        compradorId: 'buyer-1',
        agricultorId: 'farmer-1',
        calificacion: 5,
        comentario: 'Muy bien',
      })
    ).rejects.toThrow(/mínimo 10 caracteres/i);
  });

  it('crea, calcula promedios por productor y permite eliminar solo al autor', async () => {
    const nueva = await crearResena({
      compradorId: 'buyer-1',
      compradorNombre: 'Colmado Central',
      agricultorId: 'farmer-nuevo',
      agricultorNombre: 'Finca Monte Verde',
      calificacion: 5,
      frescura: 5,
      puntualidad: 4,
      cumplimiento: 5,
      etiquetas: ['Excelente frescura', 'Peso exacto'],
      comentario: 'Excelente calidad de vegetales y despacho muy rápido en Santo Domingo.',
      compraVerificada: true,
    });

    const todas = await obtenerResenas();
    expect(todas.some((r) => r.id === nueva.id)).toBe(true);

    const resumen = calcularResumenProductores(todas, []);
    expect(resumen.porId['farmer-nuevo'].promedioGeneral).toBe(5);
    expect(resumen.porId['farmer-nuevo'].destacado).toBe(true);

    await expect(eliminarResena(nueva.id, 'intruso')).rejects.toThrow(/solo el autor/i);
    await eliminarResena(nueva.id, 'buyer-1');
    const despues = await obtenerResenas();
    expect(despues.some((r) => r.id === nueva.id)).toBe(false);
  });
});
