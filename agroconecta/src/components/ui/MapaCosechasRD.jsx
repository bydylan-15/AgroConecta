import { useMemo } from 'react';
import { COORDENADAS_RD } from '../../utils/distanciasRD';
import { normalizarTexto } from '../../utils/constants';
import { calcularDiasRestantes } from '../../utils/formatters';
import { MapPin, Flame, X } from 'lucide-react';

export default function MapaCosechasRD({ productos = [], zonaActiva = '', onSeleccionarZona }) {
  const puntos = useMemo(() => {
    const porZona = new Map();

    productos.forEach((p) => {
      if (Number(p.cantidad) <= 0) return;
      const key = normalizarTexto(p.ubicacion);
      const coord = COORDENADAS_RD[key];
      if (!coord) return;

      if (!porZona.has(key)) {
        porZona.set(key, {
          key,
          nombre: coord.nombre,
          x: coord.x,
          y: coord.y,
          lotes: 0,
          urgentes: 0,
          rescate: 0,
          productosNombres: new Set(),
        });
      }
      const entry = porZona.get(key);
      entry.lotes += 1;
      entry.productosNombres.add(p.nombre);
      const dias = calcularDiasRestantes(p.fechaLimite);
      if (dias >= 0 && dias <= 3) entry.urgentes += 1;
      if (p.rescateActivo) entry.rescate += 1;
    });

    return Array.from(porZona.values());
  }, [productos]);

  const zonaActivaKey = normalizarTexto(zonaActiva);

  return (
    <div className="bg-white rounded-2xl border border-tierra-200 shadow-card p-5 space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="text-sm font-extrabold text-slate-900 flex items-center gap-1.5">
            <MapPin className="w-4 h-4 text-agro-700" />
            Mapa de Cosechas Activas — República Dominicana
          </h2>
          <p className="text-xs text-slate-500">
            Haz clic en cualquier zona productora para filtrar los lotes disponibles al instante.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3 text-[11px] font-semibold text-slate-600">
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-agro-600" /> Oferta activa
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-rose-500" /> Prioridad ≤ 3d / Rescate
          </span>
          {zonaActiva && (
            <button
              type="button"
              onClick={() => onSeleccionarZona('')}
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-agro-50 text-agro-800 border border-agro-200 hover:bg-agro-100 cursor-pointer"
            >
              Zona: {zonaActiva}
              <X className="w-3 h-3" />
            </button>
          )}
        </div>
      </div>

      {/* Interactive Stylized Dominican Republic Map */}
      <div className="relative w-full h-56 sm:h-64 rounded-2xl bg-gradient-to-br from-sky-50 via-emerald-50/50 to-tierra-100 border border-tierra-200 overflow-hidden select-none">
        {/* Subtle grid + DR island silhouette */}
        <svg
          viewBox="0 0 100 100"
          preserveAspectRatio="none"
          aria-hidden="true"
          className="absolute inset-0 w-full h-full"
        >
          <defs>
            <pattern id="rd-grid" width="10" height="10" patternUnits="userSpaceOnUse">
              <path d="M 10 0 L 0 0 0 10" fill="none" stroke="#cbd5e1" strokeWidth="0.18" opacity="0.45" />
            </pattern>
          </defs>
          <rect width="100" height="100" fill="url(#rd-grid)" />
          {/* Stylized Dominican Republic territorial silhouette */}
          <path
            d="M 22 20 C 31 12, 47 10, 62 18 C 72 24, 80 35, 86 45 C 94 53, 96 63, 91 71 C 84 78, 73 75, 63 72 C 56 76, 48 80, 40 83 C 34 88, 28 84, 27 76 C 24 68, 20 56, 22 44 C 23 34, 18 26, 22 20 Z"
            fill="#dcfce7"
            stroke="#15803d"
            strokeWidth="0.7"
            opacity="0.85"
          />
          {/* Cordillera Central accent */}
          <path
            d="M 30 44 Q 44 38 56 50"
            fill="none"
            stroke="#86efac"
            strokeWidth="1.4"
            strokeLinecap="round"
            opacity="0.7"
          />
        </svg>

        {/* Province Pins */}
        {puntos.map((pt) => {
          const seleccionada = zonaActivaKey === pt.key;
          const esUrgente = pt.urgentes > 0 || pt.rescate > 0;
          const resumenProductos = Array.from(pt.productosNombres).slice(0, 2).join(', ');

          return (
            <button
              key={pt.key}
              type="button"
              onClick={() => onSeleccionarZona(seleccionada ? '' : pt.nombre)}
              style={{ left: `${pt.x}%`, top: `${pt.y}%` }}
              title={`${pt.nombre}: ${pt.lotes} lote(s) — ${resumenProductos}`}
              aria-pressed={seleccionada}
              className={`group absolute -translate-x-1/2 -translate-y-1/2 flex items-center gap-1 px-2 py-1 rounded-full text-[11px] font-bold shadow-md border transition-all cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-agro-600 ${
                seleccionada
                  ? 'bg-agro-950 text-white border-agro-400 scale-110 z-20'
                  : esUrgente
                  ? 'bg-rose-600 hover:bg-rose-700 text-white border-white z-10'
                  : 'bg-agro-700 hover:bg-agro-800 text-white border-white z-10'
              }`}
            >
              {esUrgente ? <Flame className="w-3 h-3 shrink-0" /> : <MapPin className="w-3 h-3 shrink-0" />}
              <span className="whitespace-nowrap">{pt.nombre}</span>
              <span className="px-1.5 py-0.2 rounded-full bg-white/20 text-[10px] tabular-nums">{pt.lotes}</span>
            </button>
          );
        })}

        {puntos.length === 0 && (
          <div className="absolute inset-0 flex items-center justify-center text-xs font-semibold text-slate-500">
            No hay lotes activos para ubicar en el mapa.
          </div>
        )}
      </div>
    </div>
  );
}
