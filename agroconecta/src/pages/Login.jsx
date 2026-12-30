import { useEffect, useId, useRef, useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { Link, useNavigate } from 'react-router-dom';
import {
  Sprout,
  Sparkles,
  ShieldCheck,
  BarChart3,
  ArrowRight,
  Store,
  Tractor,
  Eye,
  EyeOff,
  KeyRound,
  X,
  CheckCircle2,
  AlertCircle,
} from 'lucide-react';

function esClickFuera(e, dialog) {
  const r = dialog.getBoundingClientRect();
  return e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom;
}

export default function Login() {
  const [correo, setCorreo] = useState('');
  const [password, setPassword] = useState('');
  const [mostrarPassword, setMostrarPassword] = useState(false);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  // Recuperar contraseña modal
  const [resetAbierto, setResetAbierto] = useState(false);
  const [resetCorreo, setResetCorreo] = useState('');
  const [resetNuevaPass, setResetNuevaPass] = useState('');
  const [resetEnviando, setResetEnviando] = useState(false);
  const [resetMensaje, setResetMensaje] = useState(null);
  const resetDialogRef = useRef(null);
  const pressedOutsideRef = useRef(false);

  const resetTituloId = useId();
  const correoInputId = useId();
  const passInputId = useId();
  const resetCorreoId = useId();
  const resetPassId = useId();

  const { login, loginConGoogle, recuperarContrasena, entrarModoDemo, isFirebaseConfigured } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    const dialog = resetDialogRef.current;
    if (!dialog) return;
    if (resetAbierto && !dialog.open) dialog.showModal();
    if (!resetAbierto && dialog.open) dialog.close();
  }, [resetAbierto]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (submitting) return;
    setError('');
    setSubmitting(true);
    try {
      await login(correo, password);
      navigate('/catalogo');
    } catch (err) {
      setError(err?.message || 'Credenciales inválidas. Verifica correo y contraseña.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleGoogleLogin = async () => {
    if (submitting) return;
    setError('');
    setSubmitting(true);
    try {
      await loginConGoogle();
      navigate('/catalogo');
    } catch (err) {
      setError(err?.message || 'No se pudo iniciar sesión con Google.');
    } finally {
      setSubmitting(false);
    }
  };

  const accesoRapido = (rol) => {
    entrarModoDemo(rol);
    navigate('/catalogo');
  };

  const abrirReset = () => {
    setResetCorreo(correo);
    setResetNuevaPass('');
    setResetMensaje(null);
    setResetAbierto(true);
  };

  const handleResetSubmit = async (e) => {
    e.preventDefault();
    if (resetEnviando) return;
    setResetMensaje(null);
    setResetEnviando(true);
    try {
      const res = await recuperarContrasena(resetCorreo, resetNuevaPass);
      setResetMensaje({ tipo: 'ok', texto: res.mensaje });
      if (res.modoDemo) {
        setCorreo(resetCorreo.trim());
        setPassword('');
      }
    } catch (err) {
      setResetMensaje({ tipo: 'error', texto: err?.message || 'No se pudo procesar la recuperación.' });
    } finally {
      setResetEnviando(false);
    }
  };

  const soportaClosedBy = typeof HTMLDialogElement !== 'undefined' && 'closedBy' in HTMLDialogElement.prototype;

  return (
    <div className="min-h-screen grid grid-cols-1 lg:grid-cols-12 bg-transparent">
      {/* Left Brand Showcase */}
      <div className="lg:col-span-6 bg-agro-950 text-white p-8 sm:p-12 lg:p-14 flex flex-col justify-between relative overflow-hidden">
        <div
          className="pointer-events-none absolute -bottom-24 -right-24 w-96 h-96 rounded-full opacity-20"
          style={{ background: 'radial-gradient(circle, #4ade80 0%, transparent 70%)' }}
        />

        <div className="relative z-10">
          <div className="inline-flex items-center gap-2.5">
            <div className="w-10 h-10 rounded-xl bg-agro-700/80 border border-agro-500/40 flex items-center justify-center">
              <Sprout className="w-6 h-6 text-agro-300" />
            </div>
            <div>
              <span className="font-extrabold text-xl tracking-tight block leading-none">AgroConecta RD</span>
              <span className="text-xs text-agro-300/85">Crea RD Hackathon Agrotecnológico 2.0</span>
            </div>
          </div>

          <h1 className="mt-10 text-3xl sm:text-4xl font-extrabold tracking-tight leading-tight text-white max-w-lg">
            Del campo al mercado, sin barreras.
          </h1>
          <p className="mt-4 text-sm sm:text-base text-agro-100/80 max-w-md leading-relaxed">
            Conectamos pequeños y medianos productores dominicanos con restaurantes, colmados, supermercados y
            distribuidores en una sola plataforma transparente en pesos dominicanos (RD$).
          </p>

          <div className="mt-9 space-y-4 max-w-md">
            <div className="flex items-start gap-3.5">
              <div className="p-2 rounded-lg bg-agro-900 border border-agro-700/80 text-amber-300 shrink-0">
                <Sparkles className="w-4 h-4" />
              </div>
              <div>
                <h2 className="text-sm font-bold text-white">Emparejamiento explicable (0–100)</h2>
                <p className="text-xs text-agro-200/75 mt-0.5">
                  Ordena ofertas por precio (35%), volumen (30%), cercanía (20%) y prioridad de fecha (15%) con
                  justificación clara.
                </p>
              </div>
            </div>

            <div className="flex items-start gap-3.5">
              <div className="p-2 rounded-lg bg-agro-900 border border-agro-700/80 text-emerald-300 shrink-0">
                <ShieldCheck className="w-4 h-4" />
              </div>
              <div>
                <h2 className="text-sm font-bold text-white">Cierre atómico de inventario</h2>
                <p className="text-xs text-agro-200/75 mt-0.5">
                  Al adjudicar una oferta se confirma el pedido y se descuenta el stock disponible automáticamente.
                </p>
              </div>
            </div>

            <div className="flex items-start gap-3.5">
              <div className="p-2 rounded-lg bg-agro-900 border border-agro-700/80 text-sky-300 shrink-0">
                <BarChart3 className="w-4 h-4" />
              </div>
              <div>
                <h2 className="text-sm font-bold text-white">Alertas comerciales y análisis RD$</h2>
                <p className="text-xs text-agro-200/75 mt-0.5">
                  Prioriza cosechas con vencimiento ≤ 3 días, muestra rangos de precios y lecturas simuladas de
                  almacenamiento.
                </p>
              </div>
            </div>
          </div>
        </div>

        <p className="relative z-10 mt-10 text-xs text-agro-300/65">
          Aplicación web adaptable e instalable como PWA · República Dominicana
        </p>
      </div>

      {/* Right Auth Column */}
      <div className="lg:col-span-6 flex items-center justify-center p-6 sm:p-10">
        <div className="w-full max-w-md bg-white rounded-2xl shadow-card border border-tierra-200 p-7 sm:p-8">
          <div className="mb-6">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-2xl font-extrabold text-slate-900 tracking-tight">Iniciar sesión</h2>
              {!isFirebaseConfigured && (
                <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full bg-amber-100 text-amber-800 border border-amber-200">
                  Modo Demo
                </span>
              )}
            </div>
            <p className="text-sm text-slate-500 mt-1">
              {isFirebaseConfigured
                ? 'Accede con tu cuenta registrada en AgroConecta RD'
                : 'Accede con tu cuenta o prueba la demostración en vivo'}
            </p>
          </div>

          {/* 1-Click Demo Box: ONLY when Firebase is not configured */}
          {!isFirebaseConfigured && (
            <div className="rounded-xl bg-agro-50/90 border border-agro-200 p-4 mb-6">
              <p className="text-[11px] font-bold text-agro-900 uppercase tracking-wider mb-2.5">
                Acceso rápido para demostración
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <button
                  type="button"
                  onClick={() => accesoRapido('agricultor')}
                  className="flex items-center justify-center gap-2 bg-agro-700 hover:bg-agro-800 text-white text-xs font-bold py-2.5 px-3.5 rounded-xl transition-colors shadow-xs cursor-pointer"
                >
                  <Tractor className="w-4 h-4" />
                  Entrar como Agricultor
                </button>
                <button
                  type="button"
                  onClick={() => accesoRapido('comprador')}
                  className="flex items-center justify-center gap-2 bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold py-2.5 px-3.5 rounded-xl transition-colors shadow-xs cursor-pointer"
                >
                  <Store className="w-4 h-4" />
                  Entrar como Comprador
                </button>
              </div>
              <p className="text-[11px] text-agro-800/85 mt-2 leading-relaxed">
                O inicia con correo: <code>productor@agro.do</code> / <code>comprador@agro.do</code> · clave{' '}
                <code>demo1234</code>.
              </p>
            </div>
          )}

          {error && (
            <div
              role="alert"
              className="bg-rose-50 border border-rose-200 text-rose-700 px-3.5 py-2.5 rounded-xl text-xs font-medium mb-4 flex items-start gap-2"
            >
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label htmlFor={correoInputId} className="block text-xs font-semibold text-slate-700 mb-1.5">
                Correo electrónico
              </label>
              <input
                id={correoInputId}
                name="email"
                type="email"
                autoComplete="username"
                spellCheck={false}
                enterKeyHint="next"
                required
                value={correo}
                onChange={(e) => setCorreo(e.target.value)}
                className="w-full border border-slate-300 rounded-xl px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-agro-600/30 focus:border-agro-600"
                placeholder="productor@agro.do"
              />
            </div>

            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label htmlFor={passInputId} className="block text-xs font-semibold text-slate-700">
                  Contraseña
                </label>
                <button
                  type="button"
                  onClick={abrirReset}
                  className="text-xs font-semibold text-agro-700 hover:text-agro-800 hover:underline cursor-pointer"
                >
                  ¿Olvidaste tu contraseña?
                </button>
              </div>
              <div className="relative">
                <input
                  id={passInputId}
                  name="password"
                  type={mostrarPassword ? 'text' : 'password'}
                  autoComplete="current-password"
                  enterKeyHint="done"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full border border-slate-300 rounded-xl pl-3.5 pr-11 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-agro-600/30 focus:border-agro-600"
                  placeholder="••••••••"
                />
                <button
                  type="button"
                  onClick={() => setMostrarPassword((v) => !v)}
                  aria-label={mostrarPassword ? 'Ocultar contraseña' : 'Mostrar contraseña'}
                  aria-pressed={mostrarPassword}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1.5 rounded-lg text-slate-500 hover:text-slate-800 hover:bg-slate-100 cursor-pointer"
                >
                  {mostrarPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full inline-flex items-center justify-center gap-2 bg-agro-600 hover:bg-agro-700 disabled:opacity-60 text-white font-bold text-sm py-2.5 rounded-xl transition-colors shadow-xs cursor-pointer"
            >
              {submitting ? 'Verificando acceso…' : 'Iniciar sesión'}
              {!submitting && <ArrowRight className="w-4 h-4" />}
            </button>
          </form>

          {isFirebaseConfigured && (
            <div className="mt-4">
              <div className="relative my-4 flex items-center justify-center">
                <span className="border-t border-tierra-200 w-full" />
                <span className="bg-white px-2.5 text-[11px] font-semibold uppercase tracking-wider text-slate-400 shrink-0">
                  o continúa con
                </span>
                <span className="border-t border-tierra-200 w-full" />
              </div>
              <button
                type="button"
                disabled={submitting}
                onClick={handleGoogleLogin}
                className="w-full inline-flex items-center justify-center gap-2.5 border border-slate-300 hover:bg-tierra-50 text-slate-800 font-bold text-sm py-2.5 rounded-xl transition-colors cursor-pointer disabled:opacity-60"
              >
                <svg className="w-4 h-4" viewBox="0 0 24 24" aria-hidden="true">
                  <path
                    fill="#4285F4"
                    d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92a5.06 5.06 0 0 1-2.2 3.32v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.1z"
                  />
                  <path
                    fill="#34A853"
                    d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
                  />
                  <path
                    fill="#FBBC05"
                    d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
                  />
                  <path
                    fill="#EA4335"
                    d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
                  />
                </svg>
                Continuar con Google
              </button>
            </div>
          )}

          <p className="mt-6 text-center text-sm text-slate-600">
            ¿Nuevo en AgroConecta?{' '}
            <Link to="/register" className="text-agro-700 font-bold hover:underline">
              Crear cuenta
            </Link>
          </p>
        </div>
      </div>

      {/* Native Dialog: Password Reset */}
      <dialog
        ref={resetDialogRef}
        aria-labelledby={resetTituloId}
        {...{ closedby: 'any' }}
        onClose={() => {
          setResetAbierto(false);
          setResetMensaje(null);
        }}
        onPointerDown={(e) => {
          if (!soportaClosedBy && resetDialogRef.current) {
            pressedOutsideRef.current = esClickFuera(e, resetDialogRef.current);
          }
        }}
        onPointerUp={(e) => {
          if (!soportaClosedBy && resetDialogRef.current && pressedOutsideRef.current && esClickFuera(e, resetDialogRef.current)) {
            setResetAbierto(false);
          }
          pressedOutsideRef.current = false;
        }}
        className="w-full max-w-md rounded-2xl bg-white text-slate-900 border border-tierra-200 shadow-2xl p-6 m-auto"
      >
        <div className="flex items-start justify-between gap-3 mb-4">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-agro-50 text-agro-700 flex items-center justify-center shrink-0">
              <KeyRound className="w-4 h-4" />
            </div>
            <div>
              <h1 id={resetTituloId} className="text-lg font-extrabold text-slate-900 leading-tight">
                Recuperar contraseña
              </h1>
              <p className="text-xs text-slate-500">
                {isFirebaseConfigured
                  ? 'Te enviaremos un enlace seguro a tu correo.'
                  : 'Restablece tu contraseña local en modo demo.'}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setResetAbierto(false)}
            aria-label="Cerrar diálogo de recuperación"
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-tierra-100 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {resetMensaje && (
          <div
            role={resetMensaje.tipo === 'error' ? 'alert' : 'status'}
            className={`mb-4 px-3.5 py-2.5 rounded-xl text-xs font-semibold border flex items-start gap-2 ${
              resetMensaje.tipo === 'ok'
                ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                : 'bg-rose-50 border-rose-200 text-rose-800'
            }`}
          >
            {resetMensaje.tipo === 'ok' ? (
              <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
            ) : (
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
            )}
            <span>{resetMensaje.texto}</span>
          </div>
        )}

        <form onSubmit={handleResetSubmit} className="space-y-3.5">
          <div>
            <label htmlFor={resetCorreoId} className="block text-xs font-semibold text-slate-700 mb-1">
              Correo registrado
            </label>
            <input
              id={resetCorreoId}
              type="email"
              autoComplete="username"
              spellCheck={false}
              autoFocus
              required
              value={resetCorreo}
              onChange={(e) => setResetCorreo(e.target.value)}
              placeholder="correo@ejemplo.com"
              className="w-full border border-slate-300 rounded-xl px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-agro-600/30 focus:border-agro-600"
            />
          </div>

          {!isFirebaseConfigured && (
            <div>
              <label htmlFor={resetPassId} className="block text-xs font-semibold text-slate-700 mb-1">
                Nueva contraseña (mín. 8 caracteres, mayúscula, minúscula y número)
              </label>
              <input
                id={resetPassId}
                type="password"
                autoComplete="new-password"
                minLength={8}
                required
                value={resetNuevaPass}
                onChange={(e) => setResetNuevaPass(e.target.value.replace(/\s/g, ''))}
                placeholder="Ej. AgroRD2026"
                className="w-full border border-slate-300 rounded-xl px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-agro-600/30 focus:border-agro-600"
              />
            </div>
          )}

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setResetAbierto(false)}
              className="px-4 py-2 rounded-xl border border-slate-300 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
            >
              Cerrar
            </button>
            <button
              type="submit"
              disabled={resetEnviando}
              className="px-4 py-2 rounded-xl bg-agro-700 hover:bg-agro-800 disabled:opacity-60 text-white text-xs font-bold cursor-pointer"
            >
              {resetEnviando
                ? 'Procesando…'
                : isFirebaseConfigured
                ? 'Enviar enlace'
                : 'Restablecer clave'}
            </button>
          </div>
        </form>
      </dialog>
    </div>
  );
}
