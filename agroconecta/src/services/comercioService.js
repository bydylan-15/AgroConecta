import { db, isFirebaseConfigured } from './firebase';
import {
  collection,
  addDoc,
  getDocs,
  doc,
  updateDoc,
  query,
  where,
  orderBy,
  runTransaction,
  serverTimestamp,
} from 'firebase/firestore';
import { safeJsonParse } from '../utils/constants';

const SOL_KEY = 'agro_demo_solicitudes_v3';
const OF_KEY = 'agro_demo_ofertas_v3';
const PED_KEY = 'agro_demo_pedidos_v3';
const PROD_KEY = 'agro_demo_productos_v2';
const fechaEnDias = (dias) => new Date(Date.now() + dias * 86400000).toISOString().split('T')[0];

function datosInicialesComercio() {
  return {
    solicitudes: [
      {
        id: 'sol-1',
        compradorId: 'demo-comprador',
        compradorNombre: 'Restaurante El Conuco',
        compradorTelefono: '809-555-0198',
        productoRequerido: 'Tomates Barceló',
        cantidadRequerida: 100,
        unidad: 'kg',
        presupuestoMax: 45,
        ubicacion: 'Constanza',
        estado: 'abierta',
      },
      {
        id: 'sol-2',
        compradorId: 'demo-comprador',
        compradorNombre: 'Restaurante El Conuco',
        compradorTelefono: '809-555-0198',
        productoRequerido: 'Cebolla Roja',
        cantidadRequerida: 120,
        unidad: 'kg',
        presupuestoMax: 52,
        ubicacion: 'Santo Domingo',
        estado: 'abierta',
      },
    ],
    ofertas: [
      {
        id: 'of-1',
        solicitudId: 'sol-1',
        agricultorId: 'demo-agricultor',
        agricultorNombre: 'Finquita Valle Verde',
        agricultorTelefono: '809-555-0142',
        productoId: 'prod-1',
        productoNombre: 'Tomates Barceló',
        unidad: 'kg',
        cantidadOfrecida: 150,
        precioOfrecido: 42,
        ubicacion: 'Constanza',
        fechaLimite: fechaEnDias(2),
        estado: 'pendiente',
      },
      {
        id: 'of-2',
        solicitudId: 'sol-1',
        agricultorId: 'demo-agricultor-3',
        agricultorNombre: 'Finca Los Hidalgos',
        agricultorTelefono: '809-555-0177',
        productoId: 'prod-99',
        productoNombre: 'Tomates Barceló',
        unidad: 'kg',
        cantidadOfrecida: 80,
        precioOfrecido: 47,
        ubicacion: 'San Cristóbal',
        fechaLimite: fechaEnDias(6),
        estado: 'pendiente',
      },
      {
        id: 'of-3',
        solicitudId: 'sol-2',
        agricultorId: 'demo-agricultor',
        agricultorNombre: 'Finquita Valle Verde',
        agricultorTelefono: '809-555-0142',
        productoId: 'prod-3',
        productoNombre: 'Cebolla Roja',
        unidad: 'kg',
        cantidadOfrecida: 200,
        precioOfrecido: 48,
        ubicacion: 'Constanza',
        fechaLimite: fechaEnDias(1),
        estado: 'pendiente',
      },
      {
        id: 'of-4',
        solicitudId: 'sol-2',
        agricultorId: 'demo-agricultor-2',
        agricultorNombre: 'Agropecuaria del Sur',
        agricultorTelefono: '829-555-0188',
        productoId: 'prod-4',
        productoNombre: 'Cebolla Roja',
        unidad: 'kg',
        cantidadOfrecida: 90,
        precioOfrecido: 54,
        ubicacion: 'Azua',
        fechaLimite: fechaEnDias(7),
        estado: 'pendiente',
      },
    ],
    pedidos: [
      {
        id: 'ped-demo-1',
        compradorId: 'demo-comprador',
        compradorNombre: 'Restaurante El Conuco',
        compradorTelefono: '809-555-0198',
        agricultorId: 'demo-agricultor',
        agricultorNombre: 'Finquita Valle Verde',
        agricultorTelefono: '809-555-0142',
        productoId: 'prod-1',
        productoNombre: 'Tomates Barceló',
        unidad: 'kg',
        cantidad: 60,
        precioUnitario: 42,
        total: 2520,
        fecha: fechaEnDias(-1),
        estado: 'en_preparacion',
        historialEstados: [
          { estado: 'confirmado', fecha: fechaEnDias(-1) },
          { estado: 'en_preparacion', fecha: fechaEnDias(0) },
        ],
      },
    ],
  };
}

function initDemoComercio() {
  const init = datosInicialesComercio();
  if (!Array.isArray(safeJsonParse(localStorage.getItem(SOL_KEY), null))) {
    localStorage.setItem(SOL_KEY, JSON.stringify(init.solicitudes));
  }
  if (!Array.isArray(safeJsonParse(localStorage.getItem(OF_KEY), null))) {
    localStorage.setItem(OF_KEY, JSON.stringify(init.ofertas));
  }
  if (!Array.isArray(safeJsonParse(localStorage.getItem(PED_KEY), null))) {
    localStorage.setItem(PED_KEY, JSON.stringify(init.pedidos));
  }
}

export function resetearComercioDemo() {
  const init = datosInicialesComercio();
  localStorage.setItem(SOL_KEY, JSON.stringify(init.solicitudes));
  localStorage.setItem(OF_KEY, JSON.stringify(init.ofertas));
  localStorage.setItem(PED_KEY, JSON.stringify(init.pedidos));
}

export async function crearSolicitud(datos) {
  const payload = {
    ...datos,
    unidad: datos.unidad || 'kg',
    cantidadRequerida: Number(datos.cantidadRequerida),
    presupuestoMax: Number(datos.presupuestoMax),
    estado: 'abierta',
  };

  if (!isFirebaseConfigured) {
    initDemoComercio();
    const lista = safeJsonParse(localStorage.getItem(SOL_KEY), []);
    const nueva = { ...payload, id: 'sol-' + Date.now() };
    localStorage.setItem(SOL_KEY, JSON.stringify([nueva, ...lista]));
    return nueva;
  }

  return addDoc(collection(db, 'solicitudes'), {
    ...payload,
    creadoEn: serverTimestamp(),
  });
}

export async function cancelarSolicitud(solicitudId, compradorUid) {
  if (!isFirebaseConfigured) {
    initDemoComercio();
    const sols = safeJsonParse(localStorage.getItem(SOL_KEY), []);
    const target = sols.find((s) => s.id === solicitudId);
    if (!target) throw new Error('Solicitud no encontrada.');
    if (compradorUid && target.compradorId !== compradorUid) {
      throw new Error('Solo el comprador que publicó esta solicitud puede cancelarla.');
    }
    if (target.estado !== 'abierta') {
      throw new Error('Solo se pueden cancelar solicitudes abiertas.');
    }
    const updatedSols = sols.map((s) => (s.id === solicitudId ? { ...s, estado: 'cancelada' } : s));
    localStorage.setItem(SOL_KEY, JSON.stringify(updatedSols));

    const ofs = safeJsonParse(localStorage.getItem(OF_KEY), []).map((o) =>
      o.solicitudId === solicitudId && o.estado === 'pendiente' ? { ...o, estado: 'no_seleccionada' } : o
    );
    localStorage.setItem(OF_KEY, JSON.stringify(ofs));
    return;
  }

  await updateDoc(doc(db, 'solicitudes', solicitudId), { estado: 'cancelada' });
  const ofertasPendientes = await obtenerOfertasPorSolicitud(solicitudId);
  await Promise.all(
    ofertasPendientes
      .filter((o) => o.estado === 'pendiente')
      .map((o) => updateDoc(doc(db, 'ofertas', o.id), { estado: 'no_seleccionada' }).catch(() => {}))
  );
}

export async function obtenerSolicitudes() {
  if (!isFirebaseConfigured) {
    initDemoComercio();
    return safeJsonParse(localStorage.getItem(SOL_KEY), []);
  }
  const q = query(collection(db, 'solicitudes'), orderBy('creadoEn', 'desc'));
  const snap = await getDocs(q);
  return snap.docs.map((d) => ({ id: d.id, ...d.data() }));
}

export async function enviarOferta(datos) {
  const cantidadOfrecida = Number(datos.cantidadOfrecida);
  const precioOfrecido = Number(datos.precioOfrecido);
  if (cantidadOfrecida <= 0 || precioOfrecido <= 0) {
    throw new Error('La cantidad y el precio ofertados deben ser mayores a 0.');
  }

  const payload = {
    ...datos,
    cantidadOfrecida,
    precioOfrecido,
    estado: 'pendiente',
  };

  if (!isFirebaseConfigured) {
    initDemoComercio();
    const lista = safeJsonParse(localStorage.getItem(OF_KEY), []);
    const nueva = { ...payload, id: 'of-' + Date.now() };
    localStorage.setItem(OF_KEY, JSON.stringify([nueva, ...lista]));
    return nueva;
  }

  return addDoc(collection(db, 'ofertas'), {
    ...payload,
    creadoEn: serverTimestamp(),
  });
}

export async function retirarOferta(ofertaId, agricultorUid) {
  if (!isFirebaseConfigured) {
    initDemoComercio();
    const ofs = safeJsonParse(localStorage.getItem(OF_KEY), []);
    const target = ofs.find((o) => o.id === ofertaId);
    if (!target) throw new Error('Oferta no encontrada.');
    if (agricultorUid && target.agricultorId !== agricultorUid) {
      throw new Error('Solo el productor propietario puede retirar esta oferta.');
    }
    if (target.estado !== 'pendiente') {
      throw new Error('Solo se pueden retirar ofertas pendientes.');
    }
    const updated = ofs.map((o) => (o.id === ofertaId ? { ...o, estado: 'retirada' } : o));
    localStorage.setItem(OF_KEY, JSON.stringify(updated));
    return;
  }

  await updateDoc(doc(db, 'ofertas', ofertaId), { estado: 'retirada' });
}

export async function enviarContraoferta(ofertaId, { precioPropuesto, mensaje = '', compradorUid = null }) {
  const precioNum = Number(precioPropuesto);
  if (!Number.isFinite(precioNum) || precioNum <= 0) {
    throw new Error('Ingresa un precio de contraoferta válido mayor a RD$ 0.');
  }
  const nota = String(mensaje || '').trim().slice(0, 220);
  const contraoferta = {
    precioPropuesto: precioNum,
    mensaje: nota,
    estado: 'pendiente',
    compradorUid: compradorUid || '',
    fecha: new Date().toISOString().split('T')[0],
  };

  if (!isFirebaseConfigured) {
    initDemoComercio();
    const ofs = safeJsonParse(localStorage.getItem(OF_KEY), []);
    const target = ofs.find((o) => o.id === ofertaId);
    if (!target) throw new Error('Oferta no encontrada.');
    if (target.estado !== 'pendiente') {
      throw new Error('Solo puedes contraofertar ofertas pendientes.');
    }
    const sols = safeJsonParse(localStorage.getItem(SOL_KEY), []);
    const sol = sols.find((s) => s.id === target.solicitudId);
    if (compradorUid && sol && sol.compradorId !== compradorUid) {
      throw new Error('Solo el comprador dueño de la solicitud puede enviar una contraoferta.');
    }
    const updated = ofs.map((o) => (o.id === ofertaId ? { ...o, contraoferta } : o));
    localStorage.setItem(OF_KEY, JSON.stringify(updated));
    return updated.find((o) => o.id === ofertaId);
  }

  await updateDoc(doc(db, 'ofertas', ofertaId), { contraoferta });
  return { id: ofertaId, contraoferta };
}

export async function responderContraoferta(ofertaId, aceptar, agricultorUid = null) {
  if (!isFirebaseConfigured) {
    initDemoComercio();
    const ofs = safeJsonParse(localStorage.getItem(OF_KEY), []);
    const target = ofs.find((o) => o.id === ofertaId);
    if (!target || !target.contraoferta || target.contraoferta.estado !== 'pendiente') {
      throw new Error('No hay una contraoferta pendiente por responder.');
    }
    if (agricultorUid && target.agricultorId !== agricultorUid) {
      throw new Error('Solo el productor propietario de la oferta puede responder.');
    }
    const updated = ofs.map((o) => {
      if (o.id !== ofertaId) return o;
      if (aceptar) {
        return {
          ...o,
          precioOfrecido: Number(o.contraoferta.precioPropuesto),
          contraoferta: { ...o.contraoferta, estado: 'aceptada' },
        };
      }
      return {
        ...o,
        contraoferta: { ...o.contraoferta, estado: 'rechazada' },
      };
    });
    localStorage.setItem(OF_KEY, JSON.stringify(updated));
    return updated.find((o) => o.id === ofertaId);
  }

  const ofertaRef = doc(db, 'ofertas', ofertaId);
  await runTransaction(db, async (transaction) => {
    const snap = await transaction.get(ofertaRef);
    if (!snap.exists()) throw new Error('Oferta no encontrada.');
    const data = snap.data();
    if (!data.contraoferta || data.contraoferta.estado !== 'pendiente') {
      throw new Error('No hay una contraoferta pendiente.');
    }
    if (aceptar) {
      transaction.update(ofertaRef, {
        precioOfrecido: Number(data.contraoferta.precioPropuesto),
        contraoferta: { ...data.contraoferta, estado: 'aceptada' },
      });
    } else {
      transaction.update(ofertaRef, {
        contraoferta: { ...data.contraoferta, estado: 'rechazada' },
      });
    }
  });
}

export async function obtenerOfertasPorSolicitud(solicitudId) {
  if (!isFirebaseConfigured) {
    initDemoComercio();
    return safeJsonParse(localStorage.getItem(OF_KEY), []).filter((o) => o.solicitudId === solicitudId);
  }
  const q = query(collection(db, 'ofertas'), where('solicitudId', '==', solicitudId));
  const snap = await getDocs(q);
  return snap.docs.map((d) => ({ id: d.id, ...d.data() }));
}

export async function obtenerOfertasPendientes() {
  if (!isFirebaseConfigured) {
    initDemoComercio();
    return safeJsonParse(localStorage.getItem(OF_KEY), []).filter((o) => o.estado === 'pendiente');
  }
  const q = query(collection(db, 'ofertas'), where('estado', '==', 'pendiente'));
  const snap = await getDocs(q);
  return snap.docs.map((d) => ({ id: d.id, ...d.data() }));
}

export async function aceptarOfertaYCrearPedido(solicitud, oferta, compradorUid = null) {
  if (compradorUid && solicitud.compradorId && solicitud.compradorId !== compradorUid) {
    throw new Error('Solo el comprador dueño de esta solicitud puede adjudicar una oferta.');
  }
  if (solicitud.estado !== 'abierta') {
    throw new Error('Esta solicitud ya no está abierta para adjudicación.');
  }
  if (oferta.estado !== 'pendiente') {
    throw new Error('Esta oferta ya no está disponible.');
  }

  const hoy = new Date().toISOString().split('T')[0];

  if (!isFirebaseConfigured) {
    initDemoComercio();
    const prods = safeJsonParse(localStorage.getItem(PROD_KEY), []);
    const sols = safeJsonParse(localStorage.getItem(SOL_KEY), []);
    const solActual = sols.find((s) => s.id === solicitud.id);
    if (solActual && solActual.estado !== 'abierta') {
      throw new Error('Esta solicitud ya fue cerrada o cancelada.');
    }

    const cantidadCompra = Math.min(Number(solicitud.cantidadRequerida), Number(oferta.cantidadOfrecida));
    const prodEncontrado = prods.find((p) => p.id === oferta.productoId);
    if (prodEncontrado && Number(prodEncontrado.cantidad) < cantidadCompra) {
      throw new Error(`Inventario insuficiente. Quedan ${prodEncontrado.cantidad} ${prodEncontrado.unidad || 'uds'} disponibles.`);
    }

    const updatedProds = prods.map((p) =>
      p.id === oferta.productoId ? { ...p, cantidad: Math.max(0, Number(p.cantidad) - cantidadCompra) } : p
    );
    localStorage.setItem(PROD_KEY, JSON.stringify(updatedProds));

    const updatedSols = sols.map((s) => (s.id === solicitud.id ? { ...s, estado: 'cerrada' } : s));
    localStorage.setItem(SOL_KEY, JSON.stringify(updatedSols));

    const updatedOfs = safeJsonParse(localStorage.getItem(OF_KEY), []).map((o) => {
      if (o.id === oferta.id) return { ...o, estado: 'aceptada' };
      if (o.solicitudId === solicitud.id && o.estado === 'pendiente') {
        return { ...o, estado: 'no_seleccionada' };
      }
      return o;
    });
    localStorage.setItem(OF_KEY, JSON.stringify(updatedOfs));

    const peds = safeJsonParse(localStorage.getItem(PED_KEY), []);
    const nuevoPedido = {
      id: 'ped-' + Date.now(),
      solicitudId: solicitud.id,
      ofertaId: oferta.id,
      productoId: oferta.productoId,
      compradorId: solicitud.compradorId,
      compradorNombre: solicitud.compradorNombre,
      compradorTelefono: solicitud.compradorTelefono || '',
      agricultorId: oferta.agricultorId,
      agricultorNombre: oferta.agricultorNombre,
      agricultorTelefono: oferta.agricultorTelefono || prodEncontrado?.agricultorTelefono || '',
      productoNombre: oferta.productoNombre,
      unidad: oferta.unidad || solicitud.unidad || prodEncontrado?.unidad || 'uds',
      cantidad: cantidadCompra,
      precioUnitario: Number(oferta.precioOfrecido),
      total: cantidadCompra * Number(oferta.precioOfrecido),
      fecha: hoy,
      estado: 'confirmado',
      historialEstados: [{ estado: 'confirmado', fecha: hoy }],
    };
    peds.unshift(nuevoPedido);
    localStorage.setItem(PED_KEY, JSON.stringify(peds));
    return nuevoPedido;
  }

  const productoRef = doc(db, 'productos', oferta.productoId);
  const solicitudRef = doc(db, 'solicitudes', solicitud.id);
  const ofertaRef = doc(db, 'ofertas', oferta.id);
  const nuevoPedidoRef = doc(collection(db, 'pedidos'));

  await runTransaction(db, async (transaction) => {
    const [prodSnap, solSnap, ofSnap] = await Promise.all([
      transaction.get(productoRef),
      transaction.get(solicitudRef),
      transaction.get(ofertaRef),
    ]);

    if (!solSnap.exists()) throw new Error('La solicitud ya no existe.');
    if (solSnap.data().estado !== 'abierta') {
      throw new Error('Esta solicitud ya fue adjudicada o cancelada.');
    }
    if (!ofSnap.exists() || ofSnap.data().estado !== 'pendiente') {
      throw new Error('Esta oferta ya no está disponible.');
    }
    if (!prodSnap.exists()) throw new Error('El lote del producto ya no existe.');

    const stockActual = Number(prodSnap.data().cantidad);
    const cantidadCompra = Math.min(Number(solicitud.cantidadRequerida), Number(oferta.cantidadOfrecida));
    if (stockActual < cantidadCompra) {
      throw new Error(`Inventario insuficiente. Quedan ${stockActual}.`);
    }

    transaction.update(productoRef, { cantidad: stockActual - cantidadCompra });
    transaction.update(solicitudRef, { estado: 'cerrada' });
    transaction.update(ofertaRef, { estado: 'aceptada' });
    transaction.set(nuevoPedidoRef, {
      solicitudId: solicitud.id,
      compradorId: solicitud.compradorId,
      compradorNombre: solicitud.compradorNombre,
      compradorTelefono: solicitud.compradorTelefono || '',
      agricultorId: oferta.agricultorId,
      agricultorNombre: oferta.agricultorNombre,
      agricultorTelefono: oferta.agricultorTelefono || prodSnap.data().agricultorTelefono || '',
      ofertaId: oferta.id,
      productoId: oferta.productoId,
      productoNombre: oferta.productoNombre,
      unidad: oferta.unidad || solicitud.unidad || prodSnap.data().unidad || 'uds',
      cantidad: cantidadCompra,
      precioUnitario: Number(oferta.precioOfrecido),
      total: cantidadCompra * Number(oferta.precioOfrecido),
      fecha: hoy,
      estado: 'confirmado',
      historialEstados: [{ estado: 'confirmado', fecha: hoy }],
      creadoEn: serverTimestamp(),
    });
  });

  // Marcar ofertas competidoras como no_seleccionada fuera de la transacción crítica
  const otras = await obtenerOfertasPorSolicitud(solicitud.id);
  await Promise.all(
    otras
      .filter((o) => o.id !== oferta.id && o.estado === 'pendiente')
      .map((o) => updateDoc(doc(db, 'ofertas', o.id), { estado: 'no_seleccionada' }).catch(() => {}))
  );
}

const TRANSICIONES_PERMITIDAS = {
  agricultor: {
    confirmado: ['en_preparacion', 'cancelado'],
    en_preparacion: ['en_transito', 'cancelado'],
  },
  comprador: {
    confirmado: ['cancelado'],
    en_transito: ['entregado'],
  },
};

export function obtenerTransicionesPedido(estadoActual, rol) {
  return TRANSICIONES_PERMITIDAS[rol]?.[estadoActual] || [];
}

export async function actualizarEstadoPedido(pedidoId, nuevoEstado, actorUid, rol) {
  const hoy = new Date().toISOString().split('T')[0];

  if (!isFirebaseConfigured) {
    initDemoComercio();
    const peds = safeJsonParse(localStorage.getItem(PED_KEY), []);
    const target = peds.find((p) => p.id === pedidoId);
    if (!target) throw new Error('Pedido no encontrado.');

    const esParticipante =
      (rol === 'agricultor' && target.agricultorId === actorUid) ||
      (rol === 'comprador' && target.compradorId === actorUid);
    if (!esParticipante) {
      throw new Error('No tienes permisos para actualizar este pedido.');
    }

    const permitidos = obtenerTransicionesPedido(target.estado, rol);
    if (!permitidos.includes(nuevoEstado)) {
      throw new Error('Transición de estado no permitida para tu rol.');
    }

    // Si se cancela antes de salir a tránsito, restauramos el stock del lote
    if (nuevoEstado === 'cancelado' && target.productoId) {
      const prods = safeJsonParse(localStorage.getItem(PROD_KEY), []);
      const restored = prods.map((p) =>
        p.id === target.productoId ? { ...p, cantidad: Number(p.cantidad) + Number(target.cantidad) } : p
      );
      localStorage.setItem(PROD_KEY, JSON.stringify(restored));
    }

    const historial = [...(target.historialEstados || []), { estado: nuevoEstado, fecha: hoy }];
    const updated = peds.map((p) =>
      p.id === pedidoId ? { ...p, estado: nuevoEstado, historialEstados: historial } : p
    );
    localStorage.setItem(PED_KEY, JSON.stringify(updated));
    return updated.find((p) => p.id === pedidoId);
  }

  const pedidoRef = doc(db, 'pedidos', pedidoId);
  await runTransaction(db, async (transaction) => {
    const snap = await transaction.get(pedidoRef);
    if (!snap.exists()) throw new Error('Pedido no encontrado.');
    const data = snap.data();

    const permitidos = obtenerTransicionesPedido(data.estado, rol);
    if (!permitidos.includes(nuevoEstado)) {
      throw new Error('Transición de estado no permitida para tu rol.');
    }

    if (nuevoEstado === 'cancelado' && data.productoId) {
      const prodRef = doc(db, 'productos', data.productoId);
      const prodSnap = await transaction.get(prodRef);
      if (prodSnap.exists()) {
        transaction.update(prodRef, {
          cantidad: Number(prodSnap.data().cantidad) + Number(data.cantidad),
        });
      }
    }

    const historial = [...(data.historialEstados || []), { estado: nuevoEstado, fecha: hoy }];
    transaction.update(pedidoRef, {
      estado: nuevoEstado,
      historialEstados: historial,
      actualizadoEn: serverTimestamp(),
    });
  });
}

export async function obtenerPedidos({ uid = null, rol = null } = {}) {
  if (!isFirebaseConfigured) {
    initDemoComercio();
    const todos = safeJsonParse(localStorage.getItem(PED_KEY), []);
    if (!uid) return todos;
    return todos.filter((p) => p.compradorId === uid || p.agricultorId === uid);
  }

  if (uid && rol) {
    const campo = rol === 'agricultor' ? 'agricultorId' : 'compradorId';
    const q = query(collection(db, 'pedidos'), where(campo, '==', uid), orderBy('creadoEn', 'desc'));
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({ id: d.id, ...d.data() }));
  }

  const q = query(collection(db, 'pedidos'), orderBy('creadoEn', 'desc'));
  const snap = await getDocs(q);
  return snap.docs.map((d) => ({ id: d.id, ...d.data() }));
}
