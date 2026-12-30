import { useCallback, useEffect, useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { obtenerProductos } from '../services/productosService';
import { obtenerPedidos } from '../services/comercioService';
import { obtenerResenas } from '../services/resenasService';
import { calcularDiasRestantes, formatDOP } from '../utils/formatters';
import { normalizarTexto } from '../utils/constants';
import Badge from '../components/ui/Badge';
import {
  AlertTriangle,
  Thermometer,
  Droplets,
  TrendingUp,
  Package,
  PackageCheck,
  DollarSign,
  RefreshCw,
  Star,
} from 'lucide-react';
import { Chart as ChartJS, CategoryScale, LinearScale, BarElement, Title, Tooltip, Legend } from 'chart.js';
import { Bar } from 'react-chartjs-2';

ChartJS.register(CategoryScale, LinearScale, BarElement, Title, Tooltip, Legend);

const SENSORES_BASE = [
  { lote: 'Almacén Constanza — Lote Tomates', temp: 14.2, humedad: 86, rango: '12–16 °C · Óptimo' },
  { lote: 'Centro Acopio San Cristóbal — Víveres', temp: 21.5, humedad: 74, rango: '18–23 °C · Estable' },
  { lote: 'Cámara Fría La Vega — Hortalizas', temp: 11.8, humedad: 89, rango: '10–14 °C · Óptimo' },
];

export default function Dashboard() {
  const { userData } = useAuth();
  const [productos, setProductos] = useState([]);
  const [pedidos, setPedidos] = useState([]);
  const [resenasRecibidas, setResenasRecibidas] = useState([]);
  const [cargando, setCargando] = useState(true);
  const [errorCarga, setErrorCarga] = useState('');
  const [sensores, setSensores] = useState(SENSORES_BASE);
  const [ultimaLectura, setUltimaLectura] = useState(() =>
    new Date().toLocaleTimeString('es-DO', { hour: '2-digit', minute: '2-digit', second: '2-digit' })
  );

  const cargarDatos = useCallback(async () => {
    setCargando(true);
    setErrorCarga('');
    try {
      const [prods, peds, resenas] = await Promise.all([
        obtenerProductos(),
        obtenerPedidos(userData?.uid ? { uid: userData.uid, rol: userData.rol } : {}),
        obtenerResenas(),
      ]);
      setProductos(prods);
      setPedidos(peds);
      setResenasRecibidas(resenas.filter((r) => r.agricultorId === userData?.uid));
    } catch (err) {
      setErrorCarga(err?.message || 'No se pudieron cargar los indicadores del panel.');
    } finally {
      setCargando(false);
    }
  }, [userData]);

  useEffect(() => {
    let activo = true;
    Promise.all([
      obtenerProductos(),
      obtenerPedidos(userData?.uid ? { uid: userData.uid, rol: userData.rol } : {}),
      obtenerResenas(),
    ])
      .then(([prods, peds, resenas]) => {
        if (!activo) return;
        setProductos(prods);
        setPedidos(peds);
        setResenasRecibidas(resenas.filter((r) => r.agricultorId === userData?.uid));
        setErrorCarga('');
      })
      .catch((err) => {
        if (activo) setErrorCarga(err?.message || 'No se pudieron cargar los indicadores del panel.');
      })
      .finally(() => {
        if (activo) setCargando(false);
      });
    return () => {
      activo = false;
    };
  }, [userData]);

  const simularLectura = () => {
    setSensores((prev) =>
      prev.map((s) => {
        const deltaT = Number(((Math.random() - 0.5) * 0.8).toFixed(1));
        const deltaH = Math.round((Math.random() - 0.5) * 4);
        return {
          ...s,
          temp: Number((s.temp + deltaT).toFixed(1)),
          humedad: Math.min(95, Math.max(65, s.humedad + deltaH)),
        };
      })
    );
    setUltimaLectura(
      new Date().toLocaleTimeString('es-DO', { hour: '2-digit', minute: '2-digit', second: '2-digit' })
    );
  };

  const alertasUrgentes = productos.filter((p) => {
    const dias = calcularDiasRestantes(p.fechaLimite);
    return dias >= 0 && dias <= 3 && Number(p.cantidad) > 0;
  });
  const lotesVencidos = productos.filter((p) => calcularDiasRestantes(p.fechaLimite) < 0 && Number(p.cantidad) > 0);

  // Agrupación normalizada (sin distinguir mayúsculas ni tildes) y separada por unidad
  const gruposMap = new Map();
  productos.forEach((p) => {
    const unidad = (p.unidad || 'ud').trim().toLowerCase();
    const clave = `${normalizarTexto(p.nombre)}::${unidad}`;
    if (!gruposMap.has(clave)) {
      gruposMap.set(clave, {
        label: `${p.nombre.trim()} (${unidad})`,
        precios: [],
      });
    }
    gruposMap.get(clave).precios.push(Number(p.precio));
  });

  const gruposLista = Array.from(gruposMap.values());
  const chartData = {
    labels: gruposLista.length
      ? gruposLista.map((g) => {
          const base = g.label.replace(/\s*\([^)]+\)$/, '');
          const unidadMatch = g.label.match(/\(([^)]+)\)$/);
          return unidadMatch ? [base, `(${unidadMatch[1]})`] : base;
        })
      : [
          ['Tomates Barceló', '(kg)'],
          ['Plátano Barahonero', '(unidad)'],
          ['Cebolla Roja', '(kg)'],
        ],
    datasets: [
      {
        label: 'Mínimo (RD$)',
        data: gruposLista.length ? gruposLista.map((g) => Math.min(...g.precios)) : [42, 22, 48],
        backgroundColor: '#16a34a',
        borderRadius: 6,
      },
      {
        label: 'Promedio (RD$)',
        data: gruposLista.length
          ? gruposLista.map((g) => Math.round(g.precios.reduce((a, b) => a + b, 0) / g.precios.length))
          : [45, 22, 51],
        backgroundColor: '#0284c7',
        borderRadius: 6,
      },
      {
        label: 'Máximo (RD$)',
        data: gruposLista.length ? gruposLista.map((g) => Math.max(...g.precios)) : [47, 22, 54],
        backgroundColor: '#d97706',
        borderRadius: 6,
      },
    ],
  };

  const chartOptions = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: {
        position: 'bottom',
        labels: { boxWidth: 10, padding: 12, font: { family: 'Plus Jakarta Sans', size: 11 } },
      },
      tooltip: {
        callbacks: {
          label: (ctx) => ` ${ctx.dataset.label}: RD$ ${ctx.parsed.y}`,
        },
      },
    },
    scales: {
      y: {
        beginAtZero: true,
        grid: { color: '#efede6' },
        ticks: {
          font: { size: 11 },
          callback: (v) => `RD$${v}`,
        },
      },
      x: {
        grid: { display: false },
        ticks: {
          autoSkip: false,
          maxRotation: 25,
          minRotation: 0,
          font: { size: 10 },
        },
      },
    },
  };

  const pedidosActivos = pedidos.filter((p) => p.estado !== 'cancelado');
  const volumenComercializado = pedidosActivos.reduce((acc, p) => acc + Number(p.total || 0), 0);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-7 space-y-6">
      <div className="bg-white/90 backdrop-blur-md border border-tierra-200/80 rounded-2xl p-5 sm:p-6 shadow-card">
        <p className="text-xs font-bold uppercase tracking-wider text-agro-700 mb-1">Inteligencia Comercial</p>
        <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">
          Panel de Análisis, Alertas y Monitoreo
        </h1>
        <p className="text-sm text-slate-600 mt-1">
          Indicadores internos registrados en AgroConecta RD y simulación postcosecha para demostración.
        </p>
      </div>

      {errorCarga && (
        <div role="alert" className="bg-rose-50 border border-rose-200 rounded-2xl p-5 flex items-center justify-between gap-3">
          <p className="text-sm font-bold text-rose-800">{errorCarga}</p>
          <button
            type="button"
            onClick={cargarDatos}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-rose-700 hover:bg-rose-800 text-white text-xs font-bold cursor-pointer"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            Reintentar
          </button>
        </div>
      )}

      {/* KPI Row */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white p-5 rounded-2xl border border-tierra-200 shadow-card flex items-start justify-between">
          <div>
            <p className="text-xs font-semibold text-slate-500 uppercase">Lotes publicados</p>
            <p className="text-3xl font-extrabold text-slate-900 tabular-nums mt-1">
              {cargando ? '—' : productos.length}
            </p>
          </div>
          <div className="p-2.5 rounded-xl bg-agro-50 text-agro-700"><Package className="w-5 h-5" /></div>
        </div>
        <div className="bg-white p-5 rounded-2xl border border-tierra-200 shadow-card flex items-start justify-between">
          <div>
            <p className="text-xs font-semibold text-slate-500 uppercase">Tus pedidos activos</p>
            <p className="text-3xl font-extrabold text-agro-700 tabular-nums mt-1">
              {cargando ? '—' : pedidosActivos.length}
            </p>
          </div>
          <div className="p-2.5 rounded-xl bg-emerald-50 text-emerald-700"><PackageCheck className="w-5 h-5" /></div>
        </div>
        <div className="bg-white p-5 rounded-2xl border border-tierra-200 shadow-card flex items-start justify-between">
          <div>
            <p className="text-xs font-semibold text-slate-500 uppercase">Tu volumen transado</p>
            <p className="text-2xl font-extrabold text-slate-900 tabular-nums mt-1.5">
              {cargando ? '—' : formatDOP(volumenComercializado)}
            </p>
          </div>
          <div className="p-2.5 rounded-xl bg-amber-50 text-amber-700"><DollarSign className="w-5 h-5" /></div>
        </div>
        <div className="bg-white p-5 rounded-2xl border border-tierra-200 shadow-card flex items-start justify-between">
          <div>
            <p className="text-xs font-semibold text-slate-500 uppercase">Alertas ≤ 3 días</p>
            <p className="text-3xl font-extrabold text-rose-600 tabular-nums mt-1">
              {cargando ? '—' : alertasUrgentes.length}
            </p>
          </div>
          <div className="p-2.5 rounded-xl bg-rose-50 text-rose-600"><AlertTriangle className="w-5 h-5" /></div>
        </div>
      </div>

      {/* Alerts + Chart.js Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-5 bg-white p-6 rounded-2xl border border-tierra-200 shadow-card flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between gap-2 mb-2">
              <h2 className="font-extrabold text-base text-slate-900 flex items-center gap-2">
                <AlertTriangle className="w-5 h-5 text-rose-500 shrink-0" />
                Alertas de Prioridad Comercial (≤ 3 días)
              </h2>
              <Badge variant="red">{alertasUrgentes.length} activas</Badge>
            </div>
            <p className="text-xs text-slate-500 mb-4 leading-relaxed">
              Prioridad operativa basada en fechas límite declaradas por el agricultor. No constituye certificación
              sanitaria ni evaluación de inocuidad alimentaria.
            </p>

            <div className="space-y-3">
              {alertasUrgentes.length === 0 ? (
                <p className="text-sm text-slate-500 text-center py-6 bg-tierra-50 rounded-xl">
                  No hay lotes con vencimiento inmediato.
                </p>
              ) : (
                alertasUrgentes.map((item) => {
                  const dias = calcularDiasRestantes(item.fechaLimite);
                  return (
                    <div
                      key={item.id}
                      className="p-3.5 rounded-xl bg-rose-50/80 border border-rose-200 flex items-center justify-between gap-3"
                    >
                      <div className="min-w-0">
                        <p className="font-bold text-sm text-rose-950 truncate">
                          {item.nombre}{' '}
                          <span className="font-semibold text-rose-700 tabular-nums">
                            ({item.cantidad} {item.unidad})
                          </span>
                        </p>
                        <p className="text-xs text-rose-700/90 mt-0.5 truncate">
                          {item.agricultorNombre} · {item.ubicacion} · {formatDOP(item.precio)}/{item.unidad}
                        </p>
                      </div>
                      <Badge variant="red" className="shrink-0">
                        {dias === 0 ? 'Vence hoy' : `En ${dias} día(s)`}
                      </Badge>
                    </div>
                  );
                })
              )}

              {lotesVencidos.length > 0 && (
                <div className="pt-2 border-t border-tierra-100">
                  <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500 mb-2">
                    Lotes vencidos ({lotesVencidos.length}) — requieren retiro o actualización
                  </p>
                  <div className="space-y-2">
                    {lotesVencidos.map((item) => (
                      <div
                        key={item.id}
                        className="p-2.5 rounded-xl bg-stone-100 border border-stone-200 flex items-center justify-between gap-2 text-xs"
                      >
                        <span className="font-semibold text-slate-700 truncate">
                          {item.nombre} ({item.agricultorNombre})
                        </span>
                        <Badge variant="gray">Vencido</Badge>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>

        <div className="lg:col-span-7 bg-white p-6 rounded-2xl border border-tierra-200 shadow-card">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-1">
            <h2 className="font-extrabold text-base text-slate-900 flex items-center gap-2">
              <TrendingUp className="w-5 h-5 text-agro-600" />
              Análisis de Precios en AgroConecta (RD$)
            </h2>
            <Badge variant="blue">Agrupado por producto y unidad</Badge>
          </div>
          <p className="text-xs text-slate-500 mb-4">
            Valores mínimo, promedio y máximo calculados a partir de publicaciones activas (normalizados sin tildes y
            separados por unidad).
          </p>
          <div className="relative h-72 sm:h-80 w-full">
            <Bar data={chartData} options={chartOptions} />
          </div>
        </div>
      </div>

      {/* Simulated Storage Monitoring */}
      <div className="bg-white p-6 rounded-2xl border border-tierra-200 shadow-card">
        <div className="flex flex-wrap items-center justify-between gap-3 mb-5">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="font-extrabold text-base text-slate-900">Monitoreo de Almacenamiento</h2>
              <Badge variant="yellow">Datos simulados de demostración</Badge>
            </div>
            <p className="text-xs text-slate-500 mt-1">
              Lecturas ambientales simuladas (sin hardware físico en esta versión) · Última actualización: {ultimaLectura}
            </p>
          </div>

          <button
            type="button"
            onClick={simularLectura}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-tierra-200 bg-tierra-50 hover:bg-agro-50 hover:border-agro-300 text-xs font-bold text-slate-700 hover:text-agro-900 transition-colors cursor-pointer"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            Simular nueva lectura
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {sensores.map((s, i) => (
            <div key={i} className="p-4 rounded-2xl bg-tierra-50/80 border border-tierra-200 space-y-3">
              <div className="flex items-start justify-between gap-2">
                <p className="font-bold text-sm text-slate-900 leading-snug">{s.lote}</p>
                <Badge variant="gray">Simulado</Badge>
              </div>
              <div className="grid grid-cols-2 gap-2.5">
                <div className="bg-white rounded-xl border border-tierra-200 p-2.5">
                  <span className="text-[11px] text-slate-500 block">Temperatura</span>
                  <span className="mt-0.5 inline-flex items-center gap-1 text-base font-extrabold text-sky-700 tabular-nums">
                    <Thermometer className="w-4 h-4" /> {s.temp} °C
                  </span>
                </div>
                <div className="bg-white rounded-xl border border-tierra-200 p-2.5">
                  <span className="text-[11px] text-slate-500 block">Humedad rel.</span>
                  <span className="mt-0.5 inline-flex items-center gap-1 text-base font-extrabold text-teal-700 tabular-nums">
                    <Droplets className="w-4 h-4" /> {s.humedad}%
                  </span>
                </div>
              </div>
              <p className="text-[11px] font-medium text-agro-800">{s.rango}</p>
            </div>
          ))}
        </div>
      </div>

      {/* Farmer Received Reviews Summary */}
      <div className="bg-white p-6 rounded-2xl border border-tierra-200 shadow-card space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="font-extrabold text-base text-slate-900 flex items-center gap-2">
              <Star className="w-5 h-5 fill-amber-400 text-amber-500" />
              Tu Reputación con Compradores
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Calificaciones reales que restaurantes y comercios dejan sobre tus entregas.
            </p>
          </div>
          <Badge variant="yellow">
            {resenasRecibidas.length > 0
              ? `${(
                  resenasRecibidas.reduce((acc, r) => acc + Number(r.calificacion || 0), 0) / resenasRecibidas.length
                ).toFixed(1)} ★ (${resenasRecibidas.length} reseñas)`
              : 'Sin reseñas aún'}
          </Badge>
        </div>

        {resenasRecibidas.length === 0 ? (
          <p className="text-sm text-slate-500 bg-tierra-50 rounded-xl p-4 text-center">
            Todavía no has recibido reseñas de compradores. Al completar pedidos aparecerán aquí.
          </p>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
            {resenasRecibidas.slice(0, 4).map((r) => (
              <div key={r.id} className="p-4 rounded-xl bg-tierra-50/80 border border-tierra-200 space-y-1.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-extrabold text-slate-900">{r.compradorNombre}</span>
                  <span className="inline-flex items-center gap-0.5 text-xs font-bold text-amber-700 tabular-nums">
                    <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-500" />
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
  );
}
