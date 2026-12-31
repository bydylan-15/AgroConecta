import { describe, it, expect, beforeEach } from 'vitest';
import { obtenerProductos, activarRescateProducto, desactivarRescateProducto } from './productosService';

const store = new Map();
globalThis.localStorage = {
  getItem: (k) => (store.has(k) ? store.get(k) : null),
  setItem: (k, v) => store.set(k, String(v)),
  removeItem: (k) => store.delete(k),
  clear: () => store.clear(),
};

describe('productosService', () => {
  beforeEach(() => {
    store.clear();
  });

  it('refresca automáticamente fechas vencidas de los lotes semilla sin perder stock editado', async () => {
    const ayer = new Date(Date.now() - 86400000).toISOString().split('T')[0];
    const inicial = await obtenerProductos();
    const modificados = inicial.map((p) =>
      p.id === 'prod-1' ? { ...p, fechaLimite: ayer, cantidad: 77 } : p
    );
    localStorage.setItem('agro_demo_productos_v2', JSON.stringify(modificados));

    const refrescados = await obtenerProductos();
    const prod1 = refrescados.find((p) => p.id === 'prod-1');
    const hoy = new Date().toISOString().split('T')[0];

    expect(prod1.cantidad).toBe(77);
    expect(prod1.fechaLimite >= hoy).toBe(true);
  });

  it('activa y desactiva Rescate -15% conservando y restaurando precio original', async () => {
    const lista = await obtenerProductos();
    const prod1 = lista.find((p) => p.id === 'prod-1');
    const precioBase = prod1.precio;

    const conRescate = await activarRescateProducto(prod1, 15);
    expect(conRescate.rescateActivo).toBe(true);
    expect(conRescate.precioOriginal).toBe(precioBase);
    expect(conRescate.precio).toBe(Math.round(precioBase * 0.85));

    const restaurado = await desactivarRescateProducto(conRescate);
    expect(restaurado.rescateActivo).toBe(false);
    expect(restaurado.precio).toBe(precioBase);
    expect(restaurado.precioOriginal).toBeNull();
  });
});
