import { useCallback, useEffect, useId, useMemo, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/useAuth';
import {
  obtenerPedidos,
  actualizarEstadoPedido,
  obtenerTransicionesPedido,
} from '../services/comercioService';
import { formatDOP } from '../utils/formatters';
import { ESTADOS_PEDIDO, buildWhatsAppUrl } from '../utils/constants';
import Badge from '../components/ui/Badge';
import {
  PackageCheck,
  DollarSign,
  Layers,
  ArrowRight,
  MessageCircle,
  Truck,
  CheckCircle2,
  Ban,
  Printer,
  FileText,
  X,
  AlertCircle,
  RefreshCw,
  Download,
  RotateCw,
} from 'lucide-react';

const FILTROS_ESTADO = [
  { id: 'todos', label: 'Todos' },
  { id: 'confirmado', label: 'Confirmado' },
  { id: 'en_preparacion', label: 'En preparación' },
  { id: 'en_transito', label: 'En tránsito' },
  { id: 'entregado', label: 'Entregado' },
  { id: 'cancelado', label: 'Cancelado' },
];

const LABEL_ACCION = {
  en_preparacion: 'Pasar a preparación',
  en_transito: 'Marcar en tránsito',
  entregado: 'Confirmar entrega',
  cancelado: 'Cancelar pedido',
};

function esClickFuera(e, dialog) {
  const r = dialog.getBoundingClientRect();
  return e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom;
}

function escaparCSV(valor) {
  let str = String(valor ?? '');
  if (/^[=+\-@\t\r]/.test(str)) {
    str = `'${str}`;
  }
  return `"${str.replace(/"/g, '""')}"`;
}

export default function MisPedidos() {
  const { userData } = useAuth();
  const navigate = useNavigate();
  const [pedidos, setPedidos] = useState([]);
  const [filtroEstado, setFiltroEstado] = useState('todos');
  const [cargando, setCargando] = useState(true);
  const [errorCarga, setErrorCarga] = useState('');
  const [actualizandoId, setActualizandoId] = useState(null);
  const [toast, setToast] = useState(null);
  const [reciboPedido, setReciboPedido] = useState(null);

  const reciboRef = useRef(null);
  const pressedOutsideRef = useRef(false);
  const reciboTituloId = useId();

  const cargarPedidos = useCallback(async () => {
    if (!userData?.uid) return;
    setCargando(true);
    setErrorCarga('');
    try {
      const lista = await obtenerPedidos({ uid: userData.uid, rol: userData.rol });
      setPedidos(lista);
    } catch (err) {
      setErrorCarga(err?.message || 'No se pudo cargar tu historial de pedidos.');
    } finally {
      setCargando(false);
    }
  }, [userData]);

  useEffect(() => {
    if (!userData?.uid) return;
    let activo = true;
    obtenerPedidos({ uid: userData.uid, rol: userData.rol })
      .then((lista) => {
        if (!activo) return;
        setPedidos(lista);
        setErrorCarga('');
      })
      .catch((err) => {
        if (activo) setErrorCarga(err?.message || 'No se pudo cargar tu historial de pedidos.');
      })
      .finally(() => {
        if (activo) setCargando(false);
      });
    return () => {
      activo = false;
    };
  }, [userData]);

  useEffect(() => {
    const dialog = reciboRef.current;
    if (!dialog) return;
    if (reciboPedido && !dialog.open) dialog.showModal();
    if (!reciboPedido && dialog.open) dialog.close();
  }, [reciboPedido]);

  const pedidosFiltrados = useMemo(() => {
    if (filtroEstado === 'todos') return pedidos;
    return pedidos.filter((p) => p.estado === filtroEstado);
  }, [pedidos, filtroEstado]);

  const totales = useMemo(() => {
    const activos = pedidos.filter((p) => p.estado !== 'cancelado');
    const volumen = activos.reduce((sum, p) => sum + Number(p.total || 0), 0);
    const unidades = activos.reduce((sum, p) => sum + Number(p.cantidad || 0), 0);
    return { volumen, unidades, activos: activos.length };
  }, [pedidos]);

  const handleCambiarEstado = async (pedido, nuevoEstado) => {
    if (actualizandoId) return;
    setActualizandoId(pedido.id);
    setToast(null);
    try {
      await actualizarEstadoPedido(pedido.id, nuevoEstado, userData.uid, userData.rol);
      const meta = ESTADOS_PEDIDO[nuevoEstado];
      setToast({
        tipo: 'ok',
        texto:
          nuevoEstado === 'cancelado'
            ? `Pedido de ${pedido.productoNombre} cancelado. El inventario del lote fue restaurado.`
            : `Pedido actualizado a "${meta?.label || nuevoEstado}".`,
      });
      await cargarPedidos();
    } catch (err) {
      setToast({ tipo: 'err', texto: err?.message || 'No se pudo actualizar el estado del pedido.' });
    } finally {
      setActualizandoId(null);
    }
  };

  const handleExportarCSV = () => {
    if (pedidosFiltrados.length === 0) return;
    const encabezados = [
      'ID Pedido',
      'Fecha',
      'Producto',
      'Productor',
      'Comprador',
      'Cantidad',
      'Unidad',
      'Precio Unitario (RD$)',
      'Total (RD$)',
      'Estado',
    ];
    const filas = pedidosFiltrados.map((p) => [
      p.id,
      p.fecha || '',
      p.productoNombre,
      p.agricultorNombre,
      p.compradorNombre,
      p.cantidad,
      p.unidad || 'uds',
      p.precioUnitario,
      p.total,
      ESTADOS_PEDIDO[p.estado]?.label || p.estado,
    ]);
    const contenido =
      '\uFEFF' + [encabezados, ...filas].map((fila) => fila.map(escaparCSV).join(',')).join('\n');
    const blob = new Blob([contenido], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `AgroConecta_Pedidos_${new Date().toISOString().split('T')[0]}.csv`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
    setToast({ tipo: 'ok', texto: `Exportados ${pedidosFiltrados.length} pedido(s) a CSV.` });
  };

  const handleRepetirPedido = (ped) => {
    navigate('/solicitudes', {
      state: {
        prellenar: {
          productoRequerido: ped.productoNombre,
          cantidadRequerida: ped.cantidad,
          unidad: ped.unidad || 'kg',
          presupuestoMax: Math.round(Number(ped.precioUnitario) * 1.05),
          ubicacion: userData?.ubicacion || 'Santo Domingo',
        },
      },
    });
  };

  const obtenerWhatsappContraparte = (ped) => {
    const esAgricultor = userData?.rol === 'agricultor';
    const telefono = esAgricultor ? ped.compradorTelefono : ped.agricultorTelefono;
    if (!telefono) return '';
    const contraparte = esAgricultor ? ped.compradorNombre : ped.agricultorNombre;
    const msg = `Hola ${contraparte}, te escribo desde AgroConecta RD sobre el pedido ${ped.id} de ${ped.cantidad} ${ped.unidad || 'uds'} de ${ped.productoNombre} (${formatDOP(ped.total)}).`;
    return buildWhatsAppUrl(telefono, msg);
  };

  const soportaClosedBy = typeof HTMLDialogElement !== 'undefined' && 'closedBy' in HTMLDialogElement.prototype;

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-7 space-y-6">
      {toast && (
        <div
          role={toast.tipo === 'err' ? 'alert' : 'status'}
          className={`animate-fade-up rounded-2xl px-4 py-3 shadow-lg flex items-center justify-between gap-3 text-sm font-medium ${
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

      <div className="bg-white/90 backdrop-blur-md border border-tierra-200/80 rounded-2xl p-5 sm:p-6 shadow-card flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs font-bold uppercase tracking-wider text-agro-700 mb-1">Registro Comercial Privado</p>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">
            Mis Pedidos y Seguimiento
          </h1>
          <p className="text-sm text-slate-600 mt-1">
            Operaciones vinculadas a tu cuenta ({userData?.nombre}) con trazabilidad de entrega y contacto directo.
          </p>
        </div>

        {pedidosFiltrados.length > 0 && (
          <button
            type="button"
            onClick={handleExportarCSV}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-white hover:bg-agro-50 border border-tierra-200 hover:border-agro-300 text-agro-900 text-xs sm:text-sm font-bold shadow-xs transition-colors cursor-pointer"
          >
            <Download className="w-4 h-4" />
            Exportar CSV ({pedidosFiltrados.length})
          </button>
        )}
      </div>

      {/* KPI Summary */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-white rounded-2xl border border-tierra-200 p-4 shadow-card flex items-center justify-between">
          <div>
            <p className="text-xs font-semibold text-slate-500 uppercase">Pedidos activos / entregados</p>
            <p className="text-2xl font-extrabold text-slate-900 tabular-nums mt-0.5">{totales.activos}</p>
          </div>
          <div className="p-2.5 rounded-xl bg-agro-50 text-agro-700">
            <PackageCheck className="w-5 h-5" />
          </div>
        </div>
        <div className="bg-white rounded-2xl border border-tierra-200 p-4 shadow-card flex items-center justify-between">
          <div>
            <p className="text-xs font-semibold text-slate-500 uppercase">Unidades comercializadas</p>
            <p className="text-2xl font-extrabold text-slate-900 tabular-nums mt-0.5">
              {totales.unidades.toLocaleString('es-DO')}
            </p>
          </div>
          <div className="p-2.5 rounded-xl bg-sky-50 text-sky-700">
            <Layers className="w-5 h-5" />
          </div>
        </div>
        <div className="bg-white rounded-2xl border border-tierra-200 p-4 shadow-card flex items-center justify-between">
          <div>
            <p className="text-xs font-semibold text-slate-500 uppercase">Volumen total (RD$)</p>
            <p className="text-2xl font-extrabold text-agro-700 tabular-nums mt-0.5">
              {formatDOP(totales.volumen)}
            </p>
          </div>
          <div className="p-2.5 rounded-xl bg-amber-50 text-amber-700">
            <DollarSign className="w-5 h-5" />
          </div>
        </div>
      </div>

      {/* Status Filter Pills */}
      <div className="flex items-center gap-2 overflow-x-auto pb-1">
        {FILTROS_ESTADO.map((f) => {
          const active = filtroEstado === f.id;
          return (
            <button
              key={f.id}
              type="button"
              onClick={() => setFiltroEstado(f.id)}
              className={`px-3.5 py-1.5 rounded-full text-xs font-semibold whitespace-nowrap transition-colors cursor-pointer ${
                active ? 'bg-agro-900 text-white' : 'bg-white border border-tierra-200 text-slate-700 hover:bg-tierra-100'
              }`}
            >
              {f.label}
            </button>
          );
        })}
      </div>

      {/* Error / Loading / Empty / Orders List */}
      {errorCarga ? (
        <div role="alert" className="bg-rose-50 border border-rose-200 rounded-2xl p-6 text-center space-y-3">
          <p className="text-sm font-bold text-rose-800">{errorCarga}</p>
          <button
            type="button"
            onClick={cargarPedidos}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-rose-700 hover:bg-rose-800 text-white text-xs font-bold cursor-pointer"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            Reintentar
          </button>
        </div>
      ) : cargando ? (
        <div className="space-y-3">
          {[1, 2].map((n) => (
            <div key={n} className="bg-white rounded-2xl border border-tierra-200 p-5 animate-pulse space-y-3">
              <div className="h-5 bg-tierra-100 rounded-lg w-1/3" />
              <div className="h-4 bg-tierra-100 rounded-lg w-2/3" />
            </div>
          ))}
        </div>
      ) : pedidosFiltrados.length === 0 ? (
        <div className="bg-white rounded-2xl border border-dashed border-slate-300 p-12 text-center">
          <p className="text-slate-700 font-bold">
            {filtroEstado === 'todos'
              ? 'Aún no tienes pedidos registrados en esta cuenta.'
              : 'No hay pedidos en este estado.'}
          </p>
          <p className="text-sm text-slate-500 mt-1">
            Acepta o recibe adjudicaciones en Solicitudes para ver tu trazabilidad aquí.
          </p>
          <Link
            to="/solicitudes"
            className="mt-4 inline-flex items-center gap-1.5 bg-agro-700 hover:bg-agro-800 text-white text-xs font-bold px-4 py-2.5 rounded-xl"
          >
            Ir a Solicitudes y Match <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>
      ) : (
        <div className="space-y-4">
          {pedidosFiltrados.map((ped) => {
            const estadoMeta = ESTADOS_PEDIDO[ped.estado] || { label: ped.estado, variant: 'gray' };
            const transiciones = obtenerTransicionesPedido(ped.estado, userData?.rol);
            const whatsappUrl = obtenerWhatsappContraparte(ped);
            const unidad = ped.unidad || 'uds';

            return (
              <article
                key={ped.id}
                className="bg-white rounded-2xl shadow-card border border-tierra-200 p-5 space-y-4"
              >
                <div className="flex flex-wrap items-start justify-between gap-4">
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <h2 className="text-lg font-extrabold text-slate-900">{ped.productoNombre}</h2>
                      <Badge variant={estadoMeta.variant}>{estadoMeta.label}</Badge>
                      <span className="text-[11px] font-mono text-slate-400">#{ped.id}</span>
                    </div>
                    <p className="text-xs sm:text-sm text-slate-600">
                      Productor: <strong className="text-slate-900">{ped.agricultorNombre}</strong> · Comprador:{' '}
                      <strong className="text-slate-900">{ped.compradorNombre}</strong>
                      {ped.fecha && <span className="text-slate-400"> · {ped.fecha}</span>}
                    </p>
                    {estadoMeta.descripcion && (
                      <p className="text-xs text-slate-500">{estadoMeta.descripcion}</p>
                    )}
                  </div>

                  <div className="text-left sm:text-right">
                    <p className="text-xl font-extrabold text-agro-700 tabular-nums">{formatDOP(ped.total)}</p>
                    <p className="text-xs text-slate-500 tabular-nums">
                      {ped.cantidad} {unidad} × {formatDOP(ped.precioUnitario)}
                    </p>
                  </div>
                </div>

                {/* Actions Row */}
                <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-tierra-100">
                  <div className="flex flex-wrap items-center gap-2">
                    {transiciones.map((sigEstado) => {
                      const esCancelar = sigEstado === 'cancelado';
                      return (
                        <button
                          key={sigEstado}
                          type="button"
                          disabled={actualizandoId === ped.id}
                          onClick={() => handleCambiarEstado(ped, sigEstado)}
                          className={`inline-flex items-center gap-1.5 text-xs font-bold px-3.5 py-2 rounded-xl transition-colors cursor-pointer disabled:opacity-60 ${
                            esCancelar
                              ? 'border border-rose-200 text-rose-700 hover:bg-rose-50'
                              : 'bg-agro-700 hover:bg-agro-800 text-white'
                          }`}
                        >
                          {esCancelar ? (
                            <Ban className="w-3.5 h-3.5" />
                          ) : sigEstado === 'en_transito' ? (
                            <Truck className="w-3.5 h-3.5" />
                          ) : (
                            <CheckCircle2 className="w-3.5 h-3.5" />
                          )}
                          {LABEL_ACCION[sigEstado] || sigEstado}
                        </button>
                      );
                    })}
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    {userData?.rol === 'comprador' && (
                      <button
                        type="button"
                        onClick={() => handleRepetirPedido(ped)}
                        className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-agro-50 hover:bg-agro-100 border border-agro-200 text-agro-900 text-xs font-bold transition-colors cursor-pointer"
                      >
                        <RotateCw className="w-3.5 h-3.5" />
                        Repetir pedido
                      </button>
                    )}
                    {whatsappUrl && (
                      <a
                        href={whatsappUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold transition-colors"
                      >
                        <MessageCircle className="w-3.5 h-3.5" />
                        Coordinar por WhatsApp
                      </a>
                    )}
                    <button
                      type="button"
                      onClick={() => setReciboPedido(ped)}
                      className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-slate-200 hover:border-agro-500 text-slate-700 hover:text-agro-800 text-xs font-bold transition-colors cursor-pointer"
                    >
                      <FileText className="w-3.5 h-3.5" />
                      Comprobante
                    </button>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {/* Printable Order Receipt Dialog */}
      <dialog
        ref={reciboRef}
        aria-labelledby={reciboTituloId}
        {...{ closedby: 'any' }}
        onClose={() => setReciboPedido(null)}
        onPointerDown={(e) => {
          if (!soportaClosedBy && reciboRef.current) {
            pressedOutsideRef.current = esClickFuera(e, reciboRef.current);
          }
        }}
        onPointerUp={(e) => {
          if (!soportaClosedBy && reciboRef.current && pressedOutsideRef.current && esClickFuera(e, reciboRef.current)) {
            setReciboPedido(null);
          }
          pressedOutsideRef.current = false;
        }}
        className="w-full max-w-md rounded-2xl bg-white text-slate-900 border border-tierra-200 shadow-2xl p-6 m-auto"
      >
        {reciboPedido && (
          <div className="space-y-4">
            <div className="flex items-start justify-between gap-2 border-b border-tierra-100 pb-3">
              <div>
                <p className="text-[11px] font-bold uppercase tracking-wider text-agro-700">AgroConecta RD</p>
                <h1 id={reciboTituloId} className="text-lg font-extrabold text-slate-900">
                  Comprobante de Pedido
                </h1>
                <p className="text-xs font-mono text-slate-500">ID: {reciboPedido.id}</p>
              </div>
              <button
                type="button"
                onClick={() => setReciboPedido(null)}
                aria-label="Cerrar comprobante"
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-tierra-100 cursor-pointer print:hidden"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <dl className="space-y-2 text-sm">
              <div className="flex justify-between gap-4">
                <dt className="text-slate-500">Producto</dt>
                <dd className="font-bold text-slate-900 text-right">{reciboPedido.productoNombre}</dd>
              </div>
              <div className="flex justify-between gap-4">
                <dt className="text-slate-500">Productor</dt>
                <dd className="font-semibold text-slate-800 text-right">{reciboPedido.agricultorNombre}</dd>
              </div>
              <div className="flex justify-between gap-4">
                <dt className="text-slate-500">Comprador</dt>
                <dd className="font-semibold text-slate-800 text-right">{reciboPedido.compradorNombre}</dd>
              </div>
              <div className="flex justify-between gap-4">
                <dt className="text-slate-500">Cantidad</dt>
                <dd className="font-semibold tabular-nums">
                  {reciboPedido.cantidad} {reciboPedido.unidad || 'uds'}
                </dd>
              </div>
              <div className="flex justify-between gap-4">
                <dt className="text-slate-500">Precio unitario</dt>
                <dd className="font-semibold tabular-nums">{formatDOP(reciboPedido.precioUnitario)}</dd>
              </div>
              <div className="flex justify-between gap-4 pt-2 border-t border-tierra-200 text-base">
                <dt className="font-bold text-slate-900">Total (RD$)</dt>
                <dd className="font-extrabold text-agro-700 tabular-nums">{formatDOP(reciboPedido.total)}</dd>
              </div>
            </dl>

            <div className="flex justify-end gap-2 pt-3 border-t border-tierra-100 print:hidden">
              <button
                type="button"
                onClick={() => setReciboPedido(null)}
                className="px-4 py-2 rounded-xl border border-slate-300 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
              >
                Cerrar
              </button>
              <button
                type="button"
                onClick={() => window.print()}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-agro-700 hover:bg-agro-800 text-white text-xs font-bold cursor-pointer"
              >
                <Printer className="w-3.5 h-3.5" />
                Imprimir / PDF
              </button>
            </div>
          </div>
        )}
      </dialog>
    </div>
  );
}
