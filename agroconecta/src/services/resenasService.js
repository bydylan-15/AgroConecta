import { db, isFirebaseConfigured } from './firebase';
import { collection, addDoc, getDocs, deleteDoc, doc, query, orderBy, serverTimestamp } from 'firebase/firestore';
import { safeJsonParse } from '../utils/constants';

const RESENAS_KEY = 'agro_demo_resenas_v1';
const fechaEnDias = (dias) => new Date(Date.now() + dias * 86400000).toISOString().split('T')[0];

export const ETIQUETAS_RESENA = [
  'Excelente frescura',
  'Entrega puntual',
  'Peso exacto',
  'Buen empaque',
  'Precio justo',
  'Buena comunicación',
];

const RESENAS_INICIALES = [
  {
    id: 'res-demo-1',
    compradorId: 'demo-comprador',
    compradorNombre: 'Restaurante El Conuco',
    agricultorId: 'demo-agricultor',
    agricultorNombre: 'Finquita Valle Verde',
    pedidoId: 'ped-demo-1',
    calificacion: 5,
    frescura: 5,
    puntualidad: 5,
    cumplimiento: 5,
    etiquetas: ['Excelente frescura', 'Entrega puntual', 'Peso exacto'],
    comentario:
      'Los tomates Barceló llegaron recién cortados desde Constanza, sin golpes y con calibre parejo. Excelente coordinación directa.',
    compraVerificada: true,
    fecha: fechaEnDias(-2),
  },
  {
    id: 'res-demo-2',
    compradorId: 'demo-comprador-2',
    compradorNombre: 'Supermercado La Canasta',
    agricultorId: 'demo-agricultor',
    agricultorNombre: 'Finquita Valle Verde',
    pedidoId: '',
    calificacion: 5,
    frescura: 5,
    puntualidad: 4,
    cumplimiento: 5,
    etiquetas: ['Excelente frescura', 'Buen empaque', 'Precio justo'],
    comentario:
      'La cebolla roja vino bien curada y seca en sacos ventilados. Repetiremos pedido semanal para nuestras sucursales.',
    compraVerificada: true,
    fecha: fechaEnDias(-5),
  },
  {
    id: 'res-demo-3',
    compradorId: 'demo-comprador-3',
    compradorNombre: 'Comedor Doña Rosa',
    agricultorId: 'demo-agricultor-2',
    agricultorNombre: 'Agropecuaria del Sur',
    pedidoId: '',
    calificacion: 4,
    frescura: 5,
    puntualidad: 4,
    cumplimiento: 4,
    etiquetas: ['Precio justo', 'Buena comunicación'],
    comentario:
      'Plátano Barahonero de muy buen tamaño y rendimiento. La entrega tardó un poco por tráfico en la autopista pero avisaron a tiempo.',
    compraVerificada: true,
    fecha: fechaEnDias(-4),
  },
  {
    id: 'res-demo-4',
    compradorId: 'demo-comprador-2',
    compradorNombre: 'Supermercado La Canasta',
    agricultorId: 'demo-agricultor-3',
    agricultorNombre: 'Finca Los Hidalgos',
    pedidoId: '',
    calificacion: 5,
    frescura: 5,
    puntualidad: 5,
    cumplimiento: 4,
    etiquetas: ['Entrega puntual', 'Buen empaque'],
    comentario:
      'Muy buen trato y entregas consistentes en San Cristóbal. Producto clasificado tal como se publicó en el catálogo.',
    compraVerificada: false,
    fecha: fechaEnDias(-7),
  },
];

function getLocalResenas() {
  const parsed = safeJsonParse(localStorage.getItem(RESENAS_KEY), null);
  if (!Array.isArray(parsed)) {
    localStorage.setItem(RESENAS_KEY, JSON.stringify(RESENAS_INICIALES));
    return RESENAS_INICIALES;
  }
  return parsed;
}

export function resetearResenasDemo() {
  localStorage.setItem(RESENAS_KEY, JSON.stringify(RESENAS_INICIALES));
  return RESENAS_INICIALES;
}

export async function obtenerResenas() {
  if (!isFirebaseConfigured) return getLocalResenas();
  const q = query(collection(db, 'resenas'), orderBy('creadoEn', 'desc'));
  const snap = await getDocs(q);
  return snap.docs.map((d) => ({ id: d.id, ...d.data() }));
}

function validarRangoEstrellas(val, campo) {
  const num = Number(val);
  if (!Number.isFinite(num) || num < 1 || num > 5) {
    throw new Error(`La puntuación de ${campo} debe estar entre 1 y 5 estrellas.`);
  }
  return Math.round(num);
}

export async function crearResena(datos) {
  if (!datos.compradorId || !datos.agricultorId) {
    throw new Error('Faltan datos del comprador o del productor.');
  }
  if (datos.compradorId === datos.agricultorId) {
    throw new Error('No puedes publicar una reseña sobre tu propia cuenta.');
  }
  const comentario = String(datos.comentario || '').trim();
  if (comentario.length < 10) {
    throw new Error('Escribe una reseña más detallada (mínimo 10 caracteres).');
  }
  if (comentario.length > 600) {
    throw new Error('El comentario no puede superar los 600 caracteres.');
  }

  const etiquetasLimpias = Array.isArray(datos.etiquetas)
    ? datos.etiquetas.filter((e) => ETIQUETAS_RESENA.includes(e)).slice(0, 5)
    : [];

  const payload = {
    compradorId: datos.compradorId,
    compradorNombre: String(datos.compradorNombre || 'Comprador').trim(),
    agricultorId: datos.agricultorId,
    agricultorNombre: String(datos.agricultorNombre || 'Productor').trim(),
    pedidoId: String(datos.pedidoId || ''),
    calificacion: validarRangoEstrellas(datos.calificacion, 'calificación general'),
    frescura: validarRangoEstrellas(datos.frescura ?? datos.calificacion, 'frescura'),
    puntualidad: validarRangoEstrellas(datos.puntualidad ?? datos.calificacion, 'puntualidad'),
    cumplimiento: validarRangoEstrellas(datos.cumplimiento ?? datos.calificacion, 'cumplimiento'),
    etiquetas: etiquetasLimpias,
    comentario,
    compraVerificada: Boolean(datos.compraVerificada),
    fecha: new Date().toISOString().split('T')[0],
  };

  if (!isFirebaseConfigured) {
    const lista = getLocalResenas();
    const nueva = { ...payload, id: 'res-' + Date.now() };
    localStorage.setItem(RESENAS_KEY, JSON.stringify([nueva, ...lista]));
    return nueva;
  }

  const docRef = await addDoc(collection(db, 'resenas'), {
    ...payload,
    creadoEn: serverTimestamp(),
  });
  return { id: docRef.id, ...payload };
}

export async function eliminarResena(resenaId, compradorUid) {
  if (!isFirebaseConfigured) {
    const lista = getLocalResenas();
    const target = lista.find((r) => r.id === resenaId);
    if (!target) throw new Error('Reseña no encontrada.');
    if (compradorUid && target.compradorId !== compradorUid) {
      throw new Error('Solo el autor puede eliminar esta reseña.');
    }
    const filtrada = lista.filter((r) => r.id !== resenaId);
    localStorage.setItem(RESENAS_KEY, JSON.stringify(filtrada));
    return;
  }

  await deleteDoc(doc(db, 'resenas', resenaId));
}

export function calcularResumenProductores(resenas = [], productos = []) {
  const mapa = new Map();

  // Sembrar con productores que tengan productos en el catálogo
  productos.forEach((p) => {
    if (!p.agricultorId) return;
    if (!mapa.has(p.agricultorId)) {
      mapa.set(p.agricultorId, {
        agricultorId: p.agricultorId,
        agricultorNombre: p.agricultorNombre || 'Productor',
        ubicacion: p.ubicacion || 'República Dominicana',
        lotesActivos: 0,
        resenas: [],
      });
    }
    if (Number(p.cantidad) > 0) {
      mapa.get(p.agricultorId).lotesActivos += 1;
    }
  });

  // Agregar reseñas
  resenas.forEach((r) => {
    if (!r.agricultorId) return;
    if (!mapa.has(r.agricultorId)) {
      mapa.set(r.agricultorId, {
        agricultorId: r.agricultorId,
        agricultorNombre: r.agricultorNombre || 'Productor',
        ubicacion: 'República Dominicana',
        lotesActivos: 0,
        resenas: [],
      });
    }
    mapa.get(r.agricultorId).resenas.push(r);
  });

  const promedio = (arr, campo) => {
    if (!arr.length) return 0;
    const sum = arr.reduce((acc, item) => acc + Number(item[campo] || item.calificacion || 0), 0);
    return Number((sum / arr.length).toFixed(1));
  };

  const lista = Array.from(mapa.values()).map((entry) => {
    const totalResenas = entry.resenas.length;
    const promedioGeneral = promedio(entry.resenas, 'calificacion');
    const promedioFrescura = promedio(entry.resenas, 'frescura');
    const promedioPuntualidad = promedio(entry.resenas, 'puntualidad');
    const promedioCumplimiento = promedio(entry.resenas, 'cumplimiento');
    return {
      agricultorId: entry.agricultorId,
      agricultorNombre: entry.agricultorNombre,
      ubicacion: entry.ubicacion,
      lotesActivos: entry.lotesActivos,
      totalResenas,
      promedioGeneral,
      promedioFrescura,
      promedioPuntualidad,
      promedioCumplimiento,
      destacado: totalResenas > 0 && promedioGeneral >= 4.5,
    };
  });

  lista.sort((a, b) => {
    if (b.promedioGeneral !== a.promedioGeneral) return b.promedioGeneral - a.promedioGeneral;
    return b.totalResenas - a.totalResenas;
  });

  const porId = Object.fromEntries(lista.map((item) => [item.agricultorId, item]));
  return { lista, porId };
}
