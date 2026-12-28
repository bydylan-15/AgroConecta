import { useMemo, useState } from 'react';
import {
  MAPA_RD_VIEWBOX,
  CONTORNOS_EXTERNOS_RD,
  PROVINCIAS_MAPA_RD,
  PINES_ZONAS_RD,
} from '../../data/mapaRDGeo';
import { COORDENADAS_RD } from '../../utils/distanciasRD';
import { normalizarTexto } from '../../utils/constants';
import { calcularDiasRestantes } from '../../utils/formatters';
import { MapPin, Flame, X, Compass } from 'lucide-react';

export default function MapaCosechasRD({ productos = [], zonaActiva = '', onSeleccionarZona }) {
  const [zonaHover, setZonaHover] = useState('');

  const { zonasActivas, porZonaKey, porProvId } = useMemo(() => {
    const mapaZona = new Map();

    productos.forEach((p) => {
      if (Number(p.cantidad) <= 0) return;
      const key = normalizarTexto(p.ubicacion);
      const pin = PINES_ZONAS_RD[key];
      if (!pin) return;

      const nombreDisplay = COORDENADAS_RD[key]?.nombre || p.ubicacion;
      if (!mapaZona.has(key)) {
        mapaZona.set(key, {
          key,
          nombre: nombreDisplay,
          x: pin.x,
          y: pin.y,
          provId: pin.provId,
          lotes: 0,
          urgentes: 0,
          rescate: 0,
          productosNombres: new Set(),
        });
      }
      const entry = mapaZona.get(key);
      entry.lotes += 1;
      entry.productosNombres.add(p.nombre);
      const dias = calcularDiasRestantes(p.fechaLimite);
      if (dias >= 0 && dias <= 3) entry.urgentes += 1;
      if (p.rescateActivo) entry.rescate += 1;
    });

    const lista = Array.from(mapaZona.values()).sort((a, b) => {
      const urgA = a.urgentes + a.rescate > 0 ? 1 : 0;
      const urgB = b.urgentes + b.rescate > 0 ? 1 : 0;
      if (urgB !== urgA) return urgB - urgA;
      return b.lotes - a.lotes;
    });

    const mapaProv = new Map();
    lista.forEach((z) => {
      const prev = mapaProv.get(z.provId);
      if (!prev) {
        mapaProv.set(z.provId, { ...z, zonas: [z] });
      } else {
        prev.lotes += z.lotes;
        prev.urgentes += z.urgentes;
        prev.rescate += z.rescate;
        prev.zonas.push(z);
      }
    });

    return { zonasActivas: lista, porZonaKey: mapaZona, porProvId: mapaProv };
  }, [productos]);

  const zonaActivaKey = normalizarTexto(zonaActiva);
  const zonaEnfocada = zonaHover ? porZonaKey.get(zonaHover) : zonaActivaKey ? porZonaKey.get(zonaActivaKey) : null;

  const toggleZona = (nombreZona, keyZona) => {
    onSeleccionarZona(zonaActivaKey === keyZona ? '' : nombreZona);
  };

  return (
    <div className="bg-white rounded-2xl border border-tierra-200 shadow-card p-5 space-y-4">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="text-sm sm:text-base font-extrabold text-slate-900 flex items-center gap-1.5">
            <MapPin className="w-4 h-4 text-agro-700" />
            Mapa de Cosechas Activas — República Dominicana
          </h2>
          <p className="text-xs text-slate-500">
            Haz clic en una provincia iluminada o en su zona lateral para filtrar los lotes disponibles al instante.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3 text-[11px] font-semibold text-slate-600">
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-emerald-600" /> Oferta activa
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-rose-600" /> Prioridad ≤ 3d / Rescate
          </span>
          {zonaActiva && (
            <button
              type="button"
              onClick={() => onSeleccionarZona('')}
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-agro-50 text-agro-800 border border-agro-200 hover:bg-agro-100 cursor-pointer"
            >
              Filtro: {zonaActiva}
              <X className="w-3 h-3" />
            </button>
          )}
        </div>
      </div>

      {/* Map + Active Zones Side Panel */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch">
        {/* Authentic Proportional Vector Map of Dominican Republic */}
        <div className="lg:col-span-8 relative rounded-2xl bg-gradient-to-br from-sky-50 via-sky-50/70 to-emerald-50/40 border border-tierra-200 overflow-hidden p-2 sm:p-3 flex items-center justify-center">
          {/* Top-right Compass & Sea Tag */}
          <div className="pointer-events-none absolute top-3 right-3 flex items-center gap-1.5 bg-white/85 backdrop-blur-xs border border-slate-200/80 rounded-lg px-2 py-1 text-[10px] font-bold text-slate-600 shadow-xs">
            <Compass className="w-3.5 h-3.5 text-agro-700" />
            <span>N · RD</span>
          </div>

          {/* Bottom-left Caribbean Sea label */}
          <span className="pointer-events-none hidden sm:block absolute bottom-3 left-3.5 text-[10px] font-semibold uppercase tracking-widest text-sky-700/50">
            Mar Caribe
          </span>

          {/* Bottom-right Scale indicator */}
          <div className="pointer-events-none hidden sm:flex absolute bottom-3 right-3.5 items-center gap-1.5 text-[10px] font-semibold text-slate-500">
            <span className="inline-block w-10 h-1.5 border-x border-b border-slate-400" />
            <span>~50 km</span>
          </div>

          <svg
            viewBox={MAPA_RD_VIEWBOX}
            preserveAspectRatio="xMidYMid meet"
            role="img"
            aria-label="Mapa interactivo de provincias de República Dominicana con cosechas disponibles"
            className="w-full h-auto max-h-[340px] select-none"
          >
            {/* 32 Individual Dominican Republic Provinces */}
            {PROVINCIAS_MAPA_RD.map((prov) => {
              const info = porProvId.get(prov.id);
              const tieneOferta = Boolean(info);
              const esUrgente = info && (info.urgentes > 0 || info.rescate > 0);
              const zonaPrincipal = info?.zonas?.[0] || null;
              const estaSeleccionada =
                Boolean(zonaActivaKey) &&
                (prov.zonas.includes(zonaActivaKey) || info?.zonas?.some((z) => z.key === zonaActivaKey));
              const estaHover =
                Boolean(zonaHover) &&
                (prov.zonas.includes(zonaHover) || info?.zonas?.some((z) => z.key === zonaHover));

              let fill = '#f8fafc';
              let stroke = '#cbd5e1';
              if (estaSeleccionada) {
                fill = esUrgente ? '#be123c' : '#14532d';
                stroke = '#ffffff';
              } else if (estaHover && tieneOferta) {
                fill = esUrgente ? '#fda4af' : '#86efac';
                stroke = esUrgente ? '#be123c' : '#15803d';
              } else if (tieneOferta) {
                fill = esUrgente ? '#ffe4e6' : '#dcfce7';
                stroke = esUrgente ? '#fb7185' : '#4ade80';
              }

              return (
                <path
                  key={prov.id}
                  d={prov.d}
                  fill={fill}
                  stroke={stroke}
                  strokeWidth={estaSeleccionada || estaHover ? 2.2 : 1.1}
                  strokeLinejoin="round"
                  className={tieneOferta ? 'cursor-pointer transition-colors duration-150' : 'transition-colors duration-150'}
                  onMouseEnter={() => {
                    if (zonaPrincipal) setZonaHover(zonaPrincipal.key);
                  }}
                  onMouseLeave={() => setZonaHover('')}
                  onClick={() => {
                    if (zonaPrincipal) toggleZona(zonaPrincipal.nombre, zonaPrincipal.key);
                  }}
                >
                  <title>
                    {prov.nombre}
                    {info ? ` — ${info.lotes} lote(s) activo(s)` : ' — Sin lotes activos'}
                  </title>
                </path>
              );
            })}

            {/* Crisp National Coastline & Islands Border (Mainland + Saona + Beata) */}
            {CONTORNOS_EXTERNOS_RD.map((d, idx) => (
              <path
                key={idx}
                d={d}
                fill="none"
                stroke="#166534"
                strokeWidth="2.4"
                strokeLinejoin="round"
                pointerEvents="none"
              />
            ))}

            {/* Clean Circular Numbered Pins (No overlapping text!) */}
            {zonasActivas.map((z) => {
              const seleccionada = zonaActivaKey === z.key;
              const hovered = zonaHover === z.key;
              const esUrgente = z.urgentes > 0 || z.rescate > 0;
              const r = seleccionada || hovered ? 18 : 15;
              const fillColor = seleccionada ? '#0f172a' : esUrgente ? '#e11d48' : '#15803d';

              return (
                <g
                  key={z.key}
                  transform={`translate(${z.x}, ${z.y})`}
                  role="button"
                  tabIndex={0}
                  aria-label={`${z.nombre}: ${z.lotes} lote(s) disponible(s)`}
                  aria-pressed={seleccionada}
                  onMouseEnter={() => setZonaHover(z.key)}
                  onMouseLeave={() => setZonaHover('')}
                  onClick={() => toggleZona(z.nombre, z.key)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      toggleZona(z.nombre, z.key);
                    }
                  }}
                  className="cursor-pointer focus:outline-none"
                >
                  {esUrgente && (
                    <circle
                      r={r + 8}
                      fill="#e11d48"
                      opacity="0.22"
                    />
                  )}
                  <circle
                    r={r}
                    fill={fillColor}
                    stroke="#ffffff"
                    strokeWidth="3"
                  />
                  <text
                    textAnchor="middle"
                    dominantBaseline="central"
                    fill="#ffffff"
                    fontSize="13"
                    fontWeight="800"
                    style={{ fontFamily: 'Plus Jakarta Sans, sans-serif' }}
                  >
                    {z.lotes}
                  </text>
                </g>
              );
            })}
          </svg>

          {/* Floating Info Pill for Hovered / Selected Zone (Zero overlap!) */}
          {zonaEnfocada && (
            <div className="pointer-events-none absolute top-3 left-3 bg-agro-950/95 text-white px-3 py-2 rounded-xl shadow-lg max-w-[260px] animate-fade-up">
              <p className="text-xs font-extrabold flex items-center gap-1.5">
                {zonaEnfocada.urgentes > 0 || zonaEnfocada.rescate > 0 ? (
                  <Flame className="w-3.5 h-3.5 text-amber-300 shrink-0" />
                ) : (
                  <MapPin className="w-3.5 h-3.5 text-agro-300 shrink-0" />
                )}
                <span>{zonaEnfocada.nombre}</span>
                <span className="ml-auto text-[11px] bg-white/15 px-1.5 py-0.5 rounded-md tabular-nums">
                  {zonaEnfocada.lotes} lote(s)
                </span>
              </p>
              <p className="text-[11px] text-agro-100/85 truncate mt-0.5">
                {Array.from(zonaEnfocada.productosNombres).join(', ')}
              </p>
            </div>
          )}
        </div>

        {/* Right Side Panel: Active Harvest Zones */}
        <div className="lg:col-span-4 rounded-2xl bg-tierra-50/70 border border-tierra-200 p-3.5 flex flex-col justify-between gap-3">
          <div className="space-y-2">
            <div className="flex items-center justify-between px-1">
              <h3 className="text-xs font-extrabold uppercase tracking-wider text-slate-600">
                Zonas con oferta ({zonasActivas.length})
              </h3>
              {zonaActiva && (
                <button
                  type="button"
                  onClick={() => onSeleccionarZona('')}
                  className="text-[11px] font-bold text-agro-700 hover:underline cursor-pointer"
                >
                  Ver todas
                </button>
              )}
            </div>

            {zonasActivas.length === 0 ? (
              <p className="text-xs text-slate-500 p-4 text-center bg-white rounded-xl border border-dashed border-tierra-200">
                No hay lotes con stock activo en este momento.
              </p>
            ) : (
              <div className="space-y-2 max-h-[260px] overflow-y-auto pr-0.5">
                {zonasActivas.map((z) => {
                  const seleccionada = zonaActivaKey === z.key;
                  const hovered = zonaHover === z.key;
                  const esUrgente = z.urgentes > 0 || z.rescate > 0;
                  return (
                    <button
                      key={z.key}
                      type="button"
                      onMouseEnter={() => setZonaHover(z.key)}
                      onMouseLeave={() => setZonaHover('')}
                      onClick={() => toggleZona(z.nombre, z.key)}
                      className={`w-full text-left p-3 rounded-xl border transition-all cursor-pointer flex items-start justify-between gap-2 ${
                        seleccionada
                          ? 'bg-agro-900 text-white border-agro-900 shadow-sm'
                          : hovered
                          ? 'bg-white border-agro-400 shadow-xs'
                          : 'bg-white border-tierra-200 hover:border-agro-300'
                      }`}
                    >
                      <div className="min-w-0">
                        <p className="text-xs font-extrabold flex items-center gap-1.5">
                          <span
                            className={`w-2 h-2 rounded-full shrink-0 ${
                              seleccionada ? 'bg-agro-300' : esUrgente ? 'bg-rose-500' : 'bg-emerald-600'
                            }`}
                          />
                          <span className="truncate">{z.nombre}</span>
                        </p>
                        <p
                          className={`text-[11px] truncate mt-0.5 ${
                            seleccionada ? 'text-agro-100/85' : 'text-slate-500'
                          }`}
                        >
                          {Array.from(z.productosNombres).join(' · ')}
                        </p>
                      </div>

                      <div className="shrink-0 text-right">
                        <span
                          className={`inline-flex items-center gap-1 text-[11px] font-extrabold px-2 py-0.5 rounded-full tabular-nums ${
                            seleccionada
                              ? 'bg-white/20 text-white'
                              : esUrgente
                              ? 'bg-rose-50 text-rose-700 border border-rose-200'
                              : 'bg-agro-50 text-agro-800 border border-agro-200'
                          }`}
                        >
                          {esUrgente && <Flame className="w-3 h-3" />}
                          {z.lotes}
                        </span>
                      </div>
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          <p className="text-[11px] text-slate-500 px-1 leading-relaxed">
            Mapa vectorial oficial de las 31 provincias y el Distrito Nacional · Sin dependencia de internet.
          </p>
        </div>
      </div>
    </div>
  );
}
