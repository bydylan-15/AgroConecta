import { useEffect, useId, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import {
  ETIQUETAS_RESENA,
  calcularResumenProductores,
  crearResena,
  eliminarResena,
  obtenerResenas,
} from '../services/resenasService';
import { obtenerProductos } from '../services/productosService';
import { obtenerPedidos } from '../services/comercioService';
import Badge from '../components/ui/Badge';
import {
  Star,
  ShieldCheck,
  Award,
  MessageSquarePlus,
  MapPin,
  ArrowUpRight,
  Trash2,
  CheckCircle2,
  AlertCircle,
  X,
  RefreshCw,
  Users,
  Sparkles,
} from 'lucide-react';

function SelectorEstrellas({ label, valor, onChange, tamano = 'md' }) {
  const [hover, setHover] = useState(0);
  const iconClass = tamano === 'lg' ? 'w-6 h-6' : 'w-4 h-4';

  return (
    <div>
      <span className="block text-xs font-semibold text-slate-700 mb-1">
        {label}: <strong className="text-amber-600 tabular-nums">{valor}/5</strong>
      </span>
      <div className="inline-flex items-center gap-1" role="radiogroup" aria-label={label}>
        {[1, 2, 3, 4, 5].map((n) => {
          const activo = n <= (hover || valor);
          return (
            <button
              key={n}
              type="button"
              role="radio"
              aria-checked={valor === n}
              aria-label={`${n} de 5 estrellas para ${label}`}
              onMouseEnter={() => setHover(n)}
              onMouseLeave={() => setHover(0)}
              onClick={() => onChange(n)}
              className="p-0.5 rounded-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400 cursor-pointer transition-transform hover:scale-110"
            >
              <Star
                className={`${iconClass} ${
                  activo ? 'fill-amber-400 text-amber-500' : 'text-slate-300'
                }`}
              />
            </button>
          );
        })}
      </div>
    </div>
  );
}

export default function ResenasProductores() {
  const { userData } = useAuth();
  const navigate = useNavigate();

  const [resenas, setResenas] = useState([]);
  const [productos, setProductos] = useState([]);
  const [pedidos, setPedidos] = useState([]);
  const [cargando, setCargando] = useState(true);
  const [errorCarga, setErrorCarga] = useState('');

  const [mostrarForm, setMostrarForm] = useState(false);
  const [enviando, setEnviando] = useState(false);
  const [toast, setToast] = useState(null);

  const [filtroProductor, setFiltroProductor] = useState('todos');
  const [filtroMinEstrellas, setFiltroMinEstrellas] = useState(0);

  const [form, setForm] = useState({
    agricultorId: '',
    calificacion: 5,
    frescura: 5,
    puntualidad: 5,
    cumplimiento: 5,
    etiquetas: ['Excelente frescura'],
    comentario: '',
  });

  const productorSelectId = useId();
  const comentarioId = useId();

  const cargarTodo = async () => {
    setCargando(true);
    setErrorCarga('');
    try {
      const [listaRes, listaProd, listaPed] = await Promise.all([
        obtenerResenas(),
        obtenerProductos(),
        obtenerPedidos(userData?.uid ? { uid: userData.uid, rol: userData.rol } : {}),
      ]);
      setResenas(listaRes);
      setProductos(listaProd);
      setPedidos(listaPed);
    } catch (err) {
      setErrorCarga(err?.message || 'No se pudieron cargar las reseñas de productores.');
    } finally {
      setCargando(false);
    }
  };

  useEffect(() => {
    let activo = true;
    Promise.all([
      obtenerResenas(),
      obtenerProductos(),
      obtenerPedidos(userData?.uid ? { uid: userData.uid, rol: userData.rol } : {}),
    ])
      .then(([listaRes, listaProd, listaPed]) => {
        if (!activo) return;
        setResenas(listaRes);
        setProductos(listaProd);
        setPedidos(listaPed);
        setErrorCarga('');
      })
      .catch((err) => {
        if (activo) setErrorCarga(err?.message || 'No se pudieron cargar las reseñas de productores.');
      })
      .finally(() => {
        if (activo) setCargando(false);
      });
    return () => {
      activo = false;
    };
  }, [userData]);

  const { lista: productoresResumen } = useMemo(
    () => calcularResumenProductores(resenas, productos),
    [resenas, productos]
  );

  const metricasGlobales = useMemo(() => {
    const total = resenas.length;
    const promedioGeneral = total
      ? (resenas.reduce((acc, r) => acc + Number(r.calificacion || 0), 0) / total).toFixed(1)
      : '0.0';
    const verificadas = resenas.filter((r) => r.compraVerificada).length;
    const frescuraPct = total
      ? Math.round((resenas.reduce((acc, r) => acc + Number(r.frescura || r.calificacion || 0), 0) / (total * 5)) * 100)
      : 0;
    return {
      productoresCalificados: productoresResumen.filter((p) => p.totalResenas > 0).length,
      promedioGeneral,
      verificadas,
      frescuraPct,
    };
  }, [resenas, productoresResumen]);

  const resenasFiltradas = useMemo(() => {
    return resenas.filter((r) => {
      const matchProd = filtroProductor === 'todos' || r.agricultorId === filtroProductor;
      const matchStars = Number(r.calificacion) >= filtroMinEstrellas;
      return matchProd && matchStars;
    });
  }, [resenas, filtroProductor, filtroMinEstrellas]);

  const abrirFormConProductor = (agricultorId = '') => {
    setForm((prev) => ({
      ...prev,
      agricultorId: agricultorId || productoresResumen[0]?.agricultorId || '',
    }));
    setMostrarForm(true);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const toggleEtiqueta = (etq) => {
    setForm((prev) => {
      const existe = prev.etiquetas.includes(etq);
      if (existe) {
        return { ...prev, etiquetas: prev.etiquetas.filter((e) => e !== etq) };
      }
      if (prev.etiquetas.length >= 5) return prev;
      return { ...prev, etiquetas: [...prev.etiquetas, etq] };
    });
  };

  const pedidoConProductor = useMemo(() => {
    if (!form.agricultorId) return null;
    return pedidos.find((p) => p.agricultorId === form.agricultorId && p.estado !== 'cancelado') || null;
  }, [pedidos, form.agricultorId]);

  const handlePublicarResena = async (e) => {
    e.preventDefault();
    if (enviando) return;
    const productor = productoresResumen.find((p) => p.agricultorId === form.agricultorId);
    if (!productor) {
      setToast({ tipo: 'err', texto: 'Selecciona el productor que deseas calificar.' });
      return;
    }

    setEnviando(true);
    setToast(null);
    try {
      await crearResena({
        compradorId: userData.uid,
        compradorNombre: userData.nombre,
        agricultorId: productor.agricultorId,
        agricultorNombre: productor.agricultorNombre,
        pedidoId: pedidoConProductor?.id || '',
        calificacion: form.calificacion,
        frescura: form.frescura,
        puntualidad: form.puntualidad,
        cumplimiento: form.cumplimiento,
        etiquetas: form.etiquetas,
        comentario: form.comentario,
        compraVerificada: Boolean(pedidoConProductor),
      });
      setMostrarForm(false);
      setForm({
        agricultorId: '',
        calificacion: 5,
        frescura: 5,
        puntualidad: 5,
        cumplimiento: 5,
        etiquetas: ['Excelente frescura'],
        comentario: '',
      });
      setToast({
        tipo: 'ok',
        texto: `¡Gracias! Tu reseña para ${productor.agricultorNombre} ya está publicada.`,
      });
      await cargarTodo();
    } catch (err) {
      setToast({ tipo: 'err', texto: err?.message || 'No se pudo publicar la reseña.' });
    } finally {
      setEnviando(false);
    }
  };

  const handleEliminarResena = async (id) => {
    try {
      await eliminarResena(id, userData.uid);
      setToast({ tipo: 'ok', texto: 'Tu reseña fue eliminada.' });
      await cargarTodo();
    } catch (err) {
      setToast({ tipo: 'err', texto: err?.message || 'No se pudo eliminar la reseña.' });
    }
  };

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

      {/* Header */}
      <div className="bg-white/90 backdrop-blur-md border border-tierra-200/80 rounded-2xl p-5 sm:p-6 shadow-card flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs font-bold uppercase tracking-wider text-amber-700 mb-1">
            Confianza y Reputación Agrícola
          </p>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">
            Reseñas y Productores Verificados
          </h1>
          <p className="text-sm text-slate-600 mt-1">
            Consulta la calidad, frescura y puntualidad real de cada productor antes de adjudicar tus compras.
          </p>
        </div>

        <button
          type="button"
          onClick={() => (mostrarForm ? setMostrarForm(false) : abrirFormConProductor())}
          className="inline-flex items-center gap-2 bg-agro-700 hover:bg-agro-800 text-white px-4 py-2.5 rounded-xl font-bold text-sm shadow-sm transition-colors cursor-pointer"
        >
          {mostrarForm ? <X className="w-4 h-4" /> : <MessageSquarePlus className="w-4 h-4" />}
          {mostrarForm ? 'Cerrar formulario' : 'Escribir una reseña'}
        </button>
      </div>

      {/* KPI Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white p-5 rounded-2xl border border-tierra-200 shadow-card flex items-start justify-between">
          <div>
            <p className="text-xs font-semibold text-slate-500 uppercase">Calificación promedio</p>
            <p className="text-3xl font-extrabold text-slate-900 tabular-nums mt-1 flex items-center gap-1.5">
              {cargando ? '—' : metricasGlobales.promedioGeneral}
              <Star className="w-5 h-5 fill-amber-400 text-amber-500" />
            </p>
          </div>
          <div className="p-2.5 rounded-xl bg-amber-50 text-amber-600">
            <Award className="w-5 h-5" />
          </div>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-tierra-200 shadow-card flex items-start justify-between">
          <div>
            <p className="text-xs font-semibold text-slate-500 uppercase">Productores calificados</p>
            <p className="text-3xl font-extrabold text-agro-800 tabular-nums mt-1">
              {cargando ? '—' : metricasGlobales.productoresCalificados}
            </p>
          </div>
          <div className="p-2.5 rounded-xl bg-agro-50 text-agro-700">
            <Users className="w-5 h-5" />
          </div>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-tierra-200 shadow-card flex items-start justify-between">
          <div>
            <p className="text-xs font-semibold text-slate-500 uppercase">Compras verificadas</p>
            <p className="text-3xl font-extrabold text-emerald-700 tabular-nums mt-1">
              {cargando ? '—' : metricasGlobales.verificadas}
            </p>
          </div>
          <div className="p-2.5 rounded-xl bg-emerald-50 text-emerald-700">
            <ShieldCheck className="w-5 h-5" />
          </div>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-tierra-200 shadow-card flex items-start justify-between">
          <div>
            <p className="text-xs font-semibold text-slate-500 uppercase">Índice de frescura</p>
            <p className="text-3xl font-extrabold text-slate-900 tabular-nums mt-1">
              {cargando ? '—' : `${metricasGlobales.frescuraPct}%`}
            </p>
          </div>
          <div className="p-2.5 rounded-xl bg-sky-50 text-sky-700">
            <Sparkles className="w-5 h-5" />
          </div>
        </div>
      </div>

      {/* Review Creation Form */}
      {mostrarForm && (
        <form
          onSubmit={handlePublicarResena}
          className="animate-fade-up bg-white p-6 rounded-2xl shadow-card border border-agro-200 space-y-5"
        >
          <div className="flex items-start justify-between gap-2 border-b border-tierra-100 pb-3">
            <div>
              <h2 className="text-lg font-extrabold text-agro-950">Calificar a un productor</h2>
              <p className="text-xs text-slate-500">
                Tu reseña ayuda a otros restaurantes, colmados y supermercados a elegir con confianza.
              </p>
            </div>
            {pedidoConProductor && (
              <Badge variant="green">
                <ShieldCheck className="w-3.5 h-3.5" /> Compra verificada (#{pedidoConProductor.id})
              </Badge>
            )}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label htmlFor={productorSelectId} className="block text-xs font-semibold text-slate-700 mb-1">
                Productor a evaluar
              </label>
              <select
                id={productorSelectId}
                required
                value={form.agricultorId}
                onChange={(e) => setForm((prev) => ({ ...prev, agricultorId: e.target.value }))}
                className="w-full border border-slate-300 rounded-xl px-3.5 py-2.5 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-agro-600/30 focus:border-agro-600"
              >
                <option value="">Selecciona un productor…</option>
                {productoresResumen.map((p) => (
                  <option key={p.agricultorId} value={p.agricultorId}>
                    {p.agricultorNombre} ({p.ubicacion})
                  </option>
                ))}
              </select>
            </div>

            <div className="flex items-end">
              <SelectorEstrellas
                label="Calificación general"
                valor={form.calificacion}
                onChange={(v) => setForm((prev) => ({ ...prev, calificacion: v }))}
                tamano="lg"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 p-4 rounded-xl bg-tierra-50 border border-tierra-200/80">
            <SelectorEstrellas
              label="Frescura del producto"
              valor={form.frescura}
              onChange={(v) => setForm((prev) => ({ ...prev, frescura: v }))}
            />
            <SelectorEstrellas
              label="Puntualidad de entrega"
              valor={form.puntualidad}
              onChange={(v) => setForm((prev) => ({ ...prev, puntualidad: v }))}
            />
            <SelectorEstrellas
              label="Cumplimiento de peso/volumen"
              valor={form.cumplimiento}
              onChange={(v) => setForm((prev) => ({ ...prev, cumplimiento: v }))}
            />
          </div>

          <div>
            <span className="block text-xs font-semibold text-slate-700 mb-2">
              Aspectos destacados (elige hasta 5)
            </span>
            <div className="flex flex-wrap gap-2">
              {ETIQUETAS_RESENA.map((etq) => {
                const activa = form.etiquetas.includes(etq);
                return (
                  <button
                    key={etq}
                    type="button"
                    aria-pressed={activa}
                    onClick={() => toggleEtiqueta(etq)}
                    className={`px-3 py-1.5 rounded-full text-xs font-semibold border transition-colors cursor-pointer ${
                      activa
                        ? 'bg-agro-700 text-white border-agro-700'
                        : 'bg-white text-slate-700 border-slate-200 hover:border-agro-400'
                    }`}
                  >
                    {etq}
                  </button>
                );
              })}
            </div>
          </div>

          <div>
            <div className="flex items-center justify-between mb-1">
              <label htmlFor={comentarioId} className="block text-xs font-semibold text-slate-700">
                Tu experiencia con este productor
              </label>
              <span className="text-[11px] text-slate-400 tabular-nums">{form.comentario.length}/600</span>
            </div>
            <textarea
              id={comentarioId}
              required
              minLength={10}
              maxLength={600}
              rows={3}
              placeholder="Ej. Producto fresco, calibre consistente y entrega puntual en nuestro restaurante."
              value={form.comentario}
              onChange={(e) => setForm((prev) => ({ ...prev, comentario: e.target.value }))}
              className="w-full border border-slate-300 rounded-xl px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-agro-600/30 focus:border-agro-600"
            />
          </div>

          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setMostrarForm(false)}
              className="px-4 py-2 rounded-xl border border-slate-300 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={enviando}
              className="px-5 py-2 rounded-xl bg-agro-700 hover:bg-agro-800 disabled:opacity-60 text-white text-xs font-bold cursor-pointer"
            >
              {enviando ? 'Publicando…' : 'Publicar reseña'}
            </button>
          </div>
        </form>
      )}

      {errorCarga && (
        <div role="alert" className="bg-rose-50 border border-rose-200 rounded-2xl p-5 flex items-center justify-between gap-3">
          <p className="text-sm font-bold text-rose-800">{errorCarga}</p>
          <button
            type="button"
            onClick={cargarTodo}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-rose-700 hover:bg-rose-800 text-white text-xs font-bold cursor-pointer"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            Reintentar
          </button>
        </div>
      )}

      {/* Producer Reputation Cards */}
      <section className="space-y-3">
        <div className="inline-flex bg-white/90 backdrop-blur-md border border-tierra-200/80 rounded-xl px-4 py-2 shadow-xs">
          <h2 className="text-lg font-extrabold text-slate-900">Ranking de Productores Mejor Valorados</h2>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          {productoresResumen.map((prod) => (
            <article
              key={prod.agricultorId}
              className="bg-white rounded-2xl border border-tierra-200 shadow-card p-5 flex flex-col justify-between gap-4"
            >
              <div className="space-y-3">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <h3 className="font-extrabold text-base text-slate-900 truncate">{prod.agricultorNombre}</h3>
                    <p className="text-xs text-slate-500 inline-flex items-center gap-1 mt-0.5">
                      <MapPin className="w-3.5 h-3.5 text-agro-600" />
                      {prod.ubicacion} · {prod.lotesActivos} lote(s) activo(s)
                    </p>
                  </div>
                  <div className="shrink-0 text-right">
                    <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-xl bg-amber-50 border border-amber-200 text-amber-800 text-sm font-extrabold tabular-nums">
                      <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-500" />
                      {prod.totalResenas > 0 ? prod.promedioGeneral.toFixed(1) : 'Nuevo'}
                    </span>
                    <span className="block text-[11px] text-slate-400 mt-0.5">
                      {prod.totalResenas} reseña(s)
                    </span>
                  </div>
                </div>

                {prod.destacado && (
                  <Badge variant="green">
                    <Award className="w-3 h-3" /> Productor destacado
                  </Badge>
                )}

                {prod.totalResenas > 0 ? (
                  <div className="space-y-2 pt-1">
                    {[
                      { label: 'Frescura', val: prod.promedioFrescura, color: 'bg-emerald-600' },
                      { label: 'Puntualidad', val: prod.promedioPuntualidad, color: 'bg-sky-600' },
                      { label: 'Cumplimiento', val: prod.promedioCumplimiento, color: 'bg-amber-500' },
                    ].map((m) => (
                      <div key={m.label}>
                        <div className="flex justify-between text-[11px] font-semibold text-slate-600 mb-0.5">
                          <span>{m.label}</span>
                          <span className="tabular-nums text-slate-900">{m.val.toFixed(1)}/5</span>
                        </div>
                        <div className="h-1.5 rounded-full bg-tierra-100 overflow-hidden">
                          <div
                            className={`h-full rounded-full ${m.color}`}
                            style={{ width: `${Math.round((m.val / 5) * 100)}%` }}
                          />
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-xs text-slate-500 bg-tierra-50 rounded-xl p-3">
                    Aún sin calificaciones. Sé el primero en evaluar a este productor.
                  </p>
                )}
              </div>

              <div className="grid grid-cols-2 gap-2 pt-3 border-t border-tierra-100">
                <button
                  type="button"
                  onClick={() =>
                    navigate('/catalogo', {
                      state: { filtroProductor: prod.agricultorNombre },
                    })
                  }
                  className="inline-flex items-center justify-center gap-1 py-2 px-2.5 rounded-xl bg-agro-50 hover:bg-agro-700 text-agro-900 hover:text-white border border-agro-200 hover:border-agro-700 text-xs font-bold transition-colors cursor-pointer"
                >
                  Ver lotes
                  <ArrowUpRight className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => abrirFormConProductor(prod.agricultorId)}
                  className="inline-flex items-center justify-center gap-1 py-2 px-2.5 rounded-xl border border-slate-200 hover:border-amber-400 hover:bg-amber-50 text-slate-700 hover:text-amber-900 text-xs font-bold transition-colors cursor-pointer"
                >
                  <Star className="w-3.5 h-3.5" />
                  Calificar
                </button>
              </div>
            </article>
          ))}
        </div>
      </section>

      {/* Reviews Feed */}
      <section className="space-y-4">
        <div className="bg-white/90 backdrop-blur-md border border-tierra-200/80 rounded-2xl px-4 py-3 shadow-xs flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-lg font-extrabold text-slate-900">
            Reseñas recientes de compradores ({resenasFiltradas.length})
          </h2>

          <div className="flex flex-wrap items-center gap-2">
            <select
              aria-label="Filtrar reseñas por productor"
              value={filtroProductor}
              onChange={(e) => setFiltroProductor(e.target.value)}
              className="border border-slate-200 rounded-xl px-3 py-1.5 text-xs font-semibold bg-white"
            >
              <option value="todos">Todos los productores</option>
              {productoresResumen.map((p) => (
                <option key={p.agricultorId} value={p.agricultorId}>
                  {p.agricultorNombre}
                </option>
              ))}
            </select>

            {[
              { val: 0, label: 'Todas' },
              { val: 5, label: '5 ★' },
              { val: 4, label: '4+ ★' },
            ].map((f) => (
              <button
                key={f.val}
                type="button"
                onClick={() => setFiltroMinEstrellas(f.val)}
                className={`px-3 py-1.5 rounded-full text-xs font-semibold cursor-pointer ${
                  filtroMinEstrellas === f.val
                    ? 'bg-agro-900 text-white'
                    : 'bg-white border border-tierra-200 text-slate-700 hover:bg-tierra-100'
                }`}
              >
                {f.label}
              </button>
            ))}
          </div>
        </div>

        {resenasFiltradas.length === 0 ? (
          <div className="bg-white rounded-2xl border border-dashed border-slate-300 p-10 text-center text-sm text-slate-500">
            No hay reseñas que coincidan con los filtros seleccionados.
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {resenasFiltradas.map((res) => {
              const esMia = res.compradorId === userData?.uid;
              return (
                <article
                  key={res.id}
                  className="bg-white rounded-2xl border border-tierra-200 shadow-card p-5 space-y-3"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-extrabold text-sm text-slate-900">{res.compradorNombre}</span>
                        {res.compraVerificada && (
                          <Badge variant="green">
                            <ShieldCheck className="w-3 h-3" /> Compra verificada
                          </Badge>
                        )}
                      </div>
                      <p className="text-xs text-slate-500 mt-0.5">
                        Evaluó a <strong className="text-agro-800">{res.agricultorNombre}</strong>
                        {res.fecha && <span> · {res.fecha}</span>}
                      </p>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      <span className="inline-flex items-center gap-0.5 text-amber-500" aria-label={`${res.calificacion} de 5 estrellas`}>
                        {[1, 2, 3, 4, 5].map((s) => (
                          <Star
                            key={s}
                            className={`w-3.5 h-3.5 ${
                              s <= Number(res.calificacion) ? 'fill-amber-400 text-amber-500' : 'text-slate-200'
                            }`}
                          />
                        ))}
                      </span>
                      {esMia && (
                        <button
                          type="button"
                          onClick={() => handleEliminarResena(res.id)}
                          aria-label="Eliminar mi reseña"
                          className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  </div>

                  <p className="text-sm text-slate-700 leading-relaxed">“{res.comentario}”</p>

                  {Array.isArray(res.etiquetas) && res.etiquetas.length > 0 && (
                    <div className="flex flex-wrap gap-1.5">
                      {res.etiquetas.map((etq) => (
                        <span
                          key={etq}
                          className="text-[11px] font-semibold px-2.5 py-0.5 rounded-full bg-tierra-100 text-slate-700"
                        >
                          {etq}
                        </span>
                      ))}
                    </div>
                  )}
                </article>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
