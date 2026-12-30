import { useCallback, useEffect, useId, useRef, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import {
  crearSolicitud,
  cancelarSolicitud,
  obtenerSolicitudes,
  enviarOferta,
  retirarOferta,
  enviarContraoferta,
  responderContraoferta,
  obtenerOfertasPorSolicitud,
  aceptarOfertaYCrearPedido,
} from '../services/comercioService';
import { obtenerProductos } from '../services/productosService';
import { obtenerResenas, calcularResumenProductores } from '../services/resenasService';
import { ordenarOfertasCompatibles } from '../utils/matching';
import { formatDOP } from '../utils/formatters';
import { PROVINCIAS_RD, UNIDADES_PRODUCTO, normalizarTexto } from '../utils/constants';
import Badge from '../components/ui/Badge';
import ProductorModal from '../components/ui/ProductorModal';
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
  Ban,
  Undo2,
  RefreshCw,
  Star,
  Handshake,
} from 'lucide-react';

const CRITERIOS = [
  { key: 'precio', label: 'Precio', max: 35, color: 'bg-emerald-600', icon: DollarSign },
  { key: 'cantidad', label: 'Volumen', max: 30, color: 'bg-sky-600', icon: Scale },
  { key: 'ubicacion', label: 'Ubicación', max: 20, color: 'bg-amber-500', icon: MapPin },
  { key: 'fecha', label: 'Prioridad fecha', max: 15, color: 'bg-rose-500', icon: Clock },
];

const ESTADO_SOLICITUD_BADGE = {
  abierta: { label: 'Abierta a ofertas', variant: 'green' },
  cerrada: { label: 'Pedido cerrado', variant: 'gray' },
  cancelada: { label: 'Cancelada', variant: 'red' },
};

const ESTADO_OFERTA_BADGE = {
  aceptada: { label: 'Oferta adjudicada', variant: 'blue' },
  no_seleccionada: { label: 'No seleccionada', variant: 'gray' },
  retirada: { label: 'Retirada por productor', variant: 'gray' },
};

function esClickFuera(e, dialog) {
  const r = dialog.getBoundingClientRect();
  return e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom;
}

export default function Solicitudes() {
  const { userData } = useAuth();
  const location = useLocation();
  const [solicitudes, setSolicitudes] = useState([]);
  const [todosProductos, setTodosProductos] = useState([]);
  const [misProductos, setMisProductos] = useState([]);
  const [resenasLista, setResenasLista] = useState([]);
  const [ofertasMap, setOfertasMap] = useState({});
  const [reputacionMap, setReputacionMap] = useState({});
  const [cargando, setCargando] = useState(true);
  const [errorCarga, setErrorCarga] = useState('');
  const [procesando, setProcesando] = useState(false);

  const [nuevaSol, setNuevaSol] = useState(() => ({
    productoRequerido: location.state?.prellenar?.productoRequerido || '',
    cantidadRequerida: location.state?.prellenar?.cantidadRequerida || '',
    unidad: location.state?.prellenar?.unidad || 'kg',
    presupuestoMax: location.state?.prellenar?.presupuestoMax || '',
    ubicacion:
      location.state?.prellenar?.ubicacion ||
      (PROVINCIAS_RD.includes(userData?.ubicacion) ? userData.ubicacion : 'Santo Domingo'),
  }));
  const [solSeleccionada, setSolSeleccionada] = useState(null);
  const [productoElegidoId, setProductoElegidoId] = useState('');
  const [precioOferta, setPrecioOferta] = useState('');
  const [cantidadOferta, setCantidadOferta] = useState('');

  // Contraoferta rápida
  const [contraofertaId, setContraofertaId] = useState(null);
  const [precioContra, setPrecioContra] = useState('');
  const [notaContra, setNotaContra] = useState('');

  const [toast, setToast] = useState(null);
  const [solACancelar, setSolACancelar] = useState(null);
  const [productorModal, setProductorModal] = useState(null);

  const cancelDialogRef = useRef(null);
  const pressedOutsideRef = useRef(false);
  const cancelTituloId = useId();

  const obtenerDatosSolicitudes = useCallback(async () => {
    const [sols, listaRes, prods] = await Promise.all([
      obtenerSolicitudes(),
      obtenerResenas(),
      obtenerProductos(),
    ]);
    const resultadosOfertas = await Promise.all(
      sols.map(async (s) => {
        const rawOfertas = await obtenerOfertasPorSolicitud(s.id);
        return [s.id, ordenarOfertasCompatibles(s, rawOfertas)];
      })
    );
    const prodsPropios =
      userData?.rol === 'agricultor'
        ? prods.filter((p) => p.agricultorId === userData.uid && Number(p.cantidad) > 0)
        : [];
    const repPorId = calcularResumenProductores(listaRes, prods).porId;
    return { sols, mapa: Object.fromEntries(resultadosOfertas), prodsPropios, prods, listaRes, repPorId };
  }, [userData]);

  const cargarTodo = useCallback(async () => {
    setCargando(true);
    setErrorCarga('');
    try {
      const { sols, mapa, prodsPropios, prods, listaRes, repPorId } = await obtenerDatosSolicitudes();
      setSolicitudes(sols);
      setOfertasMap(mapa);
      setMisProductos(prodsPropios);
      setTodosProductos(prods);
      setResenasLista(listaRes);
      setReputacionMap(repPorId);
    } catch (err) {
      setErrorCarga(err?.message || 'No se pudieron cargar las solicitudes.');
    } finally {
      setCargando(false);
    }
  }, [obtenerDatosSolicitudes]);

  useEffect(() => {
    let activo = true;
    obtenerDatosSolicitudes()
      .then(({ sols, mapa, prodsPropios, prods, listaRes, repPorId }) => {
        if (!activo) return;
        setSolicitudes(sols);
        setOfertasMap(mapa);
        setMisProductos(prodsPropios);
        setTodosProductos(prods);
        setResenasLista(listaRes);
        setReputacionMap(repPorId);
        setErrorCarga('');
      })
      .catch((err) => {
        if (activo) setErrorCarga(err?.message || 'No se pudieron cargar las solicitudes.');
      })
      .finally(() => {
        if (activo) setCargando(false);
      });
    return () => {
      activo = false;
    };
  }, [obtenerDatosSolicitudes]);

  useEffect(() => {
    const dialog = cancelDialogRef.current;
    if (!dialog) return;
    if (solACancelar && !dialog.open) dialog.showModal();
    if (!solACancelar && dialog.open) dialog.close();
  }, [solACancelar]);

  const handleCrearSolicitud = async (e) => {
    e.preventDefault();
    if (procesando) return;
    setProcesando(true);
    try {
      await crearSolicitud({
        ...nuevaSol,
        compradorId: userData.uid,
        compradorNombre: userData.nombre,
        compradorTelefono: userData.telefono || '',
      });
      setNuevaSol({
        productoRequerido: '',
        cantidadRequerida: '',
        unidad: 'kg',
        presupuestoMax: '',
        ubicacion: PROVINCIAS_RD.includes(userData?.ubicacion) ? userData.ubicacion : 'Santo Domingo',
      });
      setToast({ tipo: 'ok', texto: 'Solicitud publicada. Los agricultores ya pueden enviarte ofertas.' });
      await cargarTodo();
    } catch (err) {
      setToast({ tipo: 'err', texto: err?.message || 'No se pudo publicar la solicitud.' });
    } finally {
      setProcesando(false);
    }
  };

  const handleConfirmarCancelacion = async () => {
    if (!solACancelar || procesando) return;
    setProcesando(true);
    try {
      await cancelarSolicitud(solACancelar.id, userData.uid);
      setToast({ tipo: 'ok', texto: `Solicitud "${solACancelar.productoRequerido}" cancelada.` });
      setSolACancelar(null);
      await cargarTodo();
    } catch (err) {
      setToast({ tipo: 'err', texto: err?.message || 'No se pudo cancelar la solicitud.' });
      setSolACancelar(null);
    } finally {
      setProcesando(false);
    }
  };

  const handleEnviarOferta = async (e) => {
    e.preventDefault();
    if (procesando) return;
    const lote = misProductos.find((p) => p.id === productoElegidoId);
    if (!lote) {
      setToast({ tipo: 'err', texto: 'Selecciona uno de tus lotes disponibles antes de confirmar.' });
      return;
    }
    const cantNum = Number(cantidadOferta || lote.cantidad);
    const precioNum = Number(precioOferta || lote.precio);

    if (cantNum > Number(lote.cantidad)) {
      setToast({
        tipo: 'err',
        texto: `No puedes ofertar ${cantNum} ${lote.unidad}; tu lote solo tiene ${lote.cantidad} ${lote.unidad} disponibles.`,
      });
      return;
    }

    setProcesando(true);
    try {
      await enviarOferta({
        solicitudId: solSeleccionada.id,
        agricultorId: userData.uid,
        agricultorNombre: userData.nombre,
        agricultorTelefono: userData.telefono || lote.agricultorTelefono || '',
        productoId: lote.id,
        productoNombre: lote.nombre,
        unidad: lote.unidad || 'kg',
        cantidadOfrecida: cantNum,
        precioOfrecido: precioNum,
        ubicacion: lote.ubicacion,
        fechaLimite: lote.fechaLimite,
      });
      setSolSeleccionada(null);
      setProductoElegidoId('');
      setPrecioOferta('');
      setCantidadOferta('');
      setToast({ tipo: 'ok', texto: '¡Oferta enviada! El algoritmo calculó automáticamente tu compatibilidad.' });
      await cargarTodo();
    } catch (err) {
      setToast({ tipo: 'err', texto: err?.message || 'No se pudo enviar la oferta.' });
    } finally {
      setProcesando(false);
    }
  };

  const handleEnviarContraoferta = async (e, ofertaId) => {
    e.preventDefault();
    if (procesando) return;
    setProcesando(true);
    try {
      await enviarContraoferta(ofertaId, {
        precioPropuesto: precioContra,
        mensaje: notaContra,
        compradorUid: userData.uid,
      });
      setContraofertaId(null);
      setPrecioContra('');
      setNotaContra('');
      setToast({
        tipo: 'ok',
        texto: 'Contraoferta enviada al productor. Al aceptarla, el precio y puntaje se actualizarán al instante.',
      });
      await cargarTodo();
    } catch (err) {
      setToast({ tipo: 'err', texto: err?.message || 'No se pudo enviar la contraoferta.' });
    } finally {
      setProcesando(false);
    }
  };

  const handleResponderContraoferta = async (ofertaId, aceptar) => {
    if (procesando) return;
    setProcesando(true);
    try {
      await responderContraoferta(ofertaId, aceptar, userData.uid);
      setToast({
        tipo: 'ok',
        texto: aceptar
          ? 'Contraoferta aceptada. El precio ofertado y el puntaje de compatibilidad se actualizaron.'
          : 'Contraoferta rechazada. Se mantiene tu precio original.',
      });
      await cargarTodo();
    } catch (err) {
      setToast({ tipo: 'err', texto: err?.message || 'No se pudo responder la contraoferta.' });
    } finally {
      setProcesando(false);
    }
  };

  const handleRetirarOferta = async (ofertaId) => {
    if (procesando) return;
    setProcesando(true);
    try {
      await retirarOferta(ofertaId, userData.uid);
      setToast({ tipo: 'ok', texto: 'Oferta retirada correctamente.' });
      await cargarTodo();
    } catch (err) {
      setToast({ tipo: 'err', texto: err?.message || 'No se pudo retirar la oferta.' });
    } finally {
      setProcesando(false);
    }
  };

  const handleAceptarOferta = async (solicitud, oferta) => {
    if (procesando) return;
    setProcesando(true);
    try {
      await aceptarOfertaYCrearPedido(solicitud, oferta, userData.uid);
      setToast({
        tipo: 'pedido',
        texto: `¡Pedido confirmado con ${oferta.agricultorNombre}! El inventario del lote se descontó automáticamente.`,
      });
      await cargarTodo();
    } catch (err) {
      setToast({ tipo: 'err', texto: err?.message || 'No se pudo adjudicar la oferta.' });
    } finally {
      setProcesando(false);
    }
  };

  const loteSeleccionado = misProductos.find((p) => p.id === productoElegidoId);
  const advertenciaProductoDistinto =
    loteSeleccionado &&
    solSeleccionada &&
    !normalizarTexto(loteSeleccionado.nombre).includes(normalizarTexto(solSeleccionada.productoRequerido)) &&
    !normalizarTexto(solSeleccionada.productoRequerido).includes(normalizarTexto(loteSeleccionado.nombre));

  const soportaClosedBy = typeof HTMLDialogElement !== 'undefined' && 'closedBy' in HTMLDialogElement.prototype;

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-7 space-y-6">
      {/* Notification Toast */}
      {toast && (
        <div
          role={toast.tipo === 'err' ? 'alert' : 'status'}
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
      <div className="bg-white/90 backdrop-blur-md border border-tierra-200/80 rounded-2xl p-5 sm:p-6 shadow-card flex flex-col lg:flex-row lg:items-end justify-between gap-4">
        <div>
          <p className="text-xs font-bold uppercase tracking-wider text-agro-700 mb-1">
            Emparejamiento Inteligente Explicable + Distancias Reales RD
          </p>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">
            Solicitudes de Compra y Ofertas
          </h1>
          <p className="text-sm text-slate-600 mt-1">
            Puntaje 0–100 con distancia real entre provincias de RD, negociación por contraoferta y cierre atómico.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 bg-tierra-50/90 border border-tierra-200 rounded-xl px-3.5 py-2.5 text-xs">
          <span className="font-bold text-slate-700 flex items-center gap-1">
            <Sparkles className="w-3.5 h-3.5 text-amber-500" /> Ponderación:
          </span>
          {CRITERIOS.map((c) => (
            <span key={c.key} className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-lg bg-white text-slate-700 font-semibold border border-tierra-200/70">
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
              Indica producto, cantidad, unidad y presupuesto máximo; AgroConecta ordenará las ofertas compatibles.
            </p>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-3">
            <input
              required
              placeholder="Producto (ej. Tomates Barceló)"
              value={nuevaSol.productoRequerido}
              onChange={(e) => setNuevaSol({ ...nuevaSol, productoRequerido: e.target.value })}
              className="border border-slate-300 rounded-xl px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-agro-600/30 focus:border-agro-600"
            />
            <div className="flex gap-2">
              <input
                required
                type="number"
                min="1"
                placeholder="Cantidad"
                value={nuevaSol.cantidadRequerida}
                onChange={(e) => setNuevaSol({ ...nuevaSol, cantidadRequerida: e.target.value })}
                className="w-3/5 border border-slate-300 rounded-xl px-3 py-2.5 text-sm tabular-nums focus:outline-none focus:ring-2 focus:ring-agro-600/30 focus:border-agro-600"
              />
              <select
                aria-label="Unidad requerida"
                value={nuevaSol.unidad}
                onChange={(e) => setNuevaSol({ ...nuevaSol, unidad: e.target.value })}
                className="w-2/5 border border-slate-300 rounded-xl px-2 py-2.5 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-agro-600/30 focus:border-agro-600"
              >
                {UNIDADES_PRODUCTO.map((u) => (
                  <option key={u} value={u}>
                    {u}
                  </option>
                ))}
              </select>
            </div>
            <input
              required
              type="number"
              min="1"
              step="0.5"
              placeholder="Presupuesto máx. RD$"
              value={nuevaSol.presupuestoMax}
              onChange={(e) => setNuevaSol({ ...nuevaSol, presupuestoMax: e.target.value })}
              className="border border-slate-300 rounded-xl px-3.5 py-2.5 text-sm tabular-nums focus:outline-none focus:ring-2 focus:ring-agro-600/30 focus:border-agro-600"
            />
            <select
              aria-label="Zona de entrega"
              value={nuevaSol.ubicacion}
              onChange={(e) => setNuevaSol({ ...nuevaSol, ubicacion: e.target.value })}
              className="lg:col-span-2 border border-slate-300 rounded-xl px-3.5 py-2.5 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-agro-600/30 focus:border-agro-600"
            >
              {PROVINCIAS_RD.map((prov) => (
                <option key={prov} value={prov}>
                  {prov}
                </option>
              ))}
            </select>
            <button
              type="submit"
              disabled={procesando}
              className="bg-agro-700 hover:bg-agro-800 disabled:opacity-60 text-white font-bold text-sm rounded-xl py-2.5 px-4 transition-colors cursor-pointer"
            >
              Publicar
            </button>
          </div>
        </form>
      )}

      {/* Error / Loading / Requests List */}
      {errorCarga ? (
        <div role="alert" className="bg-rose-50 border border-rose-200 rounded-2xl p-6 text-center space-y-3">
          <p className="text-sm font-bold text-rose-800">{errorCarga}</p>
          <button
            type="button"
            onClick={cargarTodo}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-rose-700 hover:bg-rose-800 text-white text-xs font-bold cursor-pointer"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            Reintentar
          </button>
        </div>
      ) : cargando ? (
        <div className="space-y-4">
          {[1, 2].map((n) => (
            <div key={n} className="bg-white rounded-2xl border border-tierra-200 p-6 animate-pulse space-y-3">
              <div className="h-5 bg-tierra-100 rounded-lg w-1/3" />
              <div className="h-4 bg-tierra-100 rounded-lg w-2/3" />
              <div className="h-24 bg-tierra-100 rounded-xl w-full" />
            </div>
          ))}
        </div>
      ) : (
        <div className="space-y-6">
          {solicitudes.map((sol) => {
            const ofertas = ofertasMap[sol.id] || [];
            const esDuenioSolicitud = userData?.rol === 'comprador' && sol.compradorId === userData.uid;
            const estadoMeta = ESTADO_SOLICITUD_BADGE[sol.estado] || ESTADO_SOLICITUD_BADGE.cerrada;
            const unidadSol = sol.unidad || 'uds';

            return (
              <section
                key={sol.id}
                className="bg-white rounded-2xl shadow-card border border-tierra-200 overflow-hidden"
              >
                {/* Request Header */}
                <div className="p-5 sm:p-6 border-b border-tierra-100 bg-tierra-50/50 flex flex-wrap justify-between items-center gap-4">
                  <div>
                    <div className="flex flex-wrap items-center gap-2.5">
                      <h2 className="text-xl font-extrabold text-slate-900">Necesidad: {sol.productoRequerido}</h2>
                      <Badge variant={estadoMeta.variant}>{estadoMeta.label}</Badge>
                    </div>
                    <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs sm:text-sm text-slate-600 mt-1.5">
                      <span>
                        Comprador: <strong className="text-slate-900">{sol.compradorNombre}</strong>
                      </span>
                      <span className="tabular-nums">
                        Volumen:{' '}
                        <strong className="text-slate-900">
                          {sol.cantidadRequerida} {unidadSol}
                        </strong>
                      </span>
                      <span className="tabular-nums">
                        Presupuesto máx.:{' '}
                        <strong className="text-agro-800">
                          {formatDOP(sol.presupuestoMax)}/{unidadSol}
                        </strong>
                      </span>
                      <span>
                        Zona: <strong className="text-slate-900">{sol.ubicacion}</strong>
                      </span>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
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

                    {esDuenioSolicitud && sol.estado === 'abierta' && (
                      <button
                        type="button"
                        onClick={() => setSolACancelar(sol)}
                        className="inline-flex items-center gap-1.5 border border-rose-200 hover:bg-rose-50 text-rose-700 text-xs font-bold px-3.5 py-2 rounded-xl transition-colors cursor-pointer"
                      >
                        <Ban className="w-3.5 h-3.5" />
                        Cancelar solicitud
                      </button>
                    )}
                  </div>
                </div>

                <div className="p-5 sm:p-6 space-y-4">
                  {/* Inline Farmer Offer Form */}
                  {solSeleccionada?.id === sol.id && (
                    <form
                      onSubmit={handleEnviarOferta}
                      className="animate-fade-up bg-agro-50 p-4 rounded-xl border border-agro-200 space-y-3"
                    >
                      <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
                        <select
                          required
                          value={productoElegidoId}
                          onChange={(e) => {
                            const prod = misProductos.find((p) => p.id === e.target.value);
                            setProductoElegidoId(e.target.value);
                            if (prod) {
                              setPrecioOferta(prod.precio);
                              setCantidadOferta(
                                Math.min(Number(prod.cantidad), Number(sol.cantidadRequerida) || Number(prod.cantidad))
                              );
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
                          max={loteSeleccionado?.cantidad || undefined}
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
                            disabled={procesando}
                            className="flex-1 bg-agro-800 hover:bg-agro-900 disabled:opacity-60 text-white font-bold text-xs rounded-xl py-2 cursor-pointer"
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
                      </div>
                      {advertenciaProductoDistinto && (
                        <p className="text-xs font-medium text-amber-800 bg-amber-50 border border-amber-200 rounded-lg px-3 py-2">
                          Aviso: El lote seleccionado ({loteSeleccionado.nombre}) parece distinto al producto solicitado ({sol.productoRequerido}). Verifica antes de enviar.
                        </p>
                      )}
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
                      Todavía no hay ofertas para esta solicitud.
                    </p>
                  ) : (
                    <div className="space-y-4">
                      {ofertas.map((of, idx) => {
                        const esMejor = idx === 0 && !of.vencido && of.estado !== 'retirada';
                        const esMiOferta = userData?.rol === 'agricultor' && of.agricultorId === userData.uid;
                        const estadoOfMeta = ESTADO_OFERTA_BADGE[of.estado];
                        const scoreColor = of.vencido
                          ? 'bg-rose-700 text-white'
                          : of.puntajeTotal >= 80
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
                                    <button
                                      type="button"
                                      onClick={() =>
                                        setProductorModal({
                                          id: of.agricultorId,
                                          nombre: of.agricultorNombre,
                                        })
                                      }
                                      className="font-extrabold text-base text-slate-900 hover:text-agro-700 underline decoration-agro-300 underline-offset-2 cursor-pointer"
                                    >
                                      {of.agricultorNombre}
                                    </button>
                                    {reputacionMap[of.agricultorId]?.totalResenas > 0 && (
                                      <span className="inline-flex items-center gap-0.5 text-[11px] font-bold text-amber-700 bg-amber-50 border border-amber-200 px-1.5 py-0.5 rounded-md tabular-nums">
                                        <Star className="w-3 h-3 fill-amber-400 text-amber-500" />
                                        {reputacionMap[of.agricultorId].promedioGeneral.toFixed(1)}
                                      </span>
                                    )}
                                    {esMejor && (
                                      <Badge variant="green">
                                        <Award className="w-3 h-3" /> Mejor opción recomendada
                                      </Badge>
                                    )}
                                    {of.vencido && <Badge variant="red">Lote vencido</Badge>}
                                    {estadoOfMeta && <Badge variant={estadoOfMeta.variant}>{estadoOfMeta.label}</Badge>}
                                  </div>

                                  <p className="text-sm text-slate-700 mt-1">
                                    Lote: <strong>{of.productoNombre}</strong> · Ofrece{' '}
                                    <strong className="tabular-nums">
                                      {of.cantidadOfrecida} {of.unidad || unidadSol}
                                    </strong>{' '}
                                    a{' '}
                                    <strong className="text-agro-800 tabular-nums">
                                      {formatDOP(of.precioOfrecido)}/{of.unidad || unidadSol}
                                    </strong>{' '}
                                    · {of.ubicacion}
                                    {of.distanciaKm !== null && of.distanciaKm !== undefined && (
                                      <span className="text-xs text-slate-500">
                                        {' '}
                                        ({of.distanciaKm === 0 ? 'local' : `~${of.distanciaKm} km`})
                                      </span>
                                    )}
                                  </p>
                                </div>
                              </div>

                              <div className="flex flex-wrap items-center gap-2">
                                {esDuenioSolicitud && sol.estado === 'abierta' && of.estado === 'pendiente' && (
                                  <>
                                    <button
                                      type="button"
                                      onClick={() => {
                                        if (contraofertaId === of.id) {
                                          setContraofertaId(null);
                                        } else {
                                          setContraofertaId(of.id);
                                          setPrecioContra(Math.max(1, Math.round(Number(of.precioOfrecido) * 0.92)));
                                          setNotaContra('');
                                        }
                                      }}
                                      className="inline-flex items-center gap-1.5 border border-amber-300 bg-amber-50 hover:bg-amber-100 text-amber-900 font-bold text-xs px-3.5 py-2.5 rounded-xl transition-colors cursor-pointer"
                                    >
                                      <Handshake className="w-4 h-4" />
                                      Contraofertar
                                    </button>
                                    <button
                                      type="button"
                                      disabled={procesando}
                                      onClick={() => handleAceptarOferta(sol, of)}
                                      className="inline-flex items-center gap-2 bg-slate-900 hover:bg-agro-700 disabled:opacity-60 text-white font-bold text-xs sm:text-sm px-4 py-2.5 rounded-xl transition-colors shadow-xs cursor-pointer"
                                    >
                                      <CheckCircle2 className="w-4 h-4" />
                                      Aceptar oferta y crear pedido
                                    </button>
                                  </>
                                )}

                                {esMiOferta && sol.estado === 'abierta' && of.estado === 'pendiente' && (
                                  <button
                                    type="button"
                                    disabled={procesando}
                                    onClick={() => handleRetirarOferta(of.id)}
                                    className="inline-flex items-center gap-1.5 border border-slate-300 hover:border-rose-400 hover:text-rose-700 text-slate-700 font-bold text-xs px-3 py-2 rounded-xl transition-colors cursor-pointer"
                                  >
                                    <Undo2 className="w-3.5 h-3.5" />
                                    Retirar oferta
                                  </button>
                                )}
                              </div>
                            </div>

                            {/* Counteroffer Inline Form (Buyer) */}
                            {contraofertaId === of.id && esDuenioSolicitud && (
                              <form
                                onSubmit={(e) => handleEnviarContraoferta(e, of.id)}
                                className="animate-fade-up mt-3.5 p-3.5 rounded-xl bg-amber-50 border border-amber-200 grid grid-cols-1 sm:grid-cols-12 gap-2.5 items-center"
                              >
                                <div className="sm:col-span-3">
                                  <input
                                    required
                                    type="number"
                                    min="1"
                                    step="0.5"
                                    placeholder="Precio RD$/ud"
                                    value={precioContra}
                                    onChange={(e) => setPrecioContra(e.target.value)}
                                    className="w-full border border-amber-300 rounded-xl px-3 py-2 text-xs bg-white tabular-nums"
                                  />
                                </div>
                                <div className="sm:col-span-6">
                                  <input
                                    type="text"
                                    maxLength={220}
                                    placeholder="Ej. Si me lo dejas en este precio cerramos el lote completo hoy."
                                    value={notaContra}
                                    onChange={(e) => setNotaContra(e.target.value)}
                                    className="w-full border border-amber-300 rounded-xl px-3 py-2 text-xs bg-white"
                                  />
                                </div>
                                <div className="sm:col-span-3 flex gap-1.5">
                                  <button
                                    type="submit"
                                    disabled={procesando}
                                    className="flex-1 bg-amber-700 hover:bg-amber-800 text-white font-bold text-xs py-2 rounded-xl cursor-pointer disabled:opacity-60"
                                  >
                                    Enviar
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => setContraofertaId(null)}
                                    className="px-2.5 py-2 border border-amber-300 bg-white text-slate-600 font-semibold text-xs rounded-xl cursor-pointer"
                                  >
                                    ×
                                  </button>
                                </div>
                              </form>
                            )}

                            {/* Active Counteroffer Banner (visible to both Buyer and Farmer) */}
                            {of.contraoferta && (
                              <div
                                className={`mt-3.5 p-3.5 rounded-xl border flex flex-wrap items-center justify-between gap-3 text-xs ${
                                  of.contraoferta.estado === 'pendiente'
                                    ? 'bg-amber-50 border-amber-200 text-amber-950'
                                    : of.contraoferta.estado === 'aceptada'
                                    ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
                                    : 'bg-stone-100 border-stone-200 text-stone-700'
                                }`}
                              >
                                <div>
                                  <p className="font-bold flex items-center gap-1.5">
                                    <Handshake className="w-3.5 h-3.5 shrink-0" />
                                    Contraoferta del comprador: {formatDOP(of.contraoferta.precioPropuesto)}/{of.unidad || unidadSol}{' '}
                                    <span className="uppercase text-[10px] px-1.5 py-0.5 rounded-md bg-white/80 border border-current/20">
                                      {of.contraoferta.estado}
                                    </span>
                                  </p>
                                  {of.contraoferta.mensaje && (
                                    <p className="mt-0.5 opacity-90">“{of.contraoferta.mensaje}”</p>
                                  )}
                                </div>

                                {esMiOferta && of.contraoferta.estado === 'pendiente' && sol.estado === 'abierta' && (
                                  <div className="flex items-center gap-2 shrink-0">
                                    <button
                                      type="button"
                                      disabled={procesando}
                                      onClick={() => handleResponderContraoferta(of.id, true)}
                                      className="px-3 py-1.5 rounded-lg bg-agro-700 hover:bg-agro-800 text-white font-bold cursor-pointer disabled:opacity-60"
                                    >
                                      Aceptar {formatDOP(of.contraoferta.precioPropuesto)}
                                    </button>
                                    <button
                                      type="button"
                                      disabled={procesando}
                                      onClick={() => handleResponderContraoferta(of.id, false)}
                                      className="px-3 py-1.5 rounded-lg border border-slate-300 bg-white hover:bg-rose-50 text-rose-700 font-bold cursor-pointer disabled:opacity-60"
                                    >
                                      Rechazar
                                    </button>
                                  </div>
                                )}
                              </div>
                            )}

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
      )}

      {/* Public Producer Profile Modal */}
      {productorModal && (
        <ProductorModal
          abierto
          onCerrar={() => setProductorModal(null)}
          productorId={productorModal.id}
          productorNombre={productorModal.nombre}
          productos={todosProductos}
          resenas={resenasLista}
          reputacion={reputacionMap[productorModal.id] || null}
        />
      )}

      {/* Native Confirmation Dialog for cancelling a buyer request */}
      <dialog
        ref={cancelDialogRef}
        aria-labelledby={cancelTituloId}
        {...{ closedby: 'any' }}
        onClose={() => {
          if (!procesando) setSolACancelar(null);
        }}
        onPointerDown={(e) => {
          if (!soportaClosedBy && !procesando && cancelDialogRef.current) {
            pressedOutsideRef.current = esClickFuera(e, cancelDialogRef.current);
          }
        }}
        onPointerUp={(e) => {
          if (
            !soportaClosedBy &&
            !procesando &&
            cancelDialogRef.current &&
            pressedOutsideRef.current &&
            esClickFuera(e, cancelDialogRef.current)
          ) {
            setSolACancelar(null);
          }
          pressedOutsideRef.current = false;
        }}
        className="w-full max-w-sm rounded-2xl bg-white text-slate-900 border border-rose-200 shadow-2xl p-6 m-auto"
      >
        <h1 id={cancelTituloId} className="text-lg font-extrabold text-slate-900">
          Cancelar solicitud
        </h1>
        <p className="text-sm text-slate-600 mt-2 leading-relaxed">
          ¿Deseas cancelar tu solicitud de <strong>{solACancelar?.productoRequerido}</strong>? Las ofertas pendientes quedarán cerradas.
        </p>
        <div className="flex justify-end gap-2 mt-5">
          <button
            type="button"
            autoFocus
            disabled={procesando}
            onClick={() => setSolACancelar(null)}
            className="px-4 py-2 rounded-xl border border-slate-300 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
          >
            Mantener abierta
          </button>
          <button
            type="button"
            disabled={procesando}
            onClick={handleConfirmarCancelacion}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold cursor-pointer disabled:opacity-60"
          >
            <Ban className="w-3.5 h-3.5" />
            {procesando ? 'Cancelando…' : 'Sí, cancelar'}
          </button>
        </div>
      </dialog>
    </div>
  );
}
