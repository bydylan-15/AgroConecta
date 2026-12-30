import { useId, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { Sprout, Tractor, Store, ArrowRight, AlertCircle, LogOut } from 'lucide-react';
import { PROVINCIAS_RD } from '../utils/constants';
import {
  formatearInputTelefonoRD,
  validarNombreEstricto,
  validarTelefonoEstrictoRD,
} from '../utils/validators';

export default function CompletarPerfil() {
  const { user, completarPerfilGoogle, logout } = useAuth();
  const navigate = useNavigate();

  const [form, setForm] = useState({
    nombre: user?.displayName || '',
    rol: 'agricultor',
    telefono: '',
    ubicacion: 'Constanza',
  });
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const nombreId = useId();
  const telId = useId();
  const ubicacionId = useId();

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (submitting) return;
    setError('');
    const checkNombre = validarNombreEstricto(form.nombre);
    if (!checkNombre.valido) {
      setError(checkNombre.error);
      return;
    }
    const checkTel = validarTelefonoEstrictoRD(form.telefono, { obligatorio: true });
    if (!checkTel.valido) {
      setError(checkTel.error);
      return;
    }

    setSubmitting(true);
    try {
      await completarPerfilGoogle(form);
      navigate('/catalogo', { replace: true });
    } catch (err) {
      setError(err?.message || 'No se pudo guardar tu perfil.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-transparent px-4 py-10">
      <div className="bg-white p-7 sm:p-9 rounded-2xl shadow-card max-w-md w-full border border-tierra-200">
        <div className="flex items-center gap-2.5 mb-6">
          <div className="w-10 h-10 rounded-xl bg-agro-900 flex items-center justify-center text-agro-300">
            <Sprout className="w-5 h-5" />
          </div>
          <div>
            <h1 className="text-xl font-extrabold text-slate-900 leading-tight">Completa tu perfil</h1>
            <p className="text-xs text-slate-500">Último paso para operar en AgroConecta RD</p>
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
            <legend className="block text-xs font-semibold text-slate-700 mb-1.5">Tu rol en la plataforma</legend>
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
              type="text"
              autoComplete="name"
              required
              value={form.nombre}
              onChange={(e) => setForm({ ...form, nombre: e.target.value })}
              className="w-full border border-slate-300 rounded-xl px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-agro-600/30 focus:border-agro-600"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label htmlFor={telId} className="block text-xs font-semibold text-slate-700 mb-1">
                Teléfono (RD)
              </label>
              <input
                id={telId}
                type="tel"
                inputMode="numeric"
                autoComplete="tel"
                maxLength={12}
                required
                placeholder="809-555-0142"
                value={form.telefono}
                onChange={(e) => setForm({ ...form, telefono: formatearInputTelefonoRD(e.target.value) })}
                className="w-full border border-slate-300 rounded-xl px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-agro-600/30 focus:border-agro-600"
              />
            </div>
            <div>
              <label htmlFor={ubicacionId} className="block text-xs font-semibold text-slate-700 mb-1">
                Provincia / Zona
              </label>
              <select
                id={ubicacionId}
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
            {submitting ? 'Guardando perfil…' : 'Entrar a AgroConecta'}
            {!submitting && <ArrowRight className="w-4 h-4" />}
          </button>
        </form>

        <button
          type="button"
          onClick={() => logout().then(() => navigate('/login'))}
          className="mt-4 w-full inline-flex items-center justify-center gap-1.5 text-xs font-semibold text-slate-500 hover:text-rose-700 py-1.5 cursor-pointer"
        >
          <LogOut className="w-3.5 h-3.5" />
          Cerrar sesión y usar otra cuenta
        </button>
      </div>
    </div>
  );
}
