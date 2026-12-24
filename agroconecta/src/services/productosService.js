import { db, storage, isFirebaseConfigured } from './firebase';
import { collection, addDoc, getDocs, doc, updateDoc, deleteDoc, query, orderBy, serverTimestamp } from 'firebase/firestore';
import { ref, uploadBytes, getDownloadURL } from 'firebase/storage';

const DEMO_KEY = 'agro_demo_productos_v2';
const fechaEnDias = (dias) => new Date(Date.now() + dias * 86400000).toISOString().split('T')[0];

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
    unidad: 'kg',
    cantidad: 200,
    agricultorId: 'demo-agricultor',
    agricultorNombre: 'Finquita Valle Verde',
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

function getLocalProductos() {
  const saved = localStorage.getItem(DEMO_KEY);
  if (!saved) {
    localStorage.setItem(DEMO_KEY, JSON.stringify(DATOS_INICIALES));
    return DATOS_INICIALES;
  }
  return JSON.parse(saved);
}

export function resetearProductosDemo() {
  localStorage.setItem(DEMO_KEY, JSON.stringify(DATOS_INICIALES));
  return DATOS_INICIALES;
}

export async function crearProducto(datos, archivoImagen) {
  let imagenUrl = IMAGEN_POR_CATEGORIA[datos.categoria] || IMAGEN_POR_CATEGORIA.Hortalizas;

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
    const storageRef = ref(storage, `productos/${Date.now()}_${archivoImagen.name}`);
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

export async function actualizarProducto(id, cambios) {
  if (!isFirebaseConfigured) {
    const lista = getLocalProductos().map((p) =>
      p.id === id
        ? { ...p, ...cambios, precio: Number(cambios.precio), cantidad: Number(cambios.cantidad) }
        : p
    );
    localStorage.setItem(DEMO_KEY, JSON.stringify(lista));
    return;
  }
  await updateDoc(doc(db, 'productos', id), {
    ...cambios,
    precio: Number(cambios.precio),
    cantidad: Number(cambios.cantidad),
  });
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
