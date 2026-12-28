import { useId, useMemo, useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { Link, useNavigate } from 'react-router-dom';
import { Sprout, Tractor, Store, ArrowRight, Eye, EyeOff, AlertCircle, CheckCircle2 } from 'lucide-react';
import { PROVINCIAS_RD, validarTelefonoRD } from '../utils/constants';

function evaluarFortaleza(password) {
  let puntos = 0;
  if (password.length >= 6) puntos += 1;
  if (password.length >= 10) puntos += 1;
  if (/[A-Z]/.test(password) && /[a-z]/.test(password)) puntos += 1;
  if (/\d/.test(password)) puntos += 1;
  if (/[^A-Za-z0-9]/.test(password)) puntos += 1;

  if (!password) return { nivel: 0, texto: '', color: 'bg-slate-200' };
  if (puntos <= 2) return { nivel: 1, texto: 'Débil', color: 'bg-rose-500' };
  if (puntos <= 3) return { nivel: 2, texto: 'Media', color: 'bg-amber-500' };
  return { nivel: 3, texto: 'Fuerte', color: 'bg-emerald-600' };
}

export default function Register() {
  const [form, setForm] = useState({
    nombre: '',
    correo: '',
    password: '',
    rol: 'agricultor',
    telefono: '',
    ubicacion: 'Constanza',
  });
  const [mostrarPassword, setMostrarPassword] = useState(false);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const nombreId = useId();
  const correoId = useId();
  const passId = useId();
  const passRulesId = useId();
  const telId = useId();
  const ubicacionId = useId();

  const { register, loginConGoogle, isFirebaseConfigured } = useAuth();
  const navigate = useNavigate();

  const fortaleza = useMemo(() => evaluarFortaleza(form.password), [form.password]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (submitting) return;
    setError('');

    if (form.password.length < 6) {
      setError('La contraseña debe tener al menos 6 caracteres.');
      return;
    }
    if (form.telefono.trim() && !validarTelefonoRD(form.telefono)) {
      setError('Usa un teléfono dominicano válido (809, 829 o 849 + 7 dígitos).');
      return;
    }

    setSubmitting(true);
    try {
      await register(form);
      navigate('/catalogo');
    } catch (err) {
      setError(err?.message || 'No se pudo completar el registro.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleGoogleSignUp = async () => {
    if (submitting) return;
    setError('');
    setSubmitting(true);
    try {
      await loginConGoogle();
      navigate('/catalogo');
    } catch (err) {
      setError(err?.message || 'No se pudo continuar con Google.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-tierra-50 px-4 py-10">
      <div className="bg-white p-7 sm:p-9 rounded-2xl shadow-card max-w-md w-full border border-tierra-200">
        <div className="flex items-center gap-2.5 mb-6">
          <div className="w-10 h-10 rounded-xl bg-agro-900 flex items-center justify-center text-agro-300">
            <Sprout className="w-5 h-5" />
          </div>
          <div>
            <h1 className="text-xl font-extrabold text-slate-900 leading-tight">Crear cuenta</h1>
            <p className="text-xs text-slate-500">Elige tu perfil comercial en AgroConecta RD</p>
          </div>
        </div>

        {error && (
          <div
            role="alert"
            className="bg-rose-50 border border-rose-200 text-rose-700 p-3 rounded-xl text-xs font-medium mb-4 flex items-start gap-2"
          >
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <fieldset>
            <legend className="block text-xs font-semibold text-slate-700 mb-1.5">Tipo de cuenta</legend>
            <div className="grid grid-cols-2 gap-3">
              {[
                { id: 'agricultor', label: 'Agricultor', desc: 'Publica cosechas', icon: Tractor },
                { id: 'comprador', label: 'Comprador', desc: 'Busca y solicita', icon: Store },
              ].map(({ id, label, desc, icon: Icon }) => {
                const active = form.rol === id;
                return (
                  <button
                    key={id}
                    type="button"
                    aria-pressed={active}
                    onClick={() => setForm({ ...form, rol: id })}
                    className={`p-3 rounded-xl border text-left transition-all cursor-pointer ${
                      active
                        ? 'bg-agro-50 border-agro-600 ring-2 ring-agro-600/20'
                        : 'bg-white border-slate-200 hover:border-slate-300'
                    }`}
                  >
                    <Icon className={`w-5 h-5 mb-1.5 ${active ? 'text-agro-700' : 'text-slate-400'}`} />
                    <p className={`text-sm font-bold ${active ? 'text-agro-950' : 'text-slate-800'}`}>{label}</p>
                    <p className="text-[11px] text-slate-500">{desc}</p>
                  </button>
                );
              })}
            </div>
          </fieldset>

          <div>
            <label htmlFor={nombreId} className="block text-xs font-semibold text-slate-700 mb-1">
              Nombre o Razón Social
            </label>
            <input
              id={nombreId}
              name="fullname"
              type="text"
              autoComplete="name"
              enterKeyHint="next"
              required
              minLength={2}
              placeholder="Ej. Finquita Valle Verde o Restaurante El Conuco"
              value={form.nombre}
              onChange={(e) => setForm({ ...form, nombre: e.target.value })}
              className="w-full border border-slate-300 rounded-xl px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-agro-600/30 focus:border-agro-600"
            />
          </div>

          <div>
            <label htmlFor={correoId} className="block text-xs font-semibold text-slate-700 mb-1">
              Correo electrónico
            </label>
            <input
              id={correoId}
              name="email"
              type="email"
              autoComplete="username"
              spellCheck={false}
              enterKeyHint="next"
              required
              placeholder="correo@ejemplo.com"
              value={form.correo}
              onChange={(e) => setForm({ ...form, correo: e.target.value })}
              className="w-full border border-slate-300 rounded-xl px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-agro-600/30 focus:border-agro-600"
            />
          </div>

          <div>
            <label htmlFor={passId} className="block text-xs font-semibold text-slate-700 mb-1">
              Contraseña
            </label>
            <p id={passRulesId} className="text-[11px] text-slate-500 mb-1.5">
              Mínimo 6 caracteres. Recomendado combinar letras y números.
            </p>
            <div className="relative">
              <input
                id={passId}
                name="new-password"
                type={mostrarPassword ? 'text' : 'password'}
                autoComplete="new-password"
                enterKeyHint="next"
                required
                minLength={6}
                aria-describedby={passRulesId}
                placeholder="Mínimo 6 caracteres"
                value={form.password}
                onChange={(e) => setForm({ ...form, password: e.target.value })}
                className="w-full border border-slate-300 rounded-xl pl-3.5 pr-11 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-agro-600/30 focus:border-agro-600"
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
            {form.password && (
              <div className="mt-2 flex items-center gap-2">
                <div className="flex-1 grid grid-cols-3 gap-1">
                  {[1, 2, 3].map((step) => (
                    <span
                      key={step}
                      className={`h-1 rounded-full transition-colors ${
                        fortaleza.nivel >= step ? fortaleza.color : 'bg-slate-200'
                      }`}
                    />
                  ))}
                </div>
                <span className="text-[11px] font-semibold text-slate-600 flex items-center gap-1">
                  {fortaleza.nivel === 3 && <CheckCircle2 className="w-3 h-3 text-emerald-600" />}
                  {fortaleza.texto}
                </span>
              </div>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label htmlFor={telId} className="block text-xs font-semibold text-slate-700 mb-1">
                Teléfono (RD)
              </label>
              <input
                id={telId}
                name="tel"
                type="tel"
                inputMode="tel"
                autoComplete="tel"
                enterKeyHint="done"
                required
                placeholder="809-000-0000"
                value={form.telefono}
                onChange={(e) => setForm({ ...form, telefono: e.target.value })}
                className="w-full border border-slate-300 rounded-xl px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-agro-600/30 focus:border-agro-600"
              />
            </div>
            <div>
              <label htmlFor={ubicacionId} className="block text-xs font-semibold text-slate-700 mb-1">
                Provincia / Zona
              </label>
              <select
                id={ubicacionId}
                name="ubicacion"
                value={form.ubicacion}
                onChange={(e) => setForm({ ...form, ubicacion: e.target.value })}
                className="w-full border border-slate-300 rounded-xl px-3 py-2.5 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-agro-600/30 focus:border-agro-600"
              >
                {PROVINCIAS_RD.map((p) => (
                  <option key={p} value={p}>
                    {p}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="w-full inline-flex items-center justify-center gap-2 bg-agro-700 hover:bg-agro-800 disabled:opacity-60 text-white font-bold text-sm py-2.5 rounded-xl transition-colors cursor-pointer"
          >
            {submitting ? 'Creando cuenta…' : 'Crear cuenta'}
            {!submitting && <ArrowRight className="w-4 h-4" />}
          </button>
        </form>

        {isFirebaseConfigured && (
          <div className="mt-4">
            <div className="relative my-4 flex items-center justify-center">
              <span className="border-t border-tierra-200 w-full" />
              <span className="bg-white px-2.5 text-[11px] font-semibold uppercase tracking-wider text-slate-400 shrink-0">
                o regístrate con
              </span>
              <span className="border-t border-tierra-200 w-full" />
            </div>
            <button
              type="button"
              disabled={submitting}
              onClick={handleGoogleSignUp}
              className="w-full inline-flex items-center justify-center gap-2.5 border border-slate-300 hover:bg-tierra-50 text-slate-800 font-bold text-sm py-2.5 rounded-xl transition-colors cursor-pointer disabled:opacity-60"
            >
              Continuar con Google
            </button>
          </div>
        )}

        <p className="mt-5 text-center text-sm text-slate-600">
          ¿Ya tienes cuenta?{' '}
          <Link to="/login" className="text-agro-700 font-bold hover:underline">
            Inicia sesión
          </Link>
        </p>
      </div>
    </div>
  );
}
