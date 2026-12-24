import { useEffect, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import {
  crearSolicitud,
  obtenerSolicitudes,
  enviarOferta,
  obtenerOfertasPorSolicitud,
  aceptarOfertaYCrearPedido,
} from '../services/comercioService';
import { obtenerProductos } from '../services/productosService';
import { ordenarOfertasCompatibles } from '../utils/matching';
import { formatDOP } from '../utils/formatters';
import Badge from '../components/ui/Badge';
import {
  Sparkles,
  CheckCircle2,
  Send,
  MapPin,
  Scale,
  DollarSign,
  Clock,
  Award,
  X,
  ArrowRight,
  AlertCircle,
} from 'lucide-react';

const CRITERIOS = [
  { key: 'precio', label: 'Precio', max: 35, color: 'bg-emerald-600', icon: DollarSign },
  { key: 'cantidad', label: 'Volumen', max: 30, color: 'bg-sky-600', icon: Scale },
  { key: 'ubicacion', label: 'Ubicación', max: 20, color: 'bg-amber-500', icon: MapPin },
  { key: 'fecha', label: 'Prioridad fecha', max: 15, color: 'bg-rose-500', icon: Clock },
];

export default function Solicitudes() {
  const { userData } = useAuth();
  const location = useLocation();
  const [solicitudes, setSolicitudes] = useState([]);
  const [misProductos, setMisProductos] = useState([]);
  const [ofertasMap, setOfertasMap] = useState({});
  const [nuevaSol, setNuevaSol] = useState({
    productoRequerido: '',
    cantidadRequerida: '',
    presupuestoMax: '',
    ubicacion: userData?.ubicacion || 'Santo Domingo',
  });
  const [solSeleccionada, setSolSeleccionada] = useState(null);
  const [productoElegidoId, setProductoElegidoId] = useState('');
  const [precioOferta, setPrecioOferta] = useState('');
  const [cantidadOferta, setCantidadOferta] = useState('');
  const [toast, setToast] = useState(null);

  useEffect(() => {
    if (location.state?.prellenar) {
      setNuevaSol(location.state.prellenar);
    }
  }, [location.state]);

  const cargarTodo = async () => {
    const sols = await obtenerSolicitudes();
    setSolicitudes(sols);
    const mapa = {};
    for (const s of sols) {
      const rawOfertas = await obtenerOfertasPorSolicitud(s.id);
      mapa[s.id] = ordenarOfertasCompatibles(s, rawOfertas);
    }
    setOfertasMap(mapa);
    if (userData?.rol === 'agricultor') {
      const prods = await obtenerProductos();
      setMisProductos(prods.filter((p) => p.agricultorId === userData.uid && Number(p.cantidad) > 0));
    }
  };

  useEffect(() => {
    cargarTodo();
  }, [userData]);

  const handleCrearSolicitud = async (e) => {
    e.preventDefault();
    await crearSolicitud({ ...nuevaSol, compradorId: userData.uid, compradorNombre: userData.nombre });
    setNuevaSol({
      productoRequerido: '',
      cantidadRequerida: '',
      presupuestoMax: '',
      ubicacion: userData?.ubicacion || 'Santo Domingo',
    });
    setToast({ tipo: 'ok', texto: 'Solicitud publicada. Los agricultores ya pueden enviarte ofertas.' });
    cargarTodo();
  };

  const handleEnviarOferta = async (e) => {
    e.preventDefault();
    const lote = misProductos.find((p) => p.id === productoElegidoId);
    if (!lote) {
      setToast({ tipo: 'err', texto: 'Selecciona uno de tus lotes disponibles antes de confirmar.' });
      return;
    }
    await enviarOferta({
      solicitudId: solSeleccionada.id,
      agricultorId: userData.uid,
      agricultorNombre: userData.nombre,
      productoId: lote.id,
      productoNombre: lote.nombre,
      cantidadOfrecida: Number(cantidadOferta || lote.cantidad),
      precioOfrecido: Number(precioOferta || lote.precio),
      ubicacion: lote.ubicacion,
      fechaLimite: lote.fechaLimite,
    });
    setSolSeleccionada(null);
    setProductoElegidoId('');
    setPrecioOferta('');
    setCantidadOferta('');
    setToast({ tipo: 'ok', texto: '¡Oferta enviada! El algoritmo calculó automáticamente tu compatibilidad.' });
    cargarTodo();
  };

  const handleAceptarOferta = async (solicitud, oferta) => {
    try {
      await aceptarOfertaYCrearPedido(solicitud, oferta);
      setToast({
        tipo: 'pedido',
        texto: `¡Pedido confirmado con ${oferta.agricultorNombre}! El inventario del lote se descontó automáticamente.`,
      });
      cargarTodo();
    } catch (err) {
      setToast({ tipo: 'err', texto: err.message });
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-7 space-y-6">
      {/* Notification Toast */}
      {toast && (
        <div
          className={`animate-fade-up rounded-2xl px-4 py-3.5 shadow-lg flex flex-wrap items-center justify-between gap-3 text-sm font-medium ${
            toast.tipo === 'err' ? 'bg-rose-700 text-white' : 'bg-agro-950 text-white'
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
          <div className="flex items-center gap-3">
            {toast.tipo === 'pedido' && (
              <Link
                to="/pedidos"
                className="inline-flex items-center gap-1 text-xs font-bold bg-white text-agro-950 px-3 py-1.5 rounded-lg hover:bg-agro-100"
              >
                Ver Mis Pedidos <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            )}
            <button type="button" onClick={() => setToast(null)} className="text-white/75 hover:text-white cursor-pointer">
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      {/* Header + Explainable Algorithm Banner */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
        <div>
          <p className="text-xs font-bold uppercase tracking-wider text-agro-700 mb-1">
            Emparejamiento Inteligente Explicable
          </p>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">
            Solicitudes de Compra y Ofertas
          </h1>
          <p className="text-sm text-slate-500 mt-1">
            Cada oferta recibe una puntuación transparente de 0 a 100 con desglose por criterio para decidir mejor.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 bg-white border border-tierra-200 rounded-2xl px-3.5 py-2.5 shadow-card text-xs">
          <span className="font-bold text-slate-700 flex items-center gap-1">
            <Sparkles className="w-3.5 h-3.5 text-amber-500" /> Ponderación:
          </span>
          {CRITERIOS.map((c) => (
            <span key={c.key} className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-lg bg-tierra-50 text-slate-700 font-semibold">
              <span className={`w-2 h-2 rounded-full ${c.color}`} />
              {c.label} {c.max}%
            </span>
          ))}
        </div>
      </div>

      {/* Buyer Create Request Form */}
      {userData?.rol === 'comprador' && (
        <form
          onSubmit={handleCrearSolicitud}
          className="bg-white p-5 sm:p-6 rounded-2xl shadow-card border border-tierra-200"
        >
          <div className="mb-4">
            <h2 className="text-base font-extrabold text-slate-900">Publicar nueva necesidad de compra</h2>
            <p className="text-xs text-slate-500">
              Indica qué producto buscas y tu presupuesto máximo; AgroConecta ordenará las ofertas compatibles.
            </p>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
            <input
              required
              placeholder="Producto (ej. Tomates Barceló)"
              value={nuevaSol.productoRequerido}
              onChange={(e) => setNuevaSol({ ...nuevaSol, productoRequerido: e.target.value })}
              className="border border-slate-300 rounded-xl px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-agro-600/30 focus:border-agro-600"
            />
            <input
              required
              type="number"
              min="1"
              placeholder="Cantidad (ej. 100)"
              value={nuevaSol.cantidadRequerida}
              onChange={(e) => setNuevaSol({ ...nuevaSol, cantidadRequerida: e.target.value })}
              className="border border-slate-300 rounded-xl px-3.5 py-2.5 text-sm tabular-nums focus:outline-none focus:ring-2 focus:ring-agro-600/30 focus:border-agro-600"
            />
            <input
              required
              type="number"
              min="1"
              placeholder="Presupuesto máx. RD$/ud"
              value={nuevaSol.presupuestoMax}
              onChange={(e) => setNuevaSol({ ...nuevaSol, presupuestoMax: e.target.value })}
              className="border border-slate-300 rounded-xl px-3.5 py-2.5 text-sm tabular-nums focus:outline-none focus:ring-2 focus:ring-agro-600/30 focus:border-agro-600"
            />
            <input
              required
              placeholder="Zona entrega (ej. Santo Domingo)"
              value={nuevaSol.ubicacion}
              onChange={(e) => setNuevaSol({ ...nuevaSol, ubicacion: e.target.value })}
              className="border border-slate-300 rounded-xl px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-agro-600/30 focus:border-agro-600"
            />
            <button
              type="submit"
              className="bg-agro-700 hover:bg-agro-800 text-white font-bold text-sm rounded-xl py-2.5 px-4 transition-colors cursor-pointer"
            >
              Publicar solicitud
            </button>
          </div>
        </form>
      )}

      {/* Requests List */}
      <div className="space-y-6">
        {solicitudes.map((sol) => {
          const ofertas = ofertasMap[sol.id] || [];
          return (
            <section
              key={sol.id}
              className="bg-white rounded-2xl shadow-card border border-tierra-200 overflow-hidden"
            >
              {/* Request Header */}
              <div className="p-5 sm:p-6 border-b border-tierra-100 bg-tierra-50/50 flex flex-wrap justify-between items-center gap-4">
                <div>
                  <div className="flex flex-wrap items-center gap-2.5">
                    <h2 className="text-xl font-extrabold text-slate-900">
                      Necesidad: {sol.productoRequerido}
                    </h2>
                    <Badge variant={sol.estado === 'abierta' ? 'green' : 'gray'}>
                      {sol.estado === 'abierta' ? 'Abierta a ofertas' : 'Pedido cerrado'}
                    </Badge>
                  </div>
                  <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs sm:text-sm text-slate-600 mt-1.5">
                    <span>Comprador: <strong className="text-slate-900">{sol.compradorNombre}</strong></span>
                    <span className="tabular-nums">Volumen: <strong className="text-slate-900">{sol.cantidadRequerida} uds</strong></span>
                    <span className="tabular-nums">Presupuesto máx.: <strong className="text-agro-800">{formatDOP(sol.presupuestoMax)}/ud</strong></span>
                    <span>Zona: <strong className="text-slate-900">{sol.ubicacion}</strong></span>
                  </div>
                </div>

                {userData?.rol === 'agricultor' && sol.estado === 'abierta' && (
                  <button
                    type="button"
                    onClick={() => setSolSeleccionada(solSeleccionada?.id === sol.id ? null : sol)}
                    className="inline-flex items-center gap-2 bg-agro-700 hover:bg-agro-800 text-white text-xs sm:text-sm font-bold px-4 py-2.5 rounded-xl transition-colors cursor-pointer"
                  >
                    <Send className="w-4 h-4" />
                    Enviar oferta con mi lote
                  </button>
                )}
              </div>

              <div className="p-5 sm:p-6 space-y-4">
                {/* Inline Farmer Offer Form */}
                {solSeleccionada?.id === sol.id && (
                  <form
                    onSubmit={handleEnviarOferta}
                    className="animate-fade-up bg-agro-50 p-4 rounded-xl border border-agro-200 grid grid-cols-1 md:grid-cols-4 gap-3"
                  >
                    <select
                      required
                      value={productoElegidoId}
                      onChange={(e) => {
                        const prod = misProductos.find((p) => p.id === e.target.value);
                        setProductoElegidoId(e.target.value);
                        if (prod) {
                          setPrecioOferta(prod.precio);
                          setCantidadOferta(prod.cantidad);
                        }
                      }}
                      className="border border-agro-300 rounded-xl px-3 py-2 text-sm bg-white"
                    >
                      <option value="">Selecciona tu lote...</option>
                      {misProductos.map((p) => (
                        <option key={p.id} value={p.id}>
                          {p.nombre} ({p.cantidad} {p.unidad} · RD${p.precio})
                        </option>
                      ))}
                    </select>
                    <input
                      required
                      type="number"
                      min="1"
                      placeholder="Cantidad ofrecida"
                      value={cantidadOferta}
                      onChange={(e) => setCantidadOferta(e.target.value)}
                      className="border border-agro-300 rounded-xl px-3 py-2 text-sm bg-white tabular-nums"
                    />
                    <input
                      required
                      type="number"
                      min="1"
                      step="0.5"
                      placeholder="Precio ofertado RD$"
                      value={precioOferta}
                      onChange={(e) => setPrecioOferta(e.target.value)}
                      className="border border-agro-300 rounded-xl px-3 py-2 text-sm bg-white tabular-nums"
                    />
                    <div className="flex gap-2">
                      <button
                        type="submit"
                        className="flex-1 bg-agro-800 hover:bg-agro-900 text-white font-bold text-xs rounded-xl py-2 cursor-pointer"
                      >
                        Confirmar oferta
                      </button>
                      <button
                        type="button"
                        onClick={() => setSolSeleccionada(null)}
                        className="px-3 py-2 border border-slate-300 rounded-xl bg-white text-xs font-semibold text-slate-600 cursor-pointer"
                      >
                        Cancelar
                      </button>
                    </div>
                  </form>
                )}

                {/* Ranked Offers with Visual Explainability */}
                <div className="flex items-center justify-between">
                  <h3 className="text-sm font-bold text-slate-800 flex items-center gap-1.5">
                    <Sparkles className="w-4 h-4 text-amber-500" />
                    Ofertas evaluadas por compatibilidad ({ofertas.length})
                  </h3>
                  {ofertas.length > 0 && (
                    <span className="text-xs text-slate-500">Ordenadas de mayor a menor puntaje</span>
                  )}
                </div>

                {ofertas.length === 0 ? (
                  <p className="text-sm text-slate-500 py-4 text-center bg-tierra-50 rounded-xl border border-dashed border-tierra-200">
                    Todavía no hay ofertas para esta solicitud. Cambia al rol Agricultor arriba para enviar una oferta.
                  </p>
                ) : (
                  <div className="space-y-4">
                    {ofertas.map((of, idx) => {
                      const esMejor = idx === 0;
                      const scoreColor =
                        of.puntajeTotal >= 80
                          ? 'bg-agro-700 text-white'
                          : of.puntajeTotal >= 60
                          ? 'bg-amber-600 text-white'
                          : 'bg-slate-700 text-white';

                      return (
                        <div
                          key={of.id}
                          className={`p-5 rounded-2xl border transition-all ${
                            esMejor
                              ? 'bg-agro-50/55 border-agro-300 shadow-xs'
                              : 'bg-tierra-50/40 border-tierra-200'
                          }`}
                        >
                          <div className="flex flex-wrap justify-between items-start gap-4">
                            <div className="flex items-start gap-3.5 min-w-0">
                              {/* Score Pill */}
                              <div className={`shrink-0 rounded-2xl px-3.5 py-2 text-center ${scoreColor}`}>
                                <div className="text-xl font-extrabold tabular-nums leading-none">
                                  {of.puntajeTotal}
                                </div>
                                <div className="text-[10px] uppercase tracking-wider opacity-85 mt-0.5">
                                  / 100 pts
                                </div>
                              </div>

                              <div className="min-w-0">
                                <div className="flex flex-wrap items-center gap-2">
                                  <span className="font-extrabold text-base text-slate-900">
                                    {of.agricultorNombre}
                                  </span>
                                  {esMejor && (
                                    <Badge variant="green">
                                      <Award className="w-3 h-3" /> Mejor opción recomendada
                                    </Badge>
                                  )}
                                  {of.estado === 'aceptada' && <Badge variant="blue">Oferta adjudicada</Badge>}
                                </div>

                                <p className="text-sm text-slate-700 mt-1">
                                  Lote: <strong>{of.productoNombre}</strong> · Ofrece{' '}
                                  <strong className="tabular-nums">{of.cantidadOfrecida} uds</strong> a{' '}
                                  <strong className="text-agro-800 tabular-nums">
                                    {formatDOP(of.precioOfrecido)}/ud
                                  </strong>{' '}
                                  · {of.ubicacion}
                                </p>
                              </div>
                            </div>

                            {userData?.rol === 'comprador' &&
                              sol.estado === 'abierta' &&
                              of.estado === 'pendiente' && (
                                <button
                                  type="button"
                                  onClick={() => handleAceptarOferta(sol, of)}
                                  className="inline-flex items-center gap-2 bg-slate-900 hover:bg-agro-700 text-white font-bold text-xs sm:text-sm px-4 py-2.5 rounded-xl transition-colors shadow-xs cursor-pointer"
                                >
                                  <CheckCircle2 className="w-4 h-4" />
                                  Aceptar oferta y crear pedido
                                </button>
                              )}
                          </div>

                          {/* 4 Explainable Score Breakdown Bars */}
                          {of.desglose && (
                            <div className="mt-4 pt-3.5 border-t border-tierra-200/80 grid grid-cols-2 lg:grid-cols-4 gap-3">
                              {CRITERIOS.map((c) => {
                                const val = of.desglose[c.key] ?? 0;
                                const pct = Math.min(100, Math.round((val / c.max) * 100));
                                return (
                                  <div key={c.key} className="bg-white rounded-xl border border-tierra-200/90 px-3 py-2">
                                    <div className="flex items-center justify-between text-xs mb-1">
                                      <span className="font-semibold text-slate-600">{c.label}</span>
                                      <span className="font-bold tabular-nums text-slate-900">
                                        {val}/{c.max}
                                      </span>
                                    </div>
                                    <div className="h-1.5 rounded-full bg-tierra-100 overflow-hidden">
                                      <div
                                        className={`h-full rounded-full ${c.color} transition-all duration-500`}
                                        style={{ width: `${pct}%` }}
                                      />
                                    </div>
                                  </div>
                                );
                              })}
                            </div>
                          )}

                          {/* Human-Readable Reasons */}
                          <div className="flex flex-wrap gap-1.5 mt-3">
                            {of.razones.map((r, i) => (
                              <span
                                key={i}
                                className="text-xs bg-white border border-tierra-200 text-slate-700 px-2.5 py-1 rounded-lg font-medium"
                              >
                                ✓ {r}
                              </span>
                            ))}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </section>
          );
        })}
      </div>
    </div>
  );
}
