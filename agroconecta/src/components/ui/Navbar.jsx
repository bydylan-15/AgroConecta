import { useEffect, useId, useRef, useState } from 'react';
import { NavLink, Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import PerfilModal from './PerfilModal';
import {
  marcarNotificacionLeida,
  marcarTodasNotificacionesLeidas,
  obtenerNotificacionesUsuario,
} from '../../services/notificacionesService';
import {
  Sprout,
  LogOut,
  LayoutDashboard,
  ShoppingBag,
  FileText,
  PackageCheck,
  Menu,
  X,
  ChevronDown,
  Tractor,
  Store,
  Check,
  UserCog,
  Star,
  Bell,
  Flame,
  Handshake,
  CheckCheck,
} from 'lucide-react';

const BASE_NAV_ITEMS = [
  { to: '/catalogo', label: 'Catálogo', icon: ShoppingBag },
  { to: '/solicitudes', label: 'Solicitudes y Match', icon: FileText },
  { to: '/pedidos', label: 'Mis Pedidos', icon: PackageCheck },
];

export default function Navbar() {
  const { user, userData, perfilesDemo, isFirebaseConfigured, logout, entrarModoDemo } = useAuth();
  const navItems = [
    ...BASE_NAV_ITEMS,
    userData?.rol === 'comprador'
      ? { to: '/resenas', label: 'Reseñas y Productores', icon: Star }
      : { to: '/dashboard', label: 'Análisis y Sensores', icon: LayoutDashboard },
  ];
  const navigate = useNavigate();
  const location = useLocation();
  const [menuAbierto, setMenuAbierto] = useState(false);
  const [perfilAbierto, setPerfilAbierto] = useState(false);
  const [notifsAbierto, setNotifsAbierto] = useState(false);
  const [notificaciones, setNotificaciones] = useState([]);
  const [modalPerfilAbierto, setModalPerfilAbierto] = useState(false);
  const perfilRef = useRef(null);
  const notifsRef = useRef(null);
  const triggerRef = useRef(null);
  const menuPerfilRef = useRef(null);
  const abrirPorTecladoRef = useRef(false);
  const triggerId = useId();
  const menuPerfilId = useId();

  const cerrarPerfil = ({ restaurarFoco = false } = {}) => {
    setPerfilAbierto(false);
    if (restaurarFoco) {
      triggerRef.current?.focus();
    }
  };

  useEffect(() => {
    if (!userData?.uid) return;
    let activo = true;
    obtenerNotificacionesUsuario(userData).then((lista) => {
      if (activo) setNotificaciones(lista);
    });
    return () => {
      activo = false;
    };
  }, [userData, location.pathname]);

  useEffect(() => {
    if (!notifsAbierto) return;
    const handlePointerDown = (e) => {
      if (notifsRef.current && !notifsRef.current.contains(e.target)) {
        setNotifsAbierto(false);
      }
    };
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') setNotifsAbierto(false);
    };
    document.addEventListener('pointerdown', handlePointerDown);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('pointerdown', handlePointerDown);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [notifsAbierto]);

  const noLeidas = notificaciones.filter((n) => !n.leida).length;

  const handleAbrirNotif = (item) => {
    marcarNotificacionLeida(userData?.uid, item.id);
    setNotificaciones((prev) => prev.map((n) => (n.id === item.id ? { ...n, leida: true } : n)));
    setNotifsAbierto(false);
    navigate(item.ruta);
  };

  const handleMarcarTodasLeidas = () => {
    marcarTodasNotificacionesLeidas(
      userData?.uid,
      notificaciones.map((n) => n.id)
    );
    setNotificaciones((prev) => prev.map((n) => ({ ...n, leida: true })));
  };

  useEffect(() => {
    if (!perfilAbierto) return;

    if (abrirPorTecladoRef.current) {
      abrirPorTecladoRef.current = false;
      const firstItem = menuPerfilRef.current?.querySelector('button:not(:disabled)');
      firstItem?.focus();
    }

    const handlePointerDown = (e) => {
      if (perfilRef.current && !perfilRef.current.contains(e.target)) {
        setPerfilAbierto(false);
      }
    };

    const handleFocusIn = (e) => {
      if (perfilRef.current && !perfilRef.current.contains(e.target)) {
        setPerfilAbierto(false);
      }
    };

    document.addEventListener('pointerdown', handlePointerDown);
    document.addEventListener('focusin', handleFocusIn);
    return () => {
      document.removeEventListener('pointerdown', handlePointerDown);
      document.removeEventListener('focusin', handleFocusIn);
    };
  }, [perfilAbierto]);

  const handleTriggerKeyDown = (e) => {
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      if (!perfilAbierto) {
        abrirPorTecladoRef.current = true;
        setPerfilAbierto(true);
      } else {
        const firstItem = menuPerfilRef.current?.querySelector('button:not(:disabled)');
        firstItem?.focus();
      }
    } else if (e.key === 'Enter' || e.key === ' ') {
      if (!perfilAbierto) {
        abrirPorTecladoRef.current = true;
      }
    } else if (e.key === 'Escape' && perfilAbierto) {
      e.preventDefault();
      cerrarPerfil({ restaurarFoco: true });
    }
  };

  const handleMenuKeyDown = (e) => {
    const items = [...(menuPerfilRef.current?.querySelectorAll('button:not(:disabled)') || [])];
    if (!items.length) return;
    const idx = items.indexOf(document.activeElement);

    if (e.key === 'Escape') {
      e.preventDefault();
      cerrarPerfil({ restaurarFoco: true });
    } else if (e.key === 'Tab') {
      setPerfilAbierto(false);
    } else if (e.key === 'ArrowDown') {
      e.preventDefault();
      items[(idx + 1) % items.length].focus();
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      items[(idx - 1 + items.length) % items.length].focus();
    } else if (e.key === 'Home') {
      e.preventDefault();
      items[0].focus();
    } else if (e.key === 'End') {
      e.preventDefault();
      items[items.length - 1].focus();
    }
  };

  const handleLogout = async () => {
    setMenuAbierto(false);
    setPerfilAbierto(false);
    await logout();
    navigate('/login');
  };

  const handleCambiarCuenta = (rol) => {
    entrarModoDemo(rol);
    setPerfilAbierto(false);
    setMenuAbierto(false);
  };

  const handleAbrirModalPerfil = () => {
    setPerfilAbierto(false);
    setMenuAbierto(false);
    setModalPerfilAbierto(true);
  };

  const cuentasDemo = [
    {
      rol: 'agricultor',
      titulo: 'Agricultor',
      subtitulo: `${perfilesDemo?.agricultor?.nombre || 'Finquita Valle Verde'} · ${
        perfilesDemo?.agricultor?.correo || 'productor@agro.do'
      }`,
      fotoUrl: perfilesDemo?.agricultor?.fotoUrl || '',
      icon: Tractor,
      badgeClass: 'bg-agro-100 text-agro-800',
    },
    {
      rol: 'comprador',
      titulo: 'Comprador',
      subtitulo: `${perfilesDemo?.comprador?.nombre || 'Restaurante El Conuco'} · ${
        perfilesDemo?.comprador?.correo || 'comprador@agro.do'
      }`,
      fotoUrl: perfilesDemo?.comprador?.fotoUrl || '',
      icon: Store,
      badgeClass: 'bg-amber-100 text-amber-800',
    },
  ];

  const esAgricultor = userData?.rol === 'agricultor';
  const RolIcon = esAgricultor ? Tractor : Store;
  const correoActual = userData?.correo || user?.email || '';

  return (
    <>
      <header className="sticky top-0 z-50 bg-agro-950/95 backdrop-blur-md text-white border-b border-agro-800/80 shadow-sm">
        <div className="max-w-7xl mx-auto px-3.5 sm:px-6 h-16 flex items-center justify-between gap-3 sm:gap-4">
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
              {navItems.map(({ to, label, icon: Icon }) => (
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

          {/* Right Actions: Notifications Bell + Profile Switcher + Mobile Menu */}
          {userData && (
            <div className="flex items-center gap-2 shrink-0">
              {/* Notification Bell */}
              <div ref={notifsRef} className="relative">
                <button
                  type="button"
                  aria-label={`Notificaciones (${noLeidas} sin leer)`}
                  aria-expanded={notifsAbierto}
                  onClick={() => {
                    setPerfilAbierto(false);
                    setMenuAbierto(false);
                    setNotifsAbierto((v) => !v);
                  }}
                  className={`relative w-9 h-9 sm:w-auto sm:h-auto sm:p-2 flex items-center justify-center rounded-xl border transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-agro-400 ${
                    notifsAbierto
                      ? 'bg-agro-800 border-agro-400/60 text-white'
                      : 'bg-agro-900/80 hover:bg-agro-800/90 border-agro-700/80 text-agro-100'
                  }`}
                >
                  <Bell className="w-4 h-4" />
                  {noLeidas > 0 && (
                    <span className="absolute -top-1 -right-1 min-w-[18px] h-[18px] px-1 rounded-full bg-rose-500 text-white text-[10px] font-extrabold flex items-center justify-center border-2 border-agro-950 tabular-nums">
                      {noLeidas > 9 ? '9+' : noLeidas}
                    </span>
                  )}
                </button>

                {notifsAbierto && (
                  <div className="animate-fade-up fixed inset-x-3 top-[68px] sm:absolute sm:inset-x-auto sm:right-0 sm:top-full sm:mt-2 sm:w-80 rounded-2xl bg-white text-slate-900 border border-tierra-200 shadow-2xl overflow-hidden z-50">
                    <div className="px-4 py-3 bg-tierra-50 border-b border-tierra-200 flex items-center justify-between gap-2">
                      <span className="text-xs font-extrabold text-slate-900">
                        Notificaciones {noLeidas > 0 && <span className="text-rose-600">({noLeidas})</span>}
                      </span>
                      {noLeidas > 0 && (
                        <button
                          type="button"
                          onClick={handleMarcarTodasLeidas}
                          className="inline-flex items-center gap-1 text-[11px] font-bold text-agro-700 hover:underline cursor-pointer"
                        >
                          <CheckCheck className="w-3.5 h-3.5" />
                          Marcar leídas
                        </button>
                      )}
                    </div>

                    <div className="max-h-[65vh] sm:max-h-80 overflow-y-auto divide-y divide-tierra-100">
                      {notificaciones.length === 0 ? (
                        <p className="p-5 text-center text-xs text-slate-500">
                          Todo al día. No tienes alertas pendientes.
                        </p>
                      ) : (
                        notificaciones.map((n) => (
                          <button
                            key={n.id}
                            type="button"
                            onClick={() => handleAbrirNotif(n)}
                            className={`w-full text-left px-4 py-3 flex items-start gap-2.5 transition-colors cursor-pointer hover:bg-agro-50/60 ${
                              n.leida ? 'opacity-70' : 'bg-agro-50/35'
                            }`}
                          >
                            <span
                              className={`mt-0.5 p-1.5 rounded-lg shrink-0 ${
                                n.tipo === 'urgente'
                                  ? 'bg-rose-100 text-rose-700'
                                  : n.tipo === 'contraoferta'
                                  ? 'bg-amber-100 text-amber-700'
                                  : n.tipo === 'resena'
                                  ? 'bg-amber-50 text-amber-600'
                                  : 'bg-agro-100 text-agro-700'
                              }`}
                            >
                              {n.tipo === 'urgente' ? (
                                <Flame className="w-3.5 h-3.5" />
                              ) : n.tipo === 'contraoferta' ? (
                                <Handshake className="w-3.5 h-3.5" />
                              ) : n.tipo === 'resena' ? (
                                <Star className="w-3.5 h-3.5" />
                              ) : (
                                <Bell className="w-3.5 h-3.5" />
                              )}
                            </span>
                            <span className="min-w-0 flex-1">
                              <span className="block text-xs font-bold text-slate-900 leading-snug">
                                {n.titulo}
                              </span>
                              <span className="block text-[11px] text-slate-600 mt-0.5 leading-relaxed">
                                {n.detalle}
                              </span>
                            </span>
                            {!n.leida && <span className="w-2 h-2 rounded-full bg-agro-600 mt-1.5 shrink-0" />}
                          </button>
                        ))
                      )}
                    </div>
                  </div>
                )}
              </div>

              <div ref={perfilRef} className="relative">
                <button
                  ref={triggerRef}
                  id={triggerId}
                  type="button"
                  aria-label={`Perfil: ${userData.nombre} (${userData.rol})`}
                  aria-haspopup="menu"
                  aria-expanded={perfilAbierto}
                  aria-controls={menuPerfilId}
                  onClick={() => {
                    setMenuAbierto(false);
                    setNotifsAbierto(false);
                    setPerfilAbierto((v) => !v);
                  }}
                  onKeyDown={handleTriggerKeyDown}
                  className={`flex items-center gap-1 sm:gap-2 h-9 sm:h-auto pl-1 pr-1.5 sm:pl-2 sm:pr-3 sm:py-1.5 rounded-xl border text-left transition-all cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-agro-400 ${
                    perfilAbierto
                      ? 'bg-agro-800 border-agro-400/60 shadow-sm'
                      : 'bg-agro-900/80 hover:bg-agro-800/90 border-agro-700/80'
                  }`}
                >
                  {userData.fotoUrl ? (
                    <img
                      src={userData.fotoUrl}
                      alt={userData.nombre}
                      className="w-7 h-7 rounded-lg object-cover border border-agro-400/50 shrink-0"
                    />
                  ) : (
                    <span
                      className={`w-7 h-7 rounded-lg flex items-center justify-center shrink-0 ${
                        esAgricultor ? 'bg-agro-600 text-white' : 'bg-amber-600 text-white'
                      }`}
                    >
                      <RolIcon className="w-4 h-4" />
                    </span>
                  )}
                  <span className="hidden sm:block leading-tight max-w-[140px]">
                    <span className="block text-xs font-bold text-white truncate">{userData.nombre}</span>
                    <span className="block text-[10px] font-semibold uppercase tracking-wider text-agro-300">
                      {userData.rol}
                    </span>
                  </span>
                  <ChevronDown
                    aria-hidden="true"
                    className={`w-3.5 h-3.5 text-agro-200 transition-transform duration-150 shrink-0 ${
                      perfilAbierto ? 'rotate-180' : ''
                    }`}
                  />
                </button>

                {perfilAbierto && (
                  <div
                    ref={menuPerfilRef}
                    id={menuPerfilId}
                    role="menu"
                    aria-labelledby={triggerId}
                    onKeyDown={handleMenuKeyDown}
                    className="animate-fade-up fixed inset-x-3 top-[68px] sm:absolute sm:inset-x-auto sm:right-0 sm:top-full sm:mt-2 sm:w-72 rounded-2xl bg-white text-slate-900 border border-tierra-200 shadow-2xl p-2 z-50"
                  >
                    {/* Cuenta actual */}
                    <div className="px-3 py-2.5 rounded-xl bg-tierra-50 border border-tierra-200/70">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500">
                          Cuenta actual
                        </span>
                        <span
                          className={`text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full ${
                            esAgricultor
                              ? 'bg-agro-100 text-agro-800'
                              : 'bg-amber-100 text-amber-800'
                          }`}
                        >
                          {userData.rol}
                        </span>
                      </div>
                      <p className="text-sm font-extrabold text-slate-900 truncate mt-1">
                        {userData.nombre}
                      </p>
                      {correoActual && (
                        <p className="text-xs text-slate-500 truncate">{correoActual}</p>
                      )}
                      {userData.ubicacion && (
                        <p className="text-[11px] text-agro-700 font-medium mt-0.5">
                          Zona: {userData.ubicacion}
                        </p>
                      )}
                    </div>

                    {/* Abrir modal Mi Perfil */}
                    <button
                      type="button"
                      role="menuitem"
                      onClick={handleAbrirModalPerfil}
                      className="mt-1.5 w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-bold text-slate-800 hover:bg-agro-50 hover:text-agro-900 transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-agro-600/40"
                    >
                      <UserCog className="w-4 h-4 text-agro-700 shrink-0" />
                      Mi perfil y editar cuenta
                    </button>

                    {!isFirebaseConfigured && (
                      <>
                        <hr aria-hidden="true" className="my-2 border-tierra-200" />

                        {/* Cambiar de cuenta (solo modo demo) */}
                        <div role="group" aria-label="Cambiar de cuenta demo" className="space-y-1">
                          <div className="flex items-center justify-between px-3 pt-0.5 pb-1">
                            <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                              Cambiar cuenta
                            </p>
                            <span className="text-[10px] font-bold uppercase tracking-wider text-amber-700 bg-amber-50 border border-amber-200 px-1.5 py-0.5 rounded-md">
                              Demo
                            </span>
                          </div>
                          {cuentasDemo.map(({ rol, titulo, subtitulo, fotoUrl, icon: Icon, badgeClass }) => {
                            const activa = userData.rol === rol && (userData.uid === 'demo-agricultor' || userData.uid === 'demo-comprador');
                            return (
                              <button
                                key={rol}
                                type="button"
                                role="menuitemradio"
                                aria-checked={activa}
                                onClick={() => handleCambiarCuenta(rol)}
                                className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-left transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-agro-600/40 ${
                                  activa
                                    ? 'bg-agro-50 text-agro-950'
                                    : 'text-slate-700 hover:bg-tierra-50'
                                }`}
                              >
                                {fotoUrl ? (
                                  <img
                                    src={fotoUrl}
                                    alt={titulo}
                                    className="w-8 h-8 rounded-lg object-cover shrink-0 border border-tierra-200"
                                  />
                                ) : (
                                  <span
                                    className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 ${badgeClass}`}
                                  >
                                    <Icon className="w-4 h-4" />
                                  </span>
                                )}
                                <span className="min-w-0 flex-1">
                                  <span className="block text-xs font-bold leading-tight">{titulo}</span>
                                  <span className="block text-[11px] text-slate-500 truncate">
                                    {subtitulo}
                                  </span>
                                </span>
                                {activa && (
                                  <Check aria-hidden="true" className="w-4 h-4 text-agro-700 shrink-0" />
                                )}
                              </button>
                            );
                          })}
                        </div>
                      </>
                    )}

                    <hr aria-hidden="true" className="my-2 border-tierra-200" />

                    {/* Cerrar sesión */}
                    <button
                      type="button"
                      role="menuitem"
                      onClick={handleLogout}
                      className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-bold text-rose-700 hover:bg-rose-50 transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-500/40"
                    >
                      <LogOut className="w-4 h-4 shrink-0" />
                      Cerrar sesión
                    </button>
                  </div>
                )}
              </div>

              <button
                type="button"
                onClick={() => {
                  setPerfilAbierto(false);
                  setNotifsAbierto(false);
                  setMenuAbierto((v) => !v);
                }}
                aria-label="Abrir menú de navegación"
                aria-expanded={menuAbierto}
                className={`lg:hidden w-9 h-9 flex items-center justify-center rounded-xl border transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-agro-400 ${
                  menuAbierto
                    ? 'bg-agro-800 border-agro-400/60 text-white'
                    : 'bg-agro-900/80 hover:bg-agro-800/90 border-agro-700/80 text-agro-100'
                }`}
              >
                {menuAbierto ? <X className="w-4 h-4" /> : <Menu className="w-4 h-4" />}
              </button>
            </div>
          )}
        </div>

        {/* Mobile Drawer */}
        {userData && menuAbierto && (
          <div className="lg:hidden border-t border-agro-800 bg-agro-950 px-4 py-3 space-y-1.5 animate-fade-up">
            <div className="px-3 py-2 rounded-lg bg-agro-900/70 text-xs text-agro-100 flex items-center justify-between mb-2">
              <span className="truncate mr-2">
                Perfil: <strong>{userData.nombre}</strong>
              </span>
              <span className="uppercase text-amber-300 font-bold shrink-0">{userData.rol}</span>
            </div>
            {navItems.map(({ to, label, icon: Icon }) => (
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
            <button
              type="button"
              onClick={handleAbrirModalPerfil}
              className="w-full flex items-center gap-2.5 px-3 py-2.5 rounded-lg text-sm font-medium text-agro-100 hover:bg-agro-900 cursor-pointer"
            >
              <UserCog className="w-4 h-4" />
              Mi perfil y editar cuenta
            </button>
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

      {modalPerfilAbierto && (
        <PerfilModal abierto onCerrar={() => setModalPerfilAbierto(false)} />
      )}
    </>
  );
}
