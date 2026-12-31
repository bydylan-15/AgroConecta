import { obtenerProductos } from './productosService';
import { obtenerPedidos, obtenerSolicitudes, obtenerOfertasPendientes } from './comercioService';
import { obtenerResenas } from './resenasService';
import { calcularDiasRestantes, formatDOP } from '../utils/formatters';
import { ESTADOS_PEDIDO, safeJsonParse } from '../utils/constants';

const LEIDAS_KEY = 'agro_notifs_leidas_v1';

function leerMapaLeidas() {
  const parsed = safeJsonParse(localStorage.getItem(LEIDAS_KEY), {});
  return parsed && typeof parsed === 'object' ? parsed : {};
}

export function obtenerLeidasUsuario(uid) {
  if (!uid) return new Set();
  const mapa = leerMapaLeidas();
  return new Set(Array.isArray(mapa[uid]) ? mapa[uid] : []);
}

export function marcarNotificacionLeida(uid, notifId) {
  if (!uid || !notifId) return;
  const mapa = leerMapaLeidas();
  const actuales = new Set(Array.isArray(mapa[uid]) ? mapa[uid] : []);
  actuales.add(notifId);
  mapa[uid] = Array.from(actuales).slice(-100);
  localStorage.setItem(LEIDAS_KEY, JSON.stringify(mapa));
}

export function marcarTodasNotificacionesLeidas(uid, ids = []) {
  if (!uid) return;
  const mapa = leerMapaLeidas();
  const actuales = new Set(Array.isArray(mapa[uid]) ? mapa[uid] : []);
  ids.forEach((id) => actuales.add(id));
  mapa[uid] = Array.from(actuales).slice(-100);
  localStorage.setItem(LEIDAS_KEY, JSON.stringify(mapa));
}

/**
 * Construye notificaciones vivas y relevantes según el rol y los datos reales del usuario.
 */
export async function obtenerNotificacionesUsuario(userData) {
  if (!userData?.uid) return [];
  const { uid, rol } = userData;
  const leidas = obtenerLeidasUsuario(uid);
  const items = [];

  const [productos, solicitudes, pedidos, resenas, ofertasPendientes] = await Promise.all([
    obtenerProductos().catch(() => []),
    obtenerSolicitudes().catch(() => []),
    obtenerPedidos({ uid, rol }).catch(() => []),
    obtenerResenas().catch(() => []),
    obtenerOfertasPendientes().catch(() => []),
  ]);

  const ofertasPorSolicitudId = new Map();
  ofertasPendientes.forEach((o) => {
    const arr = ofertasPorSolicitudId.get(o.solicitudId) || [];
    arr.push(o);
    ofertasPorSolicitudId.set(o.solicitudId, arr);
  });

  const solicitudesAbiertas = solicitudes.filter((s) => s.estado === 'abierta');
  const ofertasPorSol = solicitudesAbiertas.map((s) => ({
    solicitud: s,
    ofertas: ofertasPorSolicitudId.get(s.id) || [],
  }));

  if (rol === 'agricultor') {
    // 1. Contraofertas pendientes recibidas
    ofertasPorSol.forEach(({ solicitud, ofertas }) => {
      ofertas
        .filter((o) => o.agricultorId === uid && o.contraoferta?.estado === 'pendiente')
        .forEach((o) => {
          const id = `contra-${o.id}-${o.contraoferta.precioPropuesto}`;
          items.push({
            id,
            tipo: 'contraoferta',
            titulo: `Contraoferta en ${solicitud.productoRequerido}`,
            detalle: `${solicitud.compradorNombre} propuso ${formatDOP(o.contraoferta.precioPropuesto)}/${o.unidad || 'ud'}.`,
            ruta: '/solicitudes',
            leida: leidas.has(id),
          });
        });
    });

    // 2. Lotes propios urgentes (<= 3 días)
    productos
      .filter((p) => p.agricultorId === uid && Number(p.cantidad) > 0)
      .forEach((p) => {
        const dias = calcularDiasRestantes(p.fechaLimite);
        if (dias >= 0 && dias <= 3) {
          const id = `urgente-${p.id}-${p.fechaLimite}`;
          items.push({
            id,
            tipo: 'urgente',
            titulo: `Lote urgente: ${p.nombre}`,
            detalle:
              dias === 0
                ? `Vence hoy (${p.cantidad} ${p.unidad}). Considera activar Rescate -15%.`
                : `Vence en ${dias} día(s) (${p.cantidad} ${p.unidad}).`,
            ruta: '/catalogo',
            leida: leidas.has(id),
          });
        }
      });

    // 3. Pedidos activos por despachar
    pedidos
      .filter((p) => p.estado === 'confirmado' || p.estado === 'en_preparacion')
      .forEach((p) => {
        const id = `ped-agr-${p.id}-${p.estado}`;
        items.push({
          id,
          tipo: 'pedido',
          titulo: `Pedido por atender: ${p.productoNombre}`,
          detalle: `${p.compradorNombre} · ${p.cantidad} ${p.unidad || 'uds'} (${ESTADOS_PEDIDO[p.estado]?.label || p.estado}).`,
          ruta: '/pedidos',
          leida: leidas.has(id),
        });
      });

    // 4. Últimas reseñas recibidas
    resenas
      .filter((r) => r.agricultorId === uid)
      .slice(0, 2)
      .forEach((r) => {
        const id = `res-${r.id}`;
        items.push({
          id,
          tipo: 'resena',
          titulo: `Nueva reseña ${r.calificacion} ★`,
          detalle: `${r.compradorNombre}: “${r.comentario.slice(0, 68)}${r.comentario.length > 68 ? '…' : ''}”`,
          ruta: '/dashboard',
          leida: leidas.has(id),
        });
      });
  } else {
    // COMPRADOR
    // 1. Ofertas listas para evaluar en sus solicitudes abiertas
    ofertasPorSol
      .filter(({ solicitud }) => solicitud.compradorId === uid)
      .forEach(({ solicitud, ofertas }) => {
        const pendientes = ofertas.filter((o) => o.estado === 'pendiente');
        if (pendientes.length > 0) {
          const id = `sol-ofs-${solicitud.id}-${pendientes.length}`;
          items.push({
            id,
            tipo: 'oferta',
            titulo: `${pendientes.length} oferta(s) para ${solicitud.productoRequerido}`,
            detalle: 'Revisa el ranking 0–100 y elige la mejor opción compatible.',
            ruta: '/solicitudes',
            leida: leidas.has(id),
          });
        }
      });

    // 2. Pedidos activos en preparación / en tránsito
    pedidos
      .filter((p) => p.estado === 'en_preparacion' || p.estado === 'en_transito')
      .forEach((p) => {
        const id = `ped-comp-${p.id}-${p.estado}`;
        items.push({
          id,
          tipo: 'pedido',
          titulo: `Seguimiento: ${p.productoNombre}`,
          detalle: `${p.agricultorNombre} · Estado actual: ${ESTADOS_PEDIDO[p.estado]?.label || p.estado}.`,
          ruta: '/pedidos',
          leida: leidas.has(id),
        });
      });

    // 3. Lotes en Rescate de Cosecha (-15%)
    productos
      .filter((p) => p.rescateActivo && Number(p.cantidad) > 0 && calcularDiasRestantes(p.fechaLimite) >= 0)
      .slice(0, 2)
      .forEach((p) => {
        const id = `rescate-${p.id}`;
        items.push({
          id,
          tipo: 'urgente',
          titulo: `Rescate -${p.descuentoPorcentaje || 15}%: ${p.nombre}`,
          detalle: `${formatDOP(p.precio)}/${p.unidad} en ${p.ubicacion} (${p.agricultorNombre}).`,
          ruta: '/catalogo',
          leida: leidas.has(id),
        });
      });
  }

  return items;
}
