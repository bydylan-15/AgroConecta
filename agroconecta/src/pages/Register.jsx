import { useId, useMemo, useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { Link, useNavigate } from 'react-router-dom';
import {
  Sprout,
  Tractor,
  Store,
  ArrowRight,
  Eye,
  EyeOff,
  AlertCircle,
  CheckCircle2,
  Circle,
  Sparkles,
} from 'lucide-react';
import { PROVINCIAS_RD } from '../utils/constants';
import {
  evaluarRequisitosPassword,
  formatearInputTelefonoRD,
  validarCorreoEstricto,
  validarNombreEstricto,
  validarPasswordEstricto,
  validarTelefonoEstrictoRD,
} from '../utils/validators';

export default function Register() {
  const [form, setForm] = useState({
    nombre: '',
    correo: '',
    password: '',
    rol: 'agricultor',
    telefono: '',
    ubicacion: 'Constanza',
  });
  const [tocado, setTocado] = useState({
    nombre: false,
    correo: false,
    password: false,
    telefono: false,
  });
  const [intentoEnvio, setIntentoEnvio] = useState(false);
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

  const validacion = useMemo(() => {
    const nombre = validarNombreEstricto(form.nombre);
    const correo = validarCorreoEstricto(form.correo);
    const password = validarPasswordEstricto(form.password);
    const telefono = validarTelefonoEstrictoRD(form.telefono, { obligatorio: true });
    const reqPass = evaluarRequisitosPassword(form.password);

    return {
      nombre,
      correo,
      password,
      telefono,
      reqPass,
      todoValido: nombre.valido && correo.valido && password.valido && telefono.valido,
    };
  }, [form]);

  const mostrarError = (campo) => intentoEnvio || tocado[campo];

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (submitting) return;
    setIntentoEnvio(true);
    setError('');

    if (!validacion.todoValido) {
      const primerError =
        validacion.nombre.error ||
        validacion.correo.error ||
        validacion.password.error ||
        validacion.telefono.error;
      setError(primerError || 'Revisa los campos marcados antes de crear tu cuenta.');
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

  const REGLAS_PASSWORD = [
    { ok: validacion.reqPass.longitud, texto: 'Mínimo 8 caracteres' },
    { ok: validacion.reqPass.mayuscula, texto: 'Una letra mayúscula (A–Z)' },
    { ok: validacion.reqPass.minuscula, texto: 'Una letra minúscula (a–z)' },
    { ok: validacion.reqPass.numero, texto: 'Un número (0–9)' },
    { ok: validacion.reqPass.noComun && validacion.reqPass.sinEspacios, texto: 'Sin espacios ni claves obvias' },
  ];

  const inputClass = (campo, valido) => {
    const show = mostrarError(campo);
    if (show && !valido) {
      return 'w-full border border-rose-500 bg-rose-50/40 rounded-xl px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-rose-500/30 focus:border-rose-600';
    }
    if (show && valido) {
      return 'w-full border border-emerald-500 rounded-xl px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-agro-600/30 focus:border-agro-600';
    }
    return 'w-full border border-slate-300 rounded-xl px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-agro-600/30 focus:border-agro-600';
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-transparent px-4 py-10">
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

        <form onSubmit={handleSubmit} noValidate className="space-y-4">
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

          {/* Nombre */}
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
              minLength={3}
              maxLength={80}
              aria-invalid={mostrarError('nombre') && !validacion.nombre.valido}
              placeholder="Ej. Finquita Valle Verde o Restaurante El Conuco"
              value={form.nombre}
              onBlur={() => setTocado((t) => ({ ...t, nombre: true }))}
              onChange={(e) => setForm({ ...form, nombre: e.target.value })}
              className={inputClass('nombre', validacion.nombre.valido)}
            />
            {mostrarError('nombre') && !validacion.nombre.valido && (
              <p className="mt-1 text-[11px] font-medium text-rose-600">{validacion.nombre.error}</p>
            )}
          </div>

          {/* Correo */}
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
              aria-invalid={mostrarError('correo') && !validacion.correo.valido}
              placeholder="nombre@gmail.com"
              value={form.correo}
              onBlur={() => setTocado((t) => ({ ...t, correo: true }))}
              onChange={(e) => setForm({ ...form, correo: e.target.value.replace(/\s/g, '') })}
              className={inputClass('correo', validacion.correo.valido)}
            />
            {mostrarError('correo') && !validacion.correo.valido && (
              <div className="mt-1 space-y-1">
                <p className="text-[11px] font-medium text-rose-600">{validacion.correo.error}</p>
                {validacion.correo.sugerencia && (
                  <button
                    type="button"
                    onClick={() => setForm((prev) => ({ ...prev, correo: validacion.correo.sugerencia }))}
                    className="inline-flex items-center gap-1 text-[11px] font-bold text-agro-700 bg-agro-50 hover:bg-agro-100 border border-agro-200 px-2.5 py-1 rounded-lg cursor-pointer"
                  >
                    <Sparkles className="w-3 h-3" />
                    Corregir a {validacion.correo.sugerencia}
                  </button>
                )}
              </div>
            )}
          </div>

          {/* Contraseña */}
          <div>
            <label htmlFor={passId} className="block text-xs font-semibold text-slate-700 mb-1">
              Contraseña segura
            </label>
            <div className="relative">
              <input
                id={passId}
                name="new-password"
                type={mostrarPassword ? 'text' : 'password'}
                autoComplete="new-password"
                enterKeyHint="next"
                required
                minLength={8}
                aria-describedby={passRulesId}
                aria-invalid={mostrarError('password') && !validacion.password.valido}
                placeholder="Ej. AgroRD2026"
                value={form.password}
                onBlur={() => setTocado((t) => ({ ...t, password: true }))}
                onChange={(e) => setForm({ ...form, password: e.target.value.replace(/\s/g, '') })}
                className={`${inputClass('password', validacion.password.valido)} pr-11`}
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

            {/* Checklist obligatorio de requisitos */}
            <ul id={passRulesId} className="mt-2 grid grid-cols-1 sm:grid-cols-2 gap-1 text-[11px]">
              {REGLAS_PASSWORD.map((regla) => (
                <li
                  key={regla.texto}
                  className={`flex items-center gap-1.5 font-medium ${
                    regla.ok
                      ? 'text-emerald-700'
                      : mostrarError('password')
                      ? 'text-rose-600'
                      : 'text-slate-500'
                  }`}
                >
                  {regla.ok ? (
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                  ) : (
                    <Circle className="w-3.5 h-3.5 shrink-0 opacity-60" />
                  )}
                  <span>{regla.texto}</span>
                </li>
              ))}
            </ul>
          </div>

          {/* Teléfono y Provincia */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label htmlFor={telId} className="block text-xs font-semibold text-slate-700 mb-1">
                Teléfono (RD)
              </label>
              <input
                id={telId}
                name="tel"
                type="tel"
                inputMode="numeric"
                autoComplete="tel"
                enterKeyHint="done"
                maxLength={12}
                required
                aria-invalid={mostrarError('telefono') && !validacion.telefono.valido}
                placeholder="809-555-0142"
                value={form.telefono}
                onBlur={() => setTocado((t) => ({ ...t, telefono: true }))}
                onChange={(e) => setForm({ ...form, telefono: formatearInputTelefonoRD(e.target.value) })}
                className={inputClass('telefono', validacion.telefono.valido)}
              />
              {mostrarError('telefono') && !validacion.telefono.valido && (
                <p className="mt-1 text-[11px] font-medium text-rose-600">{validacion.telefono.error}</p>
              )}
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
