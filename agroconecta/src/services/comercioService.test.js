import { describe, it, expect, beforeEach } from 'vitest';
import {
  resetearComercioDemo,
  obtenerSolicitudes,
  obtenerOfertasPorSolicitud,
  aceptarOfertaYCrearPedido,
  obtenerPedidos,
  actualizarEstadoPedido,
  cancelarSolicitud,
  enviarContraoferta,
  responderContraoferta,
} from './comercioService';
import {
  resetearProductosDemo,
  obtenerProductos,
  activarRescateProducto,
  desactivarRescateProducto,
} from './productosService';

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

describe('comercioService (flujo transaccional y permisos en modo demo)', () => {
  beforeEach(() => {
    storageMock.clear();
    resetearProductosDemo();
    resetearComercioDemo();
  });

  it('impide adjudicar una oferta a un comprador que no es dueño de la solicitud', async () => {
    const [sol] = await obtenerSolicitudes();
    const [of] = await obtenerOfertasPorSolicitud(sol.id);

    await expect(aceptarOfertaYCrearPedido(sol, of, 'otro-comprador')).rejects.toThrow(
      /dueño de esta solicitud/i
    );
  });

  it('descuenta inventario, cierra ofertas competidoras y crea pedido visible solo a participantes', async () => {
    const [sol] = await obtenerSolicitudes();
    const ofertasAntes = await obtenerOfertasPorSolicitud(sol.id);
    const ganadora = ofertasAntes[0];
    const prodsAntes = await obtenerProductos();
    const stockInicial = prodsAntes.find((p) => p.id === ganadora.productoId).cantidad;

    const pedido = await aceptarOfertaYCrearPedido(sol, ganadora, sol.compradorId);
    expect(pedido.estado).toBe('confirmado');
    expect(pedido.cantidad).toBe(100);

    const prodsDespues = await obtenerProductos();
    const stockFinal = prodsDespues.find((p) => p.id === ganadora.productoId).cantidad;
    expect(stockFinal).toBe(stockInicial - 100);

    const ofertasDespues = await obtenerOfertasPorSolicitud(sol.id);
    expect(ofertasDespues.find((o) => o.id === ganadora.id).estado).toBe('aceptada');
    expect(ofertasDespues.filter((o) => o.id !== ganadora.id).every((o) => o.estado === 'no_seleccionada')).toBe(true);

    const pedidosExtrano = await obtenerPedidos({ uid: 'usuario-externo', rol: 'comprador' });
    expect(pedidosExtrano).toHaveLength(0);

    const pedidosComprador = await obtenerPedidos({ uid: sol.compradorId, rol: 'comprador' });
    expect(pedidosComprador.some((p) => p.id === pedido.id)).toBe(true);
  });

  it('permite ciclo de vida del pedido y restaura inventario si se cancela antes de tránsito', async () => {
    const [sol] = await obtenerSolicitudes();
    const [ganadora] = await obtenerOfertasPorSolicitud(sol.id);
    const stockInicial = (await obtenerProductos()).find((p) => p.id === ganadora.productoId).cantidad;

    const pedido = await aceptarOfertaYCrearPedido(sol, ganadora, sol.compradorId);
    expect((await obtenerProductos()).find((p) => p.id === ganadora.productoId).cantidad).toBe(stockInicial - 100);

    await actualizarEstadoPedido(pedido.id, 'cancelado', sol.compradorId, 'comprador');
    expect((await obtenerProductos()).find((p) => p.id === ganadora.productoId).cantidad).toBe(stockInicial);
  });

  it('permite cancelar una solicitud abierta solo al comprador dueño', async () => {
    const [sol] = await obtenerSolicitudes();
    await expect(cancelarSolicitud(sol.id, 'intruso')).rejects.toThrow(/solo el comprador/i);
    await cancelarSolicitud(sol.id, sol.compradorId);
    const sols = await obtenerSolicitudes();
    expect(sols.find((s) => s.id === sol.id).estado).toBe('cancelada');
  });

  it('permite negociación por contraoferta y actualiza el precio al aceptarla el agricultor', async () => {
    const [sol] = await obtenerSolicitudes();
    const [oferta] = await obtenerOfertasPorSolicitud(sol.id);

    await enviarContraoferta(oferta.id, {
      precioPropuesto: 39,
      mensaje: 'Cerramos hoy mismo en Constanza',
      compradorUid: sol.compradorId,
    });

    await expect(responderContraoferta(oferta.id, true, 'otro-agricultor')).rejects.toThrow(/propietario/i);
    const actualizada = await responderContraoferta(oferta.id, true, oferta.agricultorId);
    expect(actualizada.precioOfrecido).toBe(39);
    expect(actualizada.contraoferta.estado).toBe('aceptada');
  });

  it('activa y desactiva descuento de Rescate de Cosecha (-15%) restaurando el precio original', async () => {
    const [prod] = await obtenerProductos();
    const precioOriginal = prod.precio;

    const conRescate = await activarRescateProducto(prod, 15);
    expect(conRescate.rescateActivo).toBe(true);
    expect(conRescate.precio).toBe(Math.round(precioOriginal * 0.85));

    const restaurado = await desactivarRescateProducto(conRescate);
    expect(restaurado.rescateActivo).toBe(false);
    expect(restaurado.precio).toBe(precioOriginal);
  });
});
