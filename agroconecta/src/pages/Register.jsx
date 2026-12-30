import { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { Link, useNavigate } from 'react-router-dom';
import { Sprout, Tractor, Store, ArrowRight } from 'lucide-react';

const PROVINCIAS_RD = ['Santo Domingo', 'San Cristóbal', 'Constanza', 'La Vega', 'Baní', 'Santiago', 'Azua', 'Moca'];

export default function Register() {
  const [form, setForm] = useState({
    nombre: '',
    correo: '',
    password: '',
    rol: 'agricultor',
    telefono: '',
    ubicacion: 'Constanza',
  });
  const [error, setError] = useState('');
  const { register } = useAuth();
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      setError('');
      await register(form);
      navigate('/catalogo');
    } catch (err) {
      setError('Error al registrar: ' + err.message);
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
            <h1 className="text-xl font-extrabold text-slate-900 leading-tight">Crear cuenta</h1>
            <p className="text-xs text-slate-500">Elige tu perfil comercial en AgroConecta RD</p>
          </div>
        </div>

        {error && (
          <div className="bg-rose-50 border border-rose-200 text-rose-700 p-3 rounded-xl text-xs font-medium mb-4">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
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

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Nombre o Razón Social</label>
            <input
              type="text"
              required
              placeholder="Ej. Finquita Valle Verde o Restaurante El Conuco"
              value={form.nombre}
              onChange={(e) => setForm({ ...form, nombre: e.target.value })}
              className="w-full border border-slate-300 rounded-xl px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-agro-600/30 focus:border-agro-600"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Correo electrónico</label>
            <input
              type="email"
              required
              placeholder="correo@ejemplo.com"
              value={form.correo}
              onChange={(e) => setForm({ ...form, correo: e.target.value })}
              className="w-full border border-slate-300 rounded-xl px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-agro-600/30 focus:border-agro-600"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Contraseña</label>
            <input
              type="password"
              required
              placeholder="Mínimo 6 caracteres"
              value={form.password}
              onChange={(e) => setForm({ ...form, password: e.target.value })}
              className="w-full border border-slate-300 rounded-xl px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-agro-600/30 focus:border-agro-600"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Teléfono</label>
              <input
                type="tel"
                required
                placeholder="809-000-0000"
                value={form.telefono}
                onChange={(e) => setForm({ ...form, telefono: e.target.value })}
                className="w-full border border-slate-300 rounded-xl px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-agro-600/30 focus:border-agro-600"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Provincia / Zona</label>
              <select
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
            className="w-full inline-flex items-center justify-center gap-2 bg-agro-700 hover:bg-agro-800 text-white font-bold text-sm py-2.5 rounded-xl transition-colors cursor-pointer"
          >
            Completar registro
            <ArrowRight className="w-4 h-4" />
          </button>
        </form>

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
