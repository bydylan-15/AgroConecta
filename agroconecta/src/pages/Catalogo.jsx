import { useEffect, useId, useMemo, useRef, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import {
  crearProducto,
  actualizarProducto,
  eliminarProducto,
  obtenerProductos,
  activarRescateProducto,
  desactivarRescateProducto,
  FALLBACK_IMAGEN_SVG,
} from '../services/productosService';
import { obtenerResenas, calcularResumenProductores } from '../services/resenasService';
import { formatDOP, calcularDiasRestantes } from '../utils/formatters';
import { CATEGORIAS_PRODUCTO, PROVINCIAS_RD, UNIDADES_PRODUCTO, normalizarTexto } from '../utils/constants';
import Badge from '../components/ui/Badge';
import MapaCosechasRD from '../components/ui/MapaCosechasRD';
import ProductorModal from '../components/ui/ProductorModal';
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
  AlertCircle,
  RefreshCw,
  Star,
  Flame,
  Map as MapIcon,
  Percent,
} from 'lucide-react';

const CATEGORIAS = ['Todas', ...CATEGORIAS_PRODUCTO];

const FORM_INICIAL = (ubicacion = 'Constanza') => ({
  nombre: '',
  categoria: 'Hortalizas',
  descripcion: '',
  precio: '',
  unidad: 'kg',
  cantidad: '',
  ubicacion: PROVINCIAS_RD.includes(ubicacion) ? ubicacion : 'Constanza',
  fechaLimite: new Date(Date.now() + 3 * 86400000).toISOString().split('T')[0],
});

function esClickFuera(e, dialog) {
  const r = dialog.getBoundingClientRect();
  return e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom;
}

export default function Catalogo() {
  const { userData } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [productos, setProductos] = useState([]);
  const [resenas, setResenas] = useState([]);
  const [cargando, setCargando] = useState(true);
  const [errorCarga, setErrorCarga] = useState('');
  const [guardando, setGuardando] = useState(false);
  const [filtroTexto, setFiltroTexto] = useState(() => location.state?.filtroProductor || '');
  const [filtroZona, setFiltroZona] = useState('');
  const [filtroCategoria, setFiltroCategoria] = useState('Todas');
  const [soloRescate, setSoloRescate] = useState(false);
  const [mostrarMapa, setMostrarMapa] = useState(false);
  const [mostrarForm, setMostrarForm] = useState(false);
  const [editandoId, setEditandoId] = useState(null);
  const [imagen, setImagen] = useState(null);
  const [nuevoProd, setNuevoProd] = useState(() => FORM_INICIAL(userData?.ubicacion || 'Constanza'));
  const [toast, setToast] = useState(null);
  const [loteAEliminar, setLoteAEliminar] = useState(null);
  const [eliminando, setEliminando] = useState(false);
  const [productorModal, setProductorModal] = useState(null);

  const confirmDialogRef = useRef(null);
  const pressedOutsideRef = useRef(false);
  const confirmTituloId = useId();

  const cargar = async () => {
    setCargando(true);
    setErrorCarga('');
    try {
      const [lista, listaRes] = await Promise.all([obtenerProductos(), obtenerResenas()]);
      setProductos(lista);
      setResenas(listaRes);
    } catch (err) {
      setErrorCarga(err?.message || 'No se pudo cargar el catálogo de cosechas.');
    } finally {
      setCargando(false);
    }
  };

  useEffect(() => {
    let activo = true;
    Promise.all([obtenerProductos(), obtenerResenas()])
      .then(([lista, listaRes]) => {
        if (!activo) return;
        setProductos(lista);
        setResenas(listaRes);
      })
      .catch((err) => {
        if (activo) setErrorCarga(err?.message || 'No se pudo cargar el catálogo de cosechas.');
      })
      .finally(() => {
        if (activo) setCargando(false);
      });
    return () => {
      activo = false;
    };
  }, []);

  const reputacionPorProductor = useMemo(
    () => calcularResumenProductores(resenas, productos).porId,
    [resenas, productos]
  );

  useEffect(() => {
    const dialog = confirmDialogRef.current;
    if (!dialog) return;
    if (loteAEliminar && !dialog.open) dialog.showModal();
    if (!loteAEliminar && dialog.open) dialog.close();
  }, [loteAEliminar]);

  const mostrarAviso = (texto, tipo = 'ok') => {
    setToast({ texto, tipo });
    setTimeout(() => setToast(null), 4000);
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
    if (guardando) return;
    setGuardando(true);
    try {
      if (editandoId) {
        await actualizarProducto(editandoId, nuevoProd, imagen);
        mostrarAviso('Lote actualizado correctamente.');
      } else {
        await crearProducto(
          {
            ...nuevoProd,
            agricultorId: userData.uid,
            agricultorNombre: userData.nombre,
            agricultorTelefono: userData.telefono || '',
          },
          imagen
        );
        mostrarAviso('¡Nuevo lote publicado en el catálogo!');
      }
      setMostrarForm(false);
      setEditandoId(null);
      setNuevoProd(FORM_INICIAL(userData?.ubicacion || 'Constanza'));
      setImagen(null);
      await cargar();
    } catch (err) {
      mostrarAviso(err?.message || 'No se pudo guardar el lote.', 'err');
    } finally {
      setGuardando(false);
    }
  };

  const handleToggleRescate = async (prod) => {
    try {
      if (prod.rescateActivo) {
        await desactivarRescateProducto(prod);
        mostrarAviso(`Descuento de rescate desactivado en "${prod.nombre}".`);
      } else {
        await activarRescateProducto(prod, 15);
        mostrarAviso(`¡Rescate de cosecha (-15%) activado para "${prod.nombre}"!`);
      }
      await cargar();
    } catch (err) {
      mostrarAviso(err?.message || 'No se pudo actualizar el rescate de cosecha.', 'err');
    }
  };

  const confirmarEliminacion = async () => {
    if (!loteAEliminar || eliminando) return;
    setEliminando(true);
    try {
      await eliminarProducto(loteAEliminar.id);
      mostrarAviso(`Lote "${loteAEliminar.nombre}" eliminado del catálogo.`);
      setLoteAEliminar(null);
      await cargar();
    } catch (err) {
      mostrarAviso(err?.message || 'No se pudo eliminar el lote.', 'err');
      setLoteAEliminar(null);
    } finally {
      setEliminando(false);
    }
  };

  const lotesRescate = useMemo(
    () =>
      productos.filter(
        (p) => p.rescateActivo && Number(p.cantidad) > 0 && calcularDiasRestantes(p.fechaLimite) >= 0
      ),
    [productos]
  );

  const filtrados = useMemo(() => {
    const queryNorm = normalizarTexto(filtroTexto);
    return productos.filter((p) => {
      const matchNombre =
        !queryNorm ||
        normalizarTexto(p.nombre).includes(queryNorm) ||
        normalizarTexto(p.agricultorNombre || '').includes(queryNorm);
      const matchZona = filtroZona ? normalizarTexto(p.ubicacion) === normalizarTexto(filtroZona) : true;
      const matchCat = filtroCategoria === 'Todas' ? true : p.categoria === filtroCategoria;
      const matchRescate = soloRescate ? Boolean(p.rescateActivo) : true;
      return matchNombre && matchZona && matchCat && matchRescate;
    });
  }, [productos, filtroTexto, filtroZona, filtroCategoria, soloRescate]);

  const resumen = useMemo(() => {
    const activos = productos.filter((p) => Number(p.cantidad) > 0);
    const urgentes = activos.filter((p) => {
      const dias = calcularDiasRestantes(p.fechaLimite);
      return dias >= 0 && dias <= 3;
    });
    const totalUnidades = activos.reduce((sum, p) => sum + Number(p.cantidad || 0), 0);
    return { activos: activos.length, urgentes: urgentes.length, totalUnidades };
  }, [productos]);

  const soportaClosedBy = typeof HTMLDialogElement !== 'undefined' && 'closedBy' in HTMLDialogElement.prototype;

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-7 space-y-6">
      {/* Toast */}
      {toast && (
        <div
          role={toast.tipo === 'err' ? 'alert' : 'status'}
          className={`animate-fade-up flex items-center justify-between gap-3 px-4 py-3 rounded-xl shadow-lg text-sm font-medium ${
            toast.tipo === 'err' ? 'bg-rose-700 text-white' : 'bg-agro-900 text-white'
          }`}
        >
          <span className="flex items-center gap-2">
            {toast.tipo === 'err' ? (
              <AlertCircle className="w-4 h-4 text-rose-200 shrink-0" />
            ) : (
              <CheckCircle2 className="w-4 h-4 text-agro-300 shrink-0" />
            )}
            {toast.texto}
          </span>
          <button type="button" onClick={() => setToast(null)} className="text-white/75 hover:text-white cursor-pointer">
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Header */}
      <div className="bg-white/90 backdrop-blur-md border border-tierra-200/80 rounded-2xl p-5 sm:p-6 shadow-card flex flex-wrap justify-between items-end gap-4">
        <div>
          <p className="text-xs font-bold uppercase tracking-wider text-agro-700 mb-1">Marketplace Agrícola RD</p>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">
            Catálogo de Cosechas Disponibles
          </h1>
          <p className="text-sm text-slate-600 mt-1">
            Oferta directa de productores dominicanos con precios transparentes en RD$ y fecha límite declarada.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setMostrarMapa((v) => !v)}
            className={`inline-flex items-center gap-2 px-3.5 py-2.5 rounded-xl font-bold text-xs sm:text-sm border transition-colors cursor-pointer ${
              mostrarMapa
                ? 'bg-agro-900 text-white border-agro-900'
                : 'bg-white text-agro-900 border-tierra-200 hover:bg-agro-50'
            }`}
          >
            <MapIcon className="w-4 h-4" />
            {mostrarMapa ? 'Ocultar mapa RD' : 'Mapa de cosechas RD'}
          </button>

          {userData?.rol === 'agricultor' && (
            <button
              type="button"
              onClick={mostrarForm ? () => setMostrarForm(false) : abrirNuevo}
              className="inline-flex items-center gap-2 bg-agro-700 hover:bg-agro-800 text-white px-4 py-2.5 rounded-xl font-bold text-xs sm:text-sm shadow-sm transition-colors cursor-pointer"
            >
              {mostrarForm ? <X className="w-4 h-4" /> : <PlusCircle className="w-4 h-4" />}
              {mostrarForm ? 'Cerrar formulario' : 'Publicar lote de cosecha'}
            </button>
          )}
        </div>
      </div>

      {/* Harvest Rescue Flash Banner */}
      {lotesRescate.length > 0 && (
        <div className="rounded-2xl bg-gradient-to-r from-rose-600 via-rose-600 to-amber-600 text-white p-4 sm:p-5 shadow-card flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-start gap-3">
            <div className="p-2.5 rounded-xl bg-white/15 shrink-0">
              <Flame className="w-5 h-5 text-amber-200" />
            </div>
            <div>
              <p className="text-[11px] font-bold uppercase tracking-wider text-amber-200">
                Cero desperdicio postcosecha · Oferta Flash
              </p>
              <h2 className="text-base sm:text-lg font-extrabold leading-tight">
                Rescate de Cosecha Hoy: {lotesRescate.length} lote(s) con hasta -15% de descuento
              </h2>
              <p className="text-xs text-white/90 mt-0.5">
                Cosechas frescas próximas a vencer a precio preferencial directo de finca.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setSoloRescate((v) => !v)}
            className="px-4 py-2 rounded-xl bg-white text-rose-700 hover:bg-amber-50 text-xs font-extrabold shadow-xs transition-colors cursor-pointer shrink-0"
          >
            {soloRescate ? 'Ver todo el catálogo' : 'Ver solo Rescate (-15%)'}
          </button>
        </div>
      )}

      {/* Interactive DR Harvest Map */}
      {mostrarMapa && (
        <MapaCosechasRD
          productos={productos}
          zonaActiva={filtroZona}
          onSeleccionarZona={(z) => setFiltroZona(z)}
        />
      )}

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
              {CATEGORIAS_PRODUCTO.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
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
                {UNIDADES_PRODUCTO.map((u) => (
                  <option key={u} value={u}>
                    {u}
                  </option>
                ))}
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
              {PROVINCIAS_RD.map((z) => (
                <option key={z} value={z}>
                  {z}
                </option>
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

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              {editandoId ? 'Reemplazar foto (opcional)' : 'Foto del lote (opcional)'}
            </label>
            <input
              type="file"
              accept="image/*"
              onChange={(e) => setImagen(e.target.files?.[0] || null)}
              className="w-full text-xs text-slate-600 file:mr-2.5 file:py-1.5 file:px-3 file:rounded-lg file:border-0 file:text-xs file:font-semibold file:bg-agro-50 file:text-agro-800 hover:file:bg-agro-100"
            />
          </div>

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
              disabled={guardando}
              className="px-5 py-2 rounded-xl bg-agro-700 hover:bg-agro-800 disabled:opacity-60 text-white text-sm font-bold shadow-xs transition-colors cursor-pointer"
            >
              {guardando ? 'Guardando…' : editandoId ? 'Guardar cambios' : 'Publicar cosecha'}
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
            {PROVINCIAS_RD.map((z) => (
              <option key={z} value={z}>
                {z}
              </option>
            ))}
          </select>
        </div>

        <div className="flex items-center gap-2 overflow-x-auto pb-0.5">
          {CATEGORIAS.map((cat) => {
            const active = filtroCategoria === cat && !soloRescate;
            return (
              <button
                key={cat}
                type="button"
                onClick={() => {
                  setSoloRescate(false);
                  setFiltroCategoria(cat);
                }}
                className={`px-3 py-1.5 rounded-full text-xs font-semibold whitespace-nowrap transition-colors cursor-pointer ${
                  active ? 'bg-agro-900 text-white' : 'bg-tierra-100 text-slate-700 hover:bg-tierra-200'
                }`}
              >
                {cat}
              </button>
            );
          })}
          <button
            type="button"
            onClick={() => setSoloRescate((v) => !v)}
            className={`inline-flex items-center gap-1 px-3 py-1.5 rounded-full text-xs font-bold whitespace-nowrap transition-colors cursor-pointer ${
              soloRescate ? 'bg-rose-600 text-white' : 'bg-rose-50 text-rose-700 hover:bg-rose-100 border border-rose-200'
            }`}
          >
            <Flame className="w-3.5 h-3.5" />
            Rescate (-15%)
          </button>
        </div>
      </div>

      {/* Error / Loading / Product Grid */}
      {errorCarga ? (
        <div role="alert" className="bg-rose-50 border border-rose-200 rounded-2xl p-6 text-center space-y-3">
          <p className="text-sm font-bold text-rose-800">{errorCarga}</p>
          <button
            type="button"
            onClick={cargar}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-rose-700 hover:bg-rose-800 text-white text-xs font-bold cursor-pointer"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            Reintentar
          </button>
        </div>
      ) : cargando ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {[1, 2, 3].map((n) => (
            <div key={n} className="bg-white rounded-2xl border border-tierra-200 overflow-hidden animate-pulse">
              <div className="h-48 bg-tierra-100" />
              <div className="p-5 space-y-3">
                <div className="h-5 bg-tierra-100 rounded-lg w-2/3" />
                <div className="h-3.5 bg-tierra-100 rounded-lg w-1/2" />
                <div className="h-10 bg-tierra-100 rounded-xl w-full" />
              </div>
            </div>
          ))}
        </div>
      ) : filtrados.length === 0 ? (
        <div className="bg-white rounded-2xl border border-dashed border-slate-300 p-12 text-center">
          <p className="text-slate-600 font-semibold">No se encontraron lotes con esos filtros.</p>
          <button
            type="button"
            onClick={() => {
              setFiltroTexto('');
              setFiltroZona('');
              setFiltroCategoria('Todas');
              setSoloRescate(false);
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
            const vencido = dias < 0;
            const esUrgente = !vencido && dias <= 3;
            const esMio = userData?.rol === 'agricultor' && prod.agricultorId === userData.uid;

            return (
              <article
                key={prod.id}
                className={`group bg-white rounded-2xl shadow-card hover:shadow-card-hover border overflow-hidden flex flex-col transition-all duration-200 ${
                  prod.rescateActivo ? 'border-rose-300 ring-1 ring-rose-200' : 'border-tierra-200'
                }`}
              >
                <div className="relative h-48 bg-tierra-100 overflow-hidden">
                  <img
                    src={prod.imagenUrl || FALLBACK_IMAGEN_SVG}
                    alt={prod.nombre}
                    loading="lazy"
                    onError={(e) => {
                      e.currentTarget.onerror = null;
                      e.currentTarget.src = FALLBACK_IMAGEN_SVG;
                    }}
                    className="h-full w-full object-cover group-hover:scale-105 transition-transform duration-300"
                  />
                  <div className="absolute top-3 left-3 flex flex-wrap gap-1.5">
                    <Badge variant="gray" className="bg-white/95 backdrop-blur-xs border-white/60 text-slate-800 shadow-xs">
                      {prod.categoria}
                    </Badge>
                    {prod.rescateActivo && !agotado && (
                      <Badge variant="red" className="bg-rose-600 text-white border-rose-600 shadow-xs">
                        <Flame className="w-3 h-3" /> -{prod.descuentoPorcentaje || 15}% Rescate
                      </Badge>
                    )}
                  </div>
                  <div className="absolute top-3 right-3">
                    {agotado ? (
                      <Badge variant="gray">Agotado</Badge>
                    ) : vencido ? (
                      <Badge variant="red" className="shadow-xs">
                        Vencido
                      </Badge>
                    ) : esUrgente ? (
                      <Badge variant="red" className="shadow-xs">
                        {dias === 0 ? 'Vence hoy' : `Urgente · ${dias}d`}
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
                        {prod.rescateActivo && prod.precioOriginal && (
                          <span className="block text-[11px] text-slate-400 line-through tabular-nums">
                            {formatDOP(prod.precioOriginal)}
                          </span>
                        )}
                        <p
                          className={`text-lg font-extrabold tabular-nums leading-none ${
                            prod.rescateActivo ? 'text-rose-600' : 'text-agro-700'
                          }`}
                        >
                          {formatDOP(prod.precio)}
                        </p>
                        <span className="text-[11px] text-slate-500">por {prod.unidad}</span>
                      </div>
                    </div>

                    <div className="flex items-center justify-between gap-2 mt-1">
                      <button
                        type="button"
                        onClick={() =>
                          setProductorModal({
                            id: prod.agricultorId,
                            nombre: prod.agricultorNombre,
                          })
                        }
                        className="text-xs text-slate-500 truncate hover:text-agro-800 cursor-pointer text-left"
                      >
                        Productor:{' '}
                        <strong className="text-slate-800 underline decoration-agro-300 underline-offset-2 hover:text-agro-700">
                          {prod.agricultorNombre}
                        </strong>
                      </button>
                      {reputacionPorProductor[prod.agricultorId]?.totalResenas > 0 && (
                        <span className="inline-flex items-center gap-0.5 text-[11px] font-bold text-amber-700 bg-amber-50 border border-amber-200 px-1.5 py-0.5 rounded-md shrink-0 tabular-nums">
                          <Star className="w-3 h-3 fill-amber-400 text-amber-500" />
                          {reputacionPorProductor[prod.agricultorId].promedioGeneral.toFixed(1)}
                          <span className="text-amber-700/70 font-medium">
                            ({reputacionPorProductor[prod.agricultorId].totalResenas})
                          </span>
                        </span>
                      )}
                    </div>

                    <p className="text-sm text-slate-600 mt-2.5 line-clamp-2 leading-relaxed">{prod.descripcion}</p>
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

                    {userData?.rol === 'comprador' && !agotado && !vencido && (
                      <button
                        type="button"
                        onClick={() =>
                          navigate('/solicitudes', {
                            state: {
                              prellenar: {
                                productoRequerido: prod.nombre,
                                cantidadRequerida: Math.min(100, Number(prod.cantidad)),
                                unidad: prod.unidad || 'kg',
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
                      <div className="space-y-2 pt-0.5">
                        {esUrgente && !agotado && (
                          <button
                            type="button"
                            onClick={() => handleToggleRescate(prod)}
                            className={`w-full inline-flex items-center justify-center gap-1.5 py-2 rounded-xl text-xs font-bold border transition-colors cursor-pointer ${
                              prod.rescateActivo
                                ? 'bg-amber-50 border-amber-300 text-amber-900 hover:bg-amber-100'
                                : 'bg-rose-50 border-rose-200 text-rose-700 hover:bg-rose-600 hover:text-white'
                            }`}
                          >
                            <Percent className="w-3.5 h-3.5" />
                            {prod.rescateActivo ? 'Quitar descuento Rescate' : 'Activar Rescate (-15%)'}
                          </button>
                        )}
                        <div className="grid grid-cols-2 gap-2">
                          <button
                            type="button"
                            onClick={() => abrirEdicion(prod)}
                            className="inline-flex items-center justify-center gap-1.5 py-2 rounded-xl border border-slate-200 hover:border-agro-600 text-xs font-semibold text-slate-700 hover:text-agro-800 transition-colors cursor-pointer"
                          >
                            <Pencil className="w-3.5 h-3.5" /> Editar
                          </button>
                          <button
                            type="button"
                            onClick={() => setLoteAEliminar(prod)}
                            className="inline-flex items-center justify-center gap-1.5 py-2 rounded-xl border border-slate-200 hover:border-rose-500 text-xs font-semibold text-slate-600 hover:text-rose-600 transition-colors cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" /> Eliminar
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {/* Public Producer Profile Modal */}
      {productorModal && (
        <ProductorModal
          abierto
          onCerrar={() => setProductorModal(null)}
          productorId={productorModal.id}
          productorNombre={productorModal.nombre}
          productos={productos}
          resenas={resenas}
          reputacion={reputacionPorProductor[productorModal.id] || null}
        />
      )}

      {/* Native Confirmation Dialog before deleting a lot */}
      <dialog
        ref={confirmDialogRef}
        aria-labelledby={confirmTituloId}
        {...{ closedby: 'any' }}
        onClose={() => {
          if (!eliminando) setLoteAEliminar(null);
        }}
        onPointerDown={(e) => {
          if (!soportaClosedBy && !eliminando && confirmDialogRef.current) {
            pressedOutsideRef.current = esClickFuera(e, confirmDialogRef.current);
          }
        }}
        onPointerUp={(e) => {
          if (
            !soportaClosedBy &&
            !eliminando &&
            confirmDialogRef.current &&
            pressedOutsideRef.current &&
            esClickFuera(e, confirmDialogRef.current)
          ) {
            setLoteAEliminar(null);
          }
          pressedOutsideRef.current = false;
        }}
        className="w-full max-w-sm rounded-2xl bg-white text-slate-900 border border-rose-200 shadow-2xl p-6 m-auto"
      >
        <h1 id={confirmTituloId} className="text-lg font-extrabold text-slate-900">
          Eliminar lote de cosecha
        </h1>
        <p className="text-sm text-slate-600 mt-2 leading-relaxed">
          ¿Seguro que deseas eliminar <strong>{loteAEliminar?.nombre}</strong>? Esta acción retirará el lote del catálogo.
        </p>
        <div className="flex justify-end gap-2 mt-5">
          <button
            type="button"
            autoFocus
            disabled={eliminando}
            onClick={() => setLoteAEliminar(null)}
            className="px-4 py-2 rounded-xl border border-slate-300 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer disabled:opacity-60"
          >
            Cancelar
          </button>
          <button
            type="button"
            disabled={eliminando}
            onClick={confirmarEliminacion}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold cursor-pointer disabled:opacity-60"
          >
            <Trash2 className="w-3.5 h-3.5" />
            {eliminando ? 'Eliminando…' : 'Sí, eliminar'}
          </button>
        </div>
      </dialog>
    </div>
  );
}
