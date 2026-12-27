import { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { Link, useNavigate } from 'react-router-dom';
import { Sprout, Sparkles, ShieldCheck, BarChart3, ArrowRight, Store, Tractor } from 'lucide-react';

export default function Login() {
  const [correo, setCorreo] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const { login, entrarModoDemo } = useAuth();
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      setError('');
      await login(correo, password);
      navigate('/catalogo');
    } catch {
      setError('Credenciales inválidas. Verifica correo y contraseña.');
    }
  };

  const accesoRapido = (rol) => {
    entrarModoDemo(rol);
    navigate('/catalogo');
  };

  return (
    <div className="min-h-screen grid grid-cols-1 lg:grid-cols-12 bg-tierra-50">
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
            <h2 className="text-2xl font-extrabold text-slate-900 tracking-tight">Iniciar sesión</h2>
            <p className="text-sm text-slate-500 mt-1">Accede a tu panel comercial o prueba la demostración en vivo</p>
          </div>

          {/* 1-Click Hackathon Demo Box */}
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
            <p className="text-[11px] text-agro-800/80 mt-2">
              También podrás cambiar de cuenta entre Agricultor y Comprador desde el menú de perfil en la barra superior.
            </p>
          </div>

          {error && (
            <div className="bg-rose-50 border border-rose-200 text-rose-700 px-3.5 py-2.5 rounded-xl text-xs font-medium mb-4">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">Correo electrónico</label>
              <input
                type="email"
                required
                value={correo}
                onChange={(e) => setCorreo(e.target.value)}
                className="w-full border border-slate-300 rounded-xl px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-agro-600/30 focus:border-agro-600"
                placeholder="productor@agro.do"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">Contraseña</label>
              <input
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full border border-slate-300 rounded-xl px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-agro-600/30 focus:border-agro-600"
                placeholder="••••••••"
              />
            </div>

            <button
              type="submit"
              className="w-full inline-flex items-center justify-center gap-2 bg-agro-600 hover:bg-agro-700 text-white font-bold text-sm py-2.5 rounded-xl transition-colors shadow-xs cursor-pointer"
            >
              Continuar a la plataforma
              <ArrowRight className="w-4 h-4" />
            </button>
          </form>

          <p className="mt-6 text-center text-sm text-slate-600">
            ¿Nuevo en AgroConecta?{' '}
            <Link to="/register" className="text-agro-700 font-bold hover:underline">
              Crear cuenta
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}
