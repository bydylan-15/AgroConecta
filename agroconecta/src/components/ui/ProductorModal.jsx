import { useEffect, useId, useMemo, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { formatDOP } from '../../utils/formatters';
import { buildWhatsAppUrl } from '../../utils/constants';
import Badge from './Badge';
import {
  X,
  Star,
  MapPin,
  ShieldCheck,
  Award,
  MessageCircle,
  Package,
  ArrowUpRight,
  Tractor,
} from 'lucide-react';

function esClickFuera(e, dialog) {
  const r = dialog.getBoundingClientRect();
  return e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom;
}

export default function ProductorModal({
  abierto,
  onCerrar,
  productorId,
  productorNombre,
  productos = [],
  resenas = [],
  reputacion = null,
}) {
  const { userData } = useAuth();
  const navigate = useNavigate();
  const dialogRef = useRef(null);
  const pressedOutsideRef = useRef(false);
  const tituloId = useId();

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (abierto && !dialog.open) dialog.showModal();
    if (!abierto && dialog.open) dialog.close();
  }, [abierto]);

  const lotesProductor = useMemo(
    () => productos.filter((p) => p.agricultorId === productorId && Number(p.cantidad) > 0),
    [productos, productorId]
  );

  const resenasProductor = useMemo(
    () => resenas.filter((r) => r.agricultorId === productorId),
    [resenas, productorId]
  );

  const telefono = lotesProductor[0]?.agricultorTelefono || '';
  const ubicacion = reputacion?.ubicacion || lotesProductor[0]?.ubicacion || 'República Dominicana';
  const whatsappUrl = telefono
    ? buildWhatsAppUrl(
        telefono,
        `Hola ${productorNombre}, vi tu perfil de productor en AgroConecta RD y me gustaría consultar por tus cosechas disponibles.`
      )
    : '';

  const soportaClosedBy = typeof HTMLDialogElement !== 'undefined' && 'closedBy' in HTMLDialogElement.prototype;

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby={tituloId}
      {...{ closedby: 'any' }}
      onClose={onCerrar}
      onPointerDown={(e) => {
        if (!soportaClosedBy && dialogRef.current) {
          pressedOutsideRef.current = esClickFuera(e, dialogRef.current);
        }
      }}
      onPointerUp={(e) => {
        if (
          !soportaClosedBy &&
          dialogRef.current &&
          pressedOutsideRef.current &&
          esClickFuera(e, dialogRef.current)
        ) {
          onCerrar();
        }
        pressedOutsideRef.current = false;
      }}
      className="w-full max-w-xl rounded-2xl bg-white text-slate-900 border border-tierra-200 shadow-2xl p-0 m-auto max-h-[88vh] overflow-y-auto"
    >
      <div className="p-6 space-y-5">
        {/* Header */}
        <div className="flex items-start justify-between gap-3 border-b border-tierra-100 pb-4">
          <div className="flex items-start gap-3 min-w-0">
            <div className="w-12 h-12 rounded-2xl bg-agro-700 text-white flex items-center justify-center shrink-0 shadow-sm">
              <Tractor className="w-6 h-6" />
            </div>
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-1.5">
                <Badge variant="green">
                  <ShieldCheck className="w-3 h-3" /> Productor verificado RD
                </Badge>
                {reputacion?.destacado && (
                  <Badge variant="yellow">
                    <Award className="w-3 h-3" /> Destacado
                  </Badge>
                )}
              </div>
              <h1 id={tituloId} className="text-xl font-extrabold text-slate-900 mt-1 truncate">
                {productorNombre || reputacion?.agricultorNombre || 'Productor'}
              </h1>
              <p className="text-xs text-slate-500 inline-flex items-center gap-1 mt-0.5">
                <MapPin className="w-3.5 h-3.5 text-agro-600" />
                {ubicacion} · {lotesProductor.length} lote(s) con stock
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onCerrar}
            aria-label="Cerrar perfil del productor"
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-tierra-100 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Reputation Summary */}
        <div className="p-4 rounded-2xl bg-tierra-50 border border-tierra-200/80 grid grid-cols-1 sm:grid-cols-12 gap-4 items-center">
          <div className="sm:col-span-4 text-center sm:border-r border-tierra-200 sm:pr-3">
            <p className="text-3xl font-extrabold text-slate-900 tabular-nums inline-flex items-center gap-1">
              {reputacion?.totalResenas > 0 ? reputacion.promedioGeneral.toFixed(1) : '—'}
              <Star className="w-6 h-6 fill-amber-400 text-amber-500" />
            </p>
            <p className="text-xs text-slate-500 mt-0.5">
              {reputacion?.totalResenas || 0} reseña(s) de compradores
            </p>
          </div>

          <div className="sm:col-span-8 space-y-2">
            {[
              { label: 'Frescura', val: reputacion?.promedioFrescura || 0, color: 'bg-emerald-600' },
              { label: 'Puntualidad', val: reputacion?.promedioPuntualidad || 0, color: 'bg-sky-600' },
              { label: 'Cumplimiento', val: reputacion?.promedioCumplimiento || 0, color: 'bg-amber-500' },
            ].map((m) => (
              <div key={m.label}>
                <div className="flex justify-between text-[11px] font-semibold text-slate-600 mb-0.5">
                  <span>{m.label}</span>
                  <span className="tabular-nums text-slate-900">{m.val ? `${m.val.toFixed(1)}/5` : 'Sin datos'}</span>
                </div>
                <div className="h-1.5 rounded-full bg-white overflow-hidden border border-tierra-200/70">
                  <div
                    className={`h-full rounded-full ${m.color}`}
                    style={{ width: `${Math.round((m.val / 5) * 100)}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Direct Contact */}
        {whatsappUrl && (
          <div className="flex items-center justify-between gap-3 px-4 py-3 rounded-xl bg-emerald-50 border border-emerald-200">
            <div className="text-xs text-emerald-900">
              <p className="font-bold">Contacto directo sin intermediarios</p>
              <p className="text-emerald-800/80">Tel: {telefono}</p>
            </div>
            <a
              href={whatsappUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold shrink-0"
            >
              <MessageCircle className="w-3.5 h-3.5" />
              WhatsApp
            </a>
          </div>
        )}

        {/* Active Lots */}
        <div className="space-y-2.5">
          <h2 className="text-sm font-extrabold text-slate-900 flex items-center gap-1.5">
            <Package className="w-4 h-4 text-agro-700" />
            Lotes activos de esta finca ({lotesProductor.length})
          </h2>
          {lotesProductor.length === 0 ? (
            <p className="text-xs text-slate-500 bg-tierra-50 rounded-xl p-3">
              No tiene lotes con inventario disponible en este momento.
            </p>
          ) : (
            <div className="space-y-2">
              {lotesProductor.map((lote) => (
                <div
                  key={lote.id}
                  className="p-3 rounded-xl border border-tierra-200 flex flex-wrap items-center justify-between gap-2 bg-white"
                >
                  <div>
                    <p className="text-sm font-bold text-slate-900">
                      {lote.nombre}{' '}
                      <span className="text-xs font-semibold text-slate-500">
                        ({lote.cantidad} {lote.unidad})
                      </span>
                    </p>
                    <p className="text-xs text-agro-700 font-bold tabular-nums">
                      {formatDOP(lote.precio)}/{lote.unidad} · Vence {lote.fechaLimite}
                    </p>
                  </div>
                  {userData?.rol === 'comprador' && (
                    <button
                      type="button"
                      onClick={() => {
                        onCerrar();
                        navigate('/solicitudes', {
                          state: {
                            prellenar: {
                              productoRequerido: lote.nombre,
                              cantidadRequerida: Math.min(100, Number(lote.cantidad)),
                              unidad: lote.unidad || 'kg',
                              presupuestoMax: Math.round(Number(lote.precio) * 1.05),
                              ubicacion: lote.ubicacion,
                            },
                          },
                        });
                      }}
                      className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-agro-700 hover:bg-agro-800 text-white text-xs font-bold cursor-pointer"
                    >
                      Solicitar
                      <ArrowUpRight className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Recent Reviews */}
        <div className="space-y-2.5">
          <h2 className="text-sm font-extrabold text-slate-900">
            Reseñas de compradores ({resenasProductor.length})
          </h2>
          {resenasProductor.length === 0 ? (
            <p className="text-xs text-slate-500 bg-tierra-50 rounded-xl p-3">
              Aún no tiene reseñas registradas.
            </p>
          ) : (
            <div className="space-y-2">
              {resenasProductor.slice(0, 4).map((r) => (
                <div key={r.id} className="p-3 rounded-xl bg-tierra-50 border border-tierra-200/80 space-y-1">
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <span className="font-bold text-slate-900">{r.compradorNombre}</span>
                    <span className="inline-flex items-center gap-0.5 font-bold text-amber-700 tabular-nums">
                      <Star className="w-3 h-3 fill-amber-400 text-amber-500" />
                      {r.calificacion}/5
                    </span>
                  </div>
                  <p className="text-xs text-slate-600 leading-relaxed">“{r.comentario}”</p>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </dialog>
  );
}
