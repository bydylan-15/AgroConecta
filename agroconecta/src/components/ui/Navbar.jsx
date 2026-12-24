import { useState } from 'react';
import { NavLink, Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { resetearProductosDemo } from '../../services/productosService';
import { resetearComercioDemo } from '../../services/comercioService';
import { isFirebaseConfigured } from '../../services/firebase';
import {
  Sprout,
  LogOut,
  LayoutDashboard,
  ShoppingBag,
  FileText,
  PackageCheck,
  RefreshCw,
  RotateCcw,
  Menu,
  X,
} from 'lucide-react';

const NAV_ITEMS = [
  { to: '/catalogo', label: 'Catálogo', icon: ShoppingBag },
  { to: '/solicitudes', label: 'Solicitudes y Match', icon: FileText },
  { to: '/pedidos', label: 'Mis Pedidos', icon: PackageCheck },
  { to: '/dashboard', label: 'Análisis y Sensores', icon: LayoutDashboard },
];

export default function Navbar() {
  const { userData, logout, entrarModoDemo } = useAuth();
  const navigate = useNavigate();
  const [menuAbierto, setMenuAbierto] = useState(false);

  const handleLogout = async () => {
    setMenuAbierto(false);
    await logout();
    navigate('/login');
  };

  const alternarRolDemo = () => {
    const nuevoRol = userData?.rol === 'agricultor' ? 'comprador' : 'agricultor';
    entrarModoDemo(nuevoRol);
  };

  const reiniciarDemo = () => {
    resetearProductosDemo();
    resetearComercioDemo();
    window.location.reload();
  };

  return (
    <header className="sticky top-0 z-50 bg-agro-950/95 backdrop-blur-md text-white border-b border-agro-800/80 shadow-sm">
      <div className="max-w-7xl mx-auto px-3 sm:px-6 h-16 flex items-center justify-between gap-2 sm:gap-4">
        <Link to="/catalogo" className="flex items-center gap-2 shrink-0 group min-w-0">
          <div className="w-8 h-8 sm:w-9 sm:h-9 rounded-xl bg-agro-700/80 border border-agro-500/40 flex items-center justify-center group-hover:bg-agro-600 transition-colors shrink-0">
            <Sprout className="w-4 h-4 sm:w-5 sm:h-5 text-agro-300" />
          </div>
          <div className="leading-tight min-w-0">
            <div className="flex items-center gap-1.5 font-extrabold text-sm sm:text-base tracking-tight">
              <span className="truncate">AgroConecta</span>
              <span className="text-[10px] font-bold uppercase tracking-wider bg-amber-500/20 text-amber-300 border border-amber-400/30 px-1.5 py-0.5 rounded-md">
                RD
              </span>
            </div>
            <span className="hidden sm:block text-[11px] text-agro-200/75 font-medium">
              Del campo al mercado
            </span>
          </div>
        </Link>

        {/* Desktop Nav */}
        {userData && (
          <nav className="hidden lg:flex items-center gap-1 bg-agro-900/70 border border-agro-800 rounded-xl p-1">
            {NAV_ITEMS.map(({ to, label, icon: Icon }) => (
              <NavLink
                key={to}
                to={to}
                className={({ isActive }) =>
                  `flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                    isActive
                      ? 'bg-white text-agro-950 shadow-xs'
                      : 'text-agro-100/85 hover:text-white hover:bg-agro-800/70'
                  }`
                }
              >
                <Icon className="w-3.5 h-3.5" />
                {label}
              </NavLink>
            ))}
          </nav>
        )}

        {/* Right Actions */}
        {userData && (
          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            <button
              type="button"
              onClick={alternarRolDemo}
              title="Alternar rol en vivo entre Agricultor y Comprador"
              className={`flex items-center gap-1.5 text-xs font-bold px-2.5 sm:px-3 py-1.5 rounded-lg border transition-all cursor-pointer ${
                userData.rol === 'agricultor'
                  ? 'bg-agro-600 hover:bg-agro-500 border-agro-400/50 text-white'
                  : 'bg-amber-600 hover:bg-amber-500 border-amber-400/50 text-white'
              }`}
            >
              <RefreshCw className="w-3.5 h-3.5 shrink-0" />
              <span className="capitalize">{userData.rol}</span>
            </button>

            <span className="hidden xl:inline text-xs font-medium text-agro-100/90 max-w-[160px] truncate">
              {userData.nombre}
            </span>

            {!isFirebaseConfigured && (
              <button
                type="button"
                onClick={reiniciarDemo}
                title="Restaurar datos iniciales de demostración"
                className="hidden sm:inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-medium text-agro-200 hover:text-white hover:bg-agro-800 border border-agro-800 transition-colors cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span className="hidden md:inline">Reiniciar</span>
              </button>
            )}

            <button
              type="button"
              onClick={handleLogout}
              title="Cerrar sesión"
              className="hidden sm:inline-flex p-2 rounded-lg text-rose-300 hover:text-white hover:bg-rose-500/20 border border-transparent hover:border-rose-400/30 transition-colors cursor-pointer"
            >
              <LogOut className="w-4 h-4" />
            </button>

            <button
              type="button"
              onClick={() => setMenuAbierto((v) => !v)}
              aria-label="Abrir menú de navegación"
              className="lg:hidden p-2 rounded-lg text-agro-100 hover:bg-agro-800 cursor-pointer"
            >
              {menuAbierto ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        )}
      </div>

      {/* Mobile Drawer */}
      {userData && menuAbierto && (
        <div className="lg:hidden border-t border-agro-800 bg-agro-950 px-4 py-3 space-y-1.5 animate-fade-up">
          <div className="px-3 py-2 rounded-lg bg-agro-900/70 text-xs text-agro-100 flex items-center justify-between mb-2">
            <span className="truncate mr-2">Perfil: <strong>{userData.nombre}</strong></span>
            <span className="uppercase text-amber-300 font-bold shrink-0">{userData.rol}</span>
          </div>
          {NAV_ITEMS.map(({ to, label, icon: Icon }) => (
            <NavLink
              key={to}
              to={to}
              onClick={() => setMenuAbierto(false)}
              className={({ isActive }) =>
                `flex items-center gap-2.5 px-3 py-2.5 rounded-lg text-sm font-semibold transition-colors ${
                  isActive ? 'bg-white text-agro-950' : 'text-agro-100 hover:bg-agro-900'
                }`
              }
            >
              <Icon className="w-4 h-4" />
              {label}
            </NavLink>
          ))}
          {!isFirebaseConfigured && (
            <button
              type="button"
              onClick={reiniciarDemo}
              className="w-full flex items-center gap-2.5 px-3 py-2.5 rounded-lg text-sm font-medium text-amber-300 hover:bg-agro-900 cursor-pointer"
            >
              <RotateCcw className="w-4 h-4" />
              Restaurar datos demo
            </button>
          )}
          <button
            type="button"
            onClick={handleLogout}
            className="w-full flex items-center gap-2.5 px-3 py-2.5 rounded-lg text-sm font-medium text-rose-300 hover:bg-rose-500/15 cursor-pointer"
          >
            <LogOut className="w-4 h-4" />
            Cerrar sesión
          </button>
        </div>
      )}
    </header>
  );
}
