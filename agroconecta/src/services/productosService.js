import { auth, db, storage, isFirebaseConfigured } from './firebase';
import { collection, addDoc, getDocs, doc, updateDoc, deleteDoc, query, orderBy, serverTimestamp } from 'firebase/firestore';
import { ref, uploadBytes, getDownloadURL } from 'firebase/storage';
import { safeJsonParse } from '../utils/constants';

const DEMO_KEY = 'agro_demo_productos_v2';
const fechaEnDias = (dias) => new Date(Date.now() + dias * 86400000).toISOString().split('T')[0];

const DIAS_SEMILLA_POR_ID = {
  'prod-1': 2,
  'prod-99': 6,
  'prod-2': 5,
  'prod-3': 1,
  'prod-4': 7,
  'prod-5': 3,
};

export const FALLBACK_IMAGEN_SVG =
  'data:image/svg+xml;utf8,' +
  encodeURIComponent(
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 260"><rect width="400" height="260" fill="#ecfdf5"/><circle cx="200" cy="115" r="42" fill="#15803d" opacity="0.15"/><path d="M200 84c-20 0-34 15-34 34 0 18 14 30 34 30s34-12 34-30c0-19-14-34-34-34zm0 16c9 0 16 7 16 16s-7 16-16 16-16-7-16-16 7-16 16-16z" fill="#15803d"/><text x="200" y="195" text-anchor="middle" font-family="sans-serif" font-size="16" font-weight="bold" fill="#14532d">AgroConecta RD</text></svg>'
  );

const IMAGEN_POR_CATEGORIA = {
  Hortalizas: 'https://images.unsplash.com/photo-1592924357228-91a4daadcfea?auto=format&fit=crop&w=700&q=80',
  Frutas: 'https://images.unsplash.com/photo-1523049673857-eb18f1d7b578?auto=format&fit=crop&w=700&q=80',
  'Víveres y Tubérculos': 'https://images.unsplash.com/photo-1603833665858-e61d17a86224?auto=format&fit=crop&w=700&q=80',
  'Granos y Cereales': 'https://images.unsplash.com/photo-1586201375761-83865001e31c?auto=format&fit=crop&w=700&q=80',
};

const DATOS_INICIALES = [
  {
    id: 'prod-1',
    nombre: 'Tomates Barceló',
    categoria: 'Hortalizas',
    descripcion: 'Tomate fresco de invernadero, calibre grande, recién cosechado y listo para despacho inmediato.',
    precio: 42,
    unidad: 'kg',
    cantidad: 150,
    agricultorId: 'demo-agricultor',
    agricultorNombre: 'Finquita Valle Verde',
    agricultorTelefono: '809-555-0142',
    ubicacion: 'Constanza',
    fechaLimite: fechaEnDias(2),
    imagenUrl: 'https://images.unsplash.com/photo-1592924357228-91a4daadcfea?auto=format&fit=crop&w=700&q=80',
  },
  {
    id: 'prod-99',
    nombre: 'Tomates Barceló',
    categoria: 'Hortalizas',
    descripcion: 'Lote clasificado de campo abierto en San Cristóbal, ideal para restaurantes y cadenas de comida.',
    precio: 47,
    unidad: 'kg',
    cantidad: 120,
    agricultorId: 'demo-agricultor-3',
    agricultorNombre: 'Finca Los Hidalgos',
    agricultorTelefono: '809-555-0177',
    ubicacion: 'San Cristóbal',
    fechaLimite: fechaEnDias(6),
    imagenUrl: 'https://images.unsplash.com/photo-1546094096-0df4bcaaa337?auto=format&fit=crop&w=700&q=80',
  },
  {
    id: 'prod-2',
    nombre: 'Plátano Barahonero',
    categoria: 'Víveres y Tubérculos',
    descripcion: 'Racimos seleccionados de primera calidad, corte reciente con excelente rendimiento en cocina.',
    precio: 22,
    unidad: 'unidad',
    cantidad: 500,
    agricultorId: 'demo-agricultor-2',
    agricultorNombre: 'Agropecuaria del Sur',
    agricultorTelefono: '829-555-0188',
    ubicacion: 'Baní',
    fechaLimite: fechaEnDias(5),
    imagenUrl: 'https://images.unsplash.com/photo-1603833665858-e61d17a86224?auto=format&fit=crop&w=700&q=80',
  },
  {
    id: 'prod-3',
    nombre: 'Cebolla Roja',
    categoria: 'Hortalizas',
    descripcion: 'Sacos curados y secos de alta durabilidad, seleccionados para supermercados y distribuidores.',
    precio: 48,
    precioOriginal: 56,
    rescateActivo: true,
    descuentoPorcentaje: 15,
    unidad: 'kg',
    cantidad: 200,
    agricultorId: 'demo-agricultor',
    agricultorNombre: 'Finquita Valle Verde',
    agricultorTelefono: '809-555-0142',
    ubicacion: 'Constanza',
    fechaLimite: fechaEnDias(1),
    imagenUrl: 'https://images.unsplash.com/photo-1618512496248-a07fe83aa8cb?auto=format&fit=crop&w=700&q=80',
  },
  {
    id: 'prod-4',
    nombre: 'Cebolla Roja',
    categoria: 'Hortalizas',
    descripcion: 'Cosecha fresca de la zona sur, empacada en mallas ventiladas de 25 kg.',
    precio: 54,
    unidad: 'kg',
    cantidad: 180,
    agricultorId: 'demo-agricultor-2',
    agricultorNombre: 'Agropecuaria del Sur',
    agricultorTelefono: '829-555-0188',
    ubicacion: 'Azua',
    fechaLimite: fechaEnDias(7),
    imagenUrl: 'https://images.unsplash.com/photo-1508747703725-719777637510?auto=format&fit=crop&w=700&q=80',
  },
  {
    id: 'prod-5',
    nombre: 'Aguacate Semil 34',
    categoria: 'Frutas',
    descripcion: 'Fruta de exportación de piel verde brillante y pulpa cremosa, punto óptimo de maduración.',
    precio: 65,
    unidad: 'unidad',
    cantidad: 240,
    agricultorId: 'demo-agricultor',
    agricultorNombre: 'Finquita Valle Verde',
    agricultorTelefono: '809-555-0142',
    ubicacion: 'San Cristóbal',
    fechaLimite: fechaEnDias(3),
    imagenUrl: 'https://images.unsplash.com/photo-1523049673857-eb18f1d7b578?auto=format&fit=crop&w=700&q=80',
  },
];

function leerArchivoComoDataUrl(archivo) {
  return new Promise((resolve) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result);
    reader.onerror = () => resolve(null);
    reader.readAsDataURL(archivo);
  });
}

function refrescarFechasSemillaVencidas(lista) {
  const hoy = fechaEnDias(0);
  let huboCambio = false;
  const actualizada = lista.map((p) => {
    const diasSemilla = DIAS_SEMILLA_POR_ID[p.id];
    if (diasSemilla && p.fechaLimite && p.fechaLimite < hoy) {
      huboCambio = true;
      return { ...p, fechaLimite: fechaEnDias(diasSemilla) };
    }
    return p;
  });
  return { actualizada, huboCambio };
}

function getLocalProductos() {
  const parsed = safeJsonParse(localStorage.getItem(DEMO_KEY), null);
  if (!Array.isArray(parsed)) {
    localStorage.setItem(DEMO_KEY, JSON.stringify(DATOS_INICIALES));
    return DATOS_INICIALES;
  }
  const { actualizada, huboCambio } = refrescarFechasSemillaVencidas(parsed);
  if (huboCambio) {
    localStorage.setItem(DEMO_KEY, JSON.stringify(actualizada));
  }
  return actualizada;
}

export function resetearProductosDemo() {
  localStorage.setItem(DEMO_KEY, JSON.stringify(DATOS_INICIALES));
  return DATOS_INICIALES;
}

function construirRutaImagenProducto(archivoImagen, fallbackUid = '') {
  const uid = auth?.currentUser?.uid || fallbackUid || 'anon';
  const nombreLimpio = String(archivoImagen.name || 'lote.jpg').replace(/[^a-zA-Z0-9._-]/g, '_');
  return `productos/${uid}_${Date.now()}_${nombreLimpio}`;
}

export async function crearProducto(datos, archivoImagen) {
  let imagenUrl = IMAGEN_POR_CATEGORIA[datos.categoria] || IMAGEN_POR_CATEGORIA.Hortalizas;

  if (archivoImagen) {
    if (!archivoImagen.type.startsWith('image/')) {
      throw new Error('Selecciona una imagen válida (JPG, PNG o WebP).');
    }
    if (archivoImagen.size > 5 * 1024 * 1024) {
      throw new Error('La imagen del lote no puede superar los 5 MB.');
    }
  }

  if (!isFirebaseConfigured) {
    if (archivoImagen) {
      const localUrl = await leerArchivoComoDataUrl(archivoImagen);
      if (localUrl) imagenUrl = localUrl;
    }
    const lista = getLocalProductos();
    const nuevo = {
      ...datos,
      id: 'prod-' + Date.now(),
      precio: Number(datos.precio),
      cantidad: Number(datos.cantidad),
      imagenUrl,
    };
    localStorage.setItem(DEMO_KEY, JSON.stringify([nuevo, ...lista]));
    return nuevo;
  }

  if (archivoImagen) {
    const storageRef = ref(storage, construirRutaImagenProducto(archivoImagen, datos.agricultorId));
    await uploadBytes(storageRef, archivoImagen);
    imagenUrl = await getDownloadURL(storageRef);
  }
  return addDoc(collection(db, 'productos'), {
    ...datos,
    precio: Number(datos.precio),
    cantidad: Number(datos.cantidad),
    imagenUrl,
    creadoEn: serverTimestamp(),
  });
}

export async function actualizarProducto(id, cambios, archivoImagen = null) {
  if (archivoImagen) {
    if (!archivoImagen.type.startsWith('image/')) {
      throw new Error('Selecciona una imagen válida (JPG, PNG o WebP).');
    }
    if (archivoImagen.size > 5 * 1024 * 1024) {
      throw new Error('La imagen del lote no puede superar los 5 MB.');
    }
  }

  if (!isFirebaseConfigured) {
    let nuevaImagenUrl;
    if (archivoImagen) {
      nuevaImagenUrl = await leerArchivoComoDataUrl(archivoImagen);
    }
    const lista = getLocalProductos().map((p) =>
      p.id === id
        ? {
            ...p,
            ...cambios,
            precio: Number(cambios.precio),
            cantidad: Number(cambios.cantidad),
            ...(nuevaImagenUrl ? { imagenUrl: nuevaImagenUrl } : {}),
          }
        : p
    );
    localStorage.setItem(DEMO_KEY, JSON.stringify(lista));
    return;
  }

  const payload = {
    ...cambios,
    precio: Number(cambios.precio),
    cantidad: Number(cambios.cantidad),
  };

  if (archivoImagen) {
    const storageRef = ref(storage, construirRutaImagenProducto(archivoImagen, cambios.agricultorId));
    await uploadBytes(storageRef, archivoImagen);
    payload.imagenUrl = await getDownloadURL(storageRef);
  }

  await updateDoc(doc(db, 'productos', id), payload);
}

export async function eliminarProducto(id) {
  if (!isFirebaseConfigured) {
    const lista = getLocalProductos().filter((p) => p.id !== id);
    localStorage.setItem(DEMO_KEY, JSON.stringify(lista));
    return;
  }
  await deleteDoc(doc(db, 'productos', id));
}

export async function obtenerProductos() {
  if (!isFirebaseConfigured) return getLocalProductos();
  const q = query(collection(db, 'productos'), orderBy('creadoEn', 'desc'));
  const snap = await getDocs(q);
  return snap.docs.map((d) => ({ id: d.id, ...d.data() }));
}

export async function activarRescateProducto(producto, porcentaje = 15) {
  const pct = Math.min(40, Math.max(5, Number(porcentaje) || 15));
  const precioBase = Number(producto.precioOriginal || producto.precio);
  const nuevoPrecio = Math.max(1, Math.round(precioBase * (1 - pct / 100)));
  const cambios = {
    precio: nuevoPrecio,
    precioOriginal: precioBase,
    rescateActivo: true,
    descuentoPorcentaje: pct,
  };

  if (!isFirebaseConfigured) {
    const lista = getLocalProductos().map((p) => (p.id === producto.id ? { ...p, ...cambios } : p));
    localStorage.setItem(DEMO_KEY, JSON.stringify(lista));
    return lista.find((p) => p.id === producto.id);
  }

  await updateDoc(doc(db, 'productos', producto.id), cambios);
  return { ...producto, ...cambios };
}

export async function desactivarRescateProducto(producto) {
  const precioRestaurado = Number(producto.precioOriginal || producto.precio);
  const cambios = {
    precio: precioRestaurado,
    precioOriginal: null,
    rescateActivo: false,
    descuentoPorcentaje: 0,
  };

  if (!isFirebaseConfigured) {
    const lista = getLocalProductos().map((p) => (p.id === producto.id ? { ...p, ...cambios } : p));
    localStorage.setItem(DEMO_KEY, JSON.stringify(lista));
    return lista.find((p) => p.id === producto.id);
  }

  await updateDoc(doc(db, 'productos', producto.id), cambios);
  return { ...producto, ...cambios };
}
