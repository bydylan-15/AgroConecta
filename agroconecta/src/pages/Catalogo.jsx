import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import {
  crearProducto,
  actualizarProducto,
  eliminarProducto,
  obtenerProductos,
} from '../services/productosService';
import { formatDOP, calcularDiasRestantes } from '../utils/formatters';
import Badge from '../components/ui/Badge';
import {
  PlusCircle,
  MapPin,
  Calendar,
  Search,
  Package,
  AlertTriangle,
  Pencil,
  Trash2,
  ArrowUpRight,
  X,
  CheckCircle2,
} from 'lucide-react';

const CATEGORIAS = ['Todas', 'Hortalizas', 'Frutas', 'Víveres y Tubérculos', 'Granos y Cereales'];
const ZONAS = ['Constanza', 'San Cristóbal', 'Santo Domingo', 'La Vega', 'Baní', 'Santiago', 'Azua', 'Moca'];

const FORM_INICIAL = (ubicacion = 'Constanza') => ({
  nombre: '',
  categoria: 'Hortalizas',
  descripcion: '',
  precio: '',
  unidad: 'kg',
  cantidad: '',
  ubicacion,
  fechaLimite: new Date(Date.now() + 3 * 86400000).toISOString().split('T')[0],
});

export default function Catalogo() {
  const { userData } = useAuth();
  const navigate = useNavigate();
  const [productos, setProductos] = useState([]);
  const [filtroTexto, setFiltroTexto] = useState('');
  const [filtroZona, setFiltroZona] = useState('');
  const [filtroCategoria, setFiltroCategoria] = useState('Todas');
  const [mostrarForm, setMostrarForm] = useState(false);
  const [editandoId, setEditandoId] = useState(null);
  const [imagen, setImagen] = useState(null);
  const [nuevoProd, setNuevoProd] = useState(() => FORM_INICIAL(userData?.ubicacion || 'Constanza'));
  const [toast, setToast] = useState('');

  const cargar = async () => setProductos(await obtenerProductos());
  useEffect(() => {
    cargar();
  }, []);

  const mostrarAviso = (msg) => {
    setToast(msg);
    setTimeout(() => setToast(''), 3500);
  };

  const abrirNuevo = () => {
    setEditandoId(null);
    setNuevoProd(FORM_INICIAL(userData?.ubicacion || 'Constanza'));
    setImagen(null);
    setMostrarForm(true);
  };

  const abrirEdicion = (prod) => {
    setEditandoId(prod.id);
    setNuevoProd({
      nombre: prod.nombre,
      categoria: prod.categoria,
      descripcion: prod.descripcion || '',
      precio: prod.precio,
      unidad: prod.unidad,
      cantidad: prod.cantidad,
      ubicacion: prod.ubicacion,
      fechaLimite: prod.fechaLimite,
    });
    setImagen(null);
    setMostrarForm(true);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handlePublicar = async (e) => {
    e.preventDefault();
    if (editandoId) {
      await actualizarProducto(editandoId, nuevoProd);
      mostrarAviso('Lote actualizado correctamente.');
    } else {
      await crearProducto(
        { ...nuevoProd, agricultorId: userData.uid, agricultorNombre: userData.nombre },
        imagen
      );
      mostrarAviso('¡Nuevo lote publicado en el catálogo!');
    }
    setMostrarForm(false);
    setEditandoId(null);
    setNuevoProd(FORM_INICIAL(userData?.ubicacion || 'Constanza'));
    setImagen(null);
    cargar();
  };

  const handleEliminar = async (id, nombre) => {
    await eliminarProducto(id);
    mostrarAviso(`Lote "${nombre}" eliminado del catálogo.`);
    cargar();
  };

  const filtrados = useMemo(() => {
    return productos.filter((p) => {
      const matchNombre =
        p.nombre.toLowerCase().includes(filtroTexto.toLowerCase()) ||
        (p.agricultorNombre || '').toLowerCase().includes(filtroTexto.toLowerCase());
      const matchZona = filtroZona ? p.ubicacion === filtroZona : true;
      const matchCat = filtroCategoria === 'Todas' ? true : p.categoria === filtroCategoria;
      return matchNombre && matchZona && matchCat;
    });
  }, [productos, filtroTexto, filtroZona, filtroCategoria]);

  const resumen = useMemo(() => {
    const activos = productos.filter((p) => Number(p.cantidad) > 0);
    const urgentes = activos.filter((p) => calcularDiasRestantes(p.fechaLimite) <= 3);
    const totalUnidades = activos.reduce((sum, p) => sum + Number(p.cantidad || 0), 0);
    return { activos: activos.length, urgentes: urgentes.length, totalUnidades };
  }, [productos]);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-7 space-y-6">
      {/* Toast */}
      {toast && (
        <div className="animate-fade-up flex items-center justify-between gap-3 bg-agro-900 text-white px-4 py-3 rounded-xl shadow-lg text-sm font-medium">
          <span className="flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-agro-300 shrink-0" />
            {toast}
          </span>
          <button type="button" onClick={() => setToast('')} className="text-agro-200 hover:text-white cursor-pointer">
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Header */}
      <div className="flex flex-wrap justify-between items-end gap-4">
        <div>
          <p className="text-xs font-bold uppercase tracking-wider text-agro-700 mb-1">Marketplace Agrícola RD</p>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">
            Catálogo de Cosechas Disponibles
          </h1>
          <p className="text-sm text-slate-500 mt-1">
            Oferta directa de productores dominicanos con precios transparentes en RD$ y fecha límite declarada.
          </p>
        </div>

        {userData?.rol === 'agricultor' && (
          <button
            type="button"
            onClick={mostrarForm ? () => setMostrarForm(false) : abrirNuevo}
            className="inline-flex items-center gap-2 bg-agro-700 hover:bg-agro-800 text-white px-4 py-2.5 rounded-xl font-bold text-sm shadow-sm transition-colors cursor-pointer"
          >
            {mostrarForm ? <X className="w-4 h-4" /> : <PlusCircle className="w-4 h-4" />}
            {mostrarForm ? 'Cerrar formulario' : 'Publicar lote de cosecha'}
          </button>
        )}
      </div>

      {/* Compact KPI Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
        <div className="bg-white rounded-2xl border border-tierra-200 p-4 shadow-card flex items-center justify-between">
          <div>
            <p className="text-xs font-semibold text-slate-500 uppercase tracking-wide">Lotes con stock</p>
            <p className="text-2xl font-extrabold text-slate-900 tabular-nums mt-0.5">{resumen.activos}</p>
          </div>
          <div className="p-2.5 rounded-xl bg-agro-50 text-agro-700">
            <Package className="w-5 h-5" />
          </div>
        </div>
        <div className="bg-white rounded-2xl border border-tierra-200 p-4 shadow-card flex items-center justify-between">
          <div>
            <p className="text-xs font-semibold text-slate-500 uppercase tracking-wide">Volumen total ofertado</p>
            <p className="text-2xl font-extrabold text-agro-800 tabular-nums mt-0.5">
              {resumen.totalUnidades.toLocaleString('es-DO')} <span className="text-sm font-semibold text-slate-500">uds</span>
            </p>
          </div>
          <div className="p-2.5 rounded-xl bg-amber-50 text-amber-700">
            <ArrowUpRight className="w-5 h-5" />
          </div>
        </div>
        <div className="bg-white rounded-2xl border border-tierra-200 p-4 shadow-card flex items-center justify-between">
          <div>
            <p className="text-xs font-semibold text-slate-500 uppercase tracking-wide">Prioridad salida (≤ 3d)</p>
            <p className="text-2xl font-extrabold text-rose-600 tabular-nums mt-0.5">{resumen.urgentes}</p>
          </div>
          <div className="p-2.5 rounded-xl bg-rose-50 text-rose-600">
            <AlertTriangle className="w-5 h-5" />
          </div>
        </div>
      </div>

      {/* Publish / Edit Form */}
      {mostrarForm && userData?.rol === 'agricultor' && (
        <form
          onSubmit={handlePublicar}
          className="animate-fade-up bg-white p-6 rounded-2xl shadow-card border border-agro-200 grid grid-cols-1 md:grid-cols-3 gap-4"
        >
          <div className="md:col-span-3 flex items-center justify-between border-b border-tierra-100 pb-3">
            <div>
              <h2 className="font-extrabold text-lg text-agro-950">
                {editandoId ? 'Editar lote de cosecha' : 'Nuevo lote disponible'}
              </h2>
              <p className="text-xs text-slate-500">Publicando como {userData.nombre}</p>
            </div>
            <button
              type="button"
              onClick={() => setMostrarForm(false)}
              className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Producto</label>
            <input
              required
              placeholder="Ej. Tomates Barceló"
              value={nuevoProd.nombre}
              onChange={(e) => setNuevoProd({ ...nuevoProd, nombre: e.target.value })}
              className="w-full border border-slate-300 rounded-xl px-3.5 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-agro-600/30 focus:border-agro-600"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Categoría</label>
            <select
              value={nuevoProd.categoria}
              onChange={(e) => setNuevoProd({ ...nuevoProd, categoria: e.target.value })}
              className="w-full border border-slate-300 rounded-xl px-3.5 py-2 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-agro-600/30 focus:border-agro-600"
            >
              <option>Hortalizas</option>
              <option>Frutas</option>
              <option>Víveres y Tubérculos</option>
              <option>Granos y Cereales</option>
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Precio por unidad (RD$)</label>
            <input
              required
              type="number"
              min="1"
              step="0.5"
              placeholder="Ej. 42"
              value={nuevoProd.precio}
              onChange={(e) => setNuevoProd({ ...nuevoProd, precio: e.target.value })}
              className="w-full border border-slate-300 rounded-xl px-3.5 py-2 text-sm tabular-nums focus:outline-none focus:ring-2 focus:ring-agro-600/30 focus:border-agro-600"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Cantidad y unidad</label>
            <div className="flex gap-2">
              <input
                required
                type="number"
                min="1"
                placeholder="Ej. 150"
                value={nuevoProd.cantidad}
                onChange={(e) => setNuevoProd({ ...nuevoProd, cantidad: e.target.value })}
                className="w-2/3 border border-slate-300 rounded-xl px-3.5 py-2 text-sm tabular-nums focus:outline-none focus:ring-2 focus:ring-agro-600/30 focus:border-agro-600"
              />
              <select
                value={nuevoProd.unidad}
                onChange={(e) => setNuevoProd({ ...nuevoProd, unidad: e.target.value })}
                className="w-1/3 border border-slate-300 rounded-xl px-2.5 py-2 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-agro-600/30 focus:border-agro-600"
              >
                <option value="kg">kg</option>
                <option value="quintal">quintal</option>
                <option value="unidad">unidad</option>
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Ubicación</label>
            <select
              value={nuevoProd.ubicacion}
              onChange={(e) => setNuevoProd({ ...nuevoProd, ubicacion: e.target.value })}
              className="w-full border border-slate-300 rounded-xl px-3.5 py-2 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-agro-600/30 focus:border-agro-600"
            >
              {ZONAS.map((z) => (
                <option key={z} value={z}>{z}</option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Fecha límite de comercialización</label>
            <input
              required
              type="date"
              value={nuevoProd.fechaLimite}
              onChange={(e) => setNuevoProd({ ...nuevoProd, fechaLimite: e.target.value })}
              className="w-full border border-slate-300 rounded-xl px-3.5 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-agro-600/30 focus:border-agro-600"
            />
          </div>

          <div className="md:col-span-2">
            <label className="block text-xs font-semibold text-slate-700 mb-1">Descripción del lote</label>
            <input
              placeholder="Ej. Tomate fresco de invernadero, calibre grande, listo para entrega."
              value={nuevoProd.descripcion}
              onChange={(e) => setNuevoProd({ ...nuevoProd, descripcion: e.target.value })}
              className="w-full border border-slate-300 rounded-xl px-3.5 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-agro-600/30 focus:border-agro-600"
            />
          </div>

          {!editandoId && (
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Foto del lote (opcional)</label>
              <input
                type="file"
                accept="image/*"
                onChange={(e) => setImagen(e.target.files[0])}
                className="w-full text-xs text-slate-600 file:mr-2.5 file:py-1.5 file:px-3 file:rounded-lg file:border-0 file:text-xs file:font-semibold file:bg-agro-50 file:text-agro-800 hover:file:bg-agro-100"
              />
            </div>
          )}

          <div className="md:col-span-3 flex justify-end gap-2.5 pt-2">
            <button
              type="button"
              onClick={() => setMostrarForm(false)}
              className="px-4 py-2 rounded-xl border border-slate-300 text-sm font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
            >
              Cancelar
            </button>
            <button
              type="submit"
              className="px-5 py-2 rounded-xl bg-agro-700 hover:bg-agro-800 text-white text-sm font-bold shadow-xs transition-colors cursor-pointer"
            >
              {editandoId ? 'Guardar cambios' : 'Publicar cosecha'}
            </button>
          </div>
        </form>
      )}

      {/* Search & Filters */}
      <div className="bg-white rounded-2xl border border-tierra-200 p-4 shadow-card space-y-3">
        <div className="flex flex-wrap gap-3">
          <div className="relative flex-1 min-w-[220px]">
            <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              placeholder="Buscar producto o finca productora..."
              value={filtroTexto}
              onChange={(e) => setFiltroTexto(e.target.value)}
              className="w-full pl-10 pr-3.5 py-2 text-sm border border-slate-200 rounded-xl bg-tierra-50/70 focus:bg-white focus:outline-none focus:ring-2 focus:ring-agro-600/25 focus:border-agro-600"
            />
          </div>
          <select
            value={filtroZona}
            onChange={(e) => setFiltroZona(e.target.value)}
            aria-label="Filtrar por provincia"
            className="border border-slate-200 rounded-xl px-3.5 py-2 text-sm bg-tierra-50/70 focus:bg-white focus:outline-none focus:ring-2 focus:ring-agro-600/25 focus:border-agro-600"
          >
            <option value="">Todas las zonas</option>
            {ZONAS.map((z) => (
              <option key={z} value={z}>{z}</option>
            ))}
          </select>
        </div>

        <div className="flex items-center gap-2 overflow-x-auto pb-0.5">
          {CATEGORIAS.map((cat) => {
            const active = filtroCategoria === cat;
            return (
              <button
                key={cat}
                type="button"
                onClick={() => setFiltroCategoria(cat)}
                className={`px-3 py-1.5 rounded-full text-xs font-semibold whitespace-nowrap transition-colors cursor-pointer ${
                  active
                    ? 'bg-agro-900 text-white'
                    : 'bg-tierra-100 text-slate-700 hover:bg-tierra-200'
                }`}
              >
                {cat}
              </button>
            );
          })}
        </div>
      </div>

      {/* Product Grid */}
      {filtrados.length === 0 ? (
        <div className="bg-white rounded-2xl border border-dashed border-slate-300 p-12 text-center">
          <p className="text-slate-600 font-semibold">No se encontraron lotes con esos filtros.</p>
          <button
            type="button"
            onClick={() => {
              setFiltroTexto('');
              setFiltroZona('');
              setFiltroCategoria('Todas');
            }}
            className="mt-3 text-xs font-bold text-agro-700 hover:underline cursor-pointer"
          >
            Limpiar filtros
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {filtrados.map((prod) => {
            const dias = calcularDiasRestantes(prod.fechaLimite);
            const agotado = Number(prod.cantidad) <= 0;
            const esMio = userData?.rol === 'agricultor' && prod.agricultorId === userData.uid;

            return (
              <article
                key={prod.id}
                className="group bg-white rounded-2xl shadow-card hover:shadow-card-hover border border-tierra-200 overflow-hidden flex flex-col transition-all duration-200"
              >
                <div className="relative h-48 bg-tierra-100 overflow-hidden">
                  <img
                    src={prod.imagenUrl}
                    alt={prod.nombre}
                    loading="lazy"
                    className="h-full w-full object-cover group-hover:scale-105 transition-transform duration-300"
                  />
                  <div className="absolute top-3 left-3 flex flex-wrap gap-1.5">
                    <Badge variant="gray" className="bg-white/95 backdrop-blur-xs border-white/60 text-slate-800 shadow-xs">
                      {prod.categoria}
                    </Badge>
                  </div>
                  <div className="absolute top-3 right-3">
                    {agotado ? (
                      <Badge variant="gray">Agotado</Badge>
                    ) : dias <= 3 ? (
                      <Badge variant="red" className="shadow-xs">
                        Urgente · {Math.max(0, dias)}d
                      </Badge>
                    ) : (
                      <Badge variant="green" className="bg-white/95 shadow-xs">
                        Disponible
                      </Badge>
                    )}
                  </div>
                </div>

                <div className="p-5 flex-1 flex flex-col justify-between gap-4">
                  <div>
                    <div className="flex items-start justify-between gap-2">
                      <h3 className="font-extrabold text-lg text-slate-900 leading-snug">{prod.nombre}</h3>
                      <div className="text-right shrink-0">
                        <p className="text-lg font-extrabold text-agro-700 tabular-nums leading-none">
                          {formatDOP(prod.precio)}
                        </p>
                        <span className="text-[11px] text-slate-500">por {prod.unidad}</span>
                      </div>
                    </div>

                    <p className="text-xs text-slate-500 mt-1">
                      Productor: <strong className="text-slate-700">{prod.agricultorNombre}</strong>
                    </p>

                    <p className="text-sm text-slate-600 mt-2.5 line-clamp-2 leading-relaxed">
                      {prod.descripcion}
                    </p>
                  </div>

                  <div className="space-y-3 pt-3 border-t border-tierra-100">
                    <div className="flex items-center justify-between text-xs">
                      <span className="text-slate-500">Inventario disponible</span>
                      <span className={`font-bold tabular-nums ${agotado ? 'text-rose-600' : 'text-slate-900'}`}>
                        {prod.cantidad} {prod.unidad}
                      </span>
                    </div>

                    <div className="flex items-center justify-between text-xs text-slate-500">
                      <span className="inline-flex items-center gap-1">
                        <MapPin className="w-3.5 h-3.5 text-agro-600" /> {prod.ubicacion}
                      </span>
                      <span className="inline-flex items-center gap-1 tabular-nums">
                        <Calendar className="w-3.5 h-3.5 text-amber-600" /> {prod.fechaLimite}
                      </span>
                    </div>

                    {userData?.rol === 'comprador' && !agotado && (
                      <button
                        type="button"
                        onClick={() =>
                          navigate('/solicitudes', {
                            state: {
                              prellenar: {
                                productoRequerido: prod.nombre,
                                cantidadRequerida: Math.min(100, Number(prod.cantidad)),
                                presupuestoMax: Math.round(Number(prod.precio) * 1.05),
                                ubicacion: prod.ubicacion,
                              },
                            },
                          })
                        }
                        className="w-full inline-flex items-center justify-center gap-1.5 bg-agro-50 hover:bg-agro-700 text-agro-900 hover:text-white border border-agro-200 hover:border-agro-700 font-bold text-xs py-2.5 rounded-xl transition-colors cursor-pointer"
                      >
                        Solicitar este producto
                        <ArrowUpRight className="w-3.5 h-3.5" />
                      </button>
                    )}

                    {esMio && (
                      <div className="grid grid-cols-2 gap-2 pt-0.5">
                        <button
                          type="button"
                          onClick={() => abrirEdicion(prod)}
                          className="inline-flex items-center justify-center gap-1.5 py-2 rounded-xl border border-slate-200 hover:border-agro-600 text-xs font-semibold text-slate-700 hover:text-agro-800 transition-colors cursor-pointer"
                        >
                          <Pencil className="w-3.5 h-3.5" /> Editar
                        </button>
                        <button
                          type="button"
                          onClick={() => handleEliminar(prod.id, prod.nombre)}
                          className="inline-flex items-center justify-center gap-1.5 py-2 rounded-xl border border-slate-200 hover:border-rose-500 text-xs font-semibold text-slate-600 hover:text-rose-600 transition-colors cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" /> Eliminar
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
