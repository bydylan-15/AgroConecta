import { useActionState, useEffect, useId, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { isFirebaseConfigured } from '../../services/firebase';
import {
  UserRound,
  Camera,
  ChevronDown,
  LogOut,
  Tractor,
  Store,
  Trash2,
  X,
  CheckCircle2,
  AlertCircle,
  Save,
} from 'lucide-react';

const PROVINCIAS_RD = [
  'Santo Domingo',
  'San Cristóbal',
  'Constanza',
  'La Vega',
  'Baní',
  'Santiago',
  'Azua',
  'Moca',
];

const DEFAULT_AVATAR = `${import.meta.env.BASE_URL}usuario.png`;

export default function ProfileMenu() {
  const {
    userData,
    identificador,
    estadoCuentas,
    entrarModoDemo,
    logout,
    actualizarPerfil,
    actualizarFotoPerfil,
    eliminarPerfil,
  } = useAuth();
  const navigate = useNavigate();

  const menuId = useId();
  const tituloModalId = useId();
  const tituloConfirmId = useId();
  const fotoInputId = useId();
  const nombreId = useId();
  const correoId = useId();
  const telefonoId = useId();
  const ubicacionId = useId();

  const menuContainerRef = useRef(null);
  const triggerBtnRef = useRef(null);
  const modalRef = useRef(null);
  const confirmRef = useRef(null);

  const [menuAbierto, setMenuAbierto] = useState(false);
  const [modalAbierto, setModalAbierto] = useState(false);
  const [confirmAbierto, setConfirmAbierto] = useState(false);

  const [form, setForm] = useState({
    nombre: '',
    correo: '',
    telefono: '',
    ubicacion: 'Constanza',
  });
  const [fotoPreview, setFotoPreview] = useState(DEFAULT_AVATAR);
  const [subiendoFoto, setSubiendoFoto] = useState(false);
  const [eliminando, setEliminando] = useState(false);
  const [mensaje, setMensaje] = useState(null); // { tipo: 'ok' | 'error', texto: string }

  // Cerrar menú al hacer clic fuera o presionar Escape
  useEffect(() => {
    if (!menuAbierto) return;

    const clicFuera = (e) => {
      if (!menuContainerRef.current?.contains(e.target)) {
        setMenuAbierto(false);
      }
    };

    const teclaEsc = (e) => {
      if (e.key === 'Escape') {
        setMenuAbierto(false);
        triggerBtnRef.current?.focus();
      }
    };

    document.addEventListener('pointerdown', clicFuera);
    document.addEventListener('keydown', teclaEsc);
    return () => {
      document.removeEventListener('pointerdown', clicFuera);
      document.removeEventListener('keydown', teclaEsc);
    };
  }, [menuAbierto]);

  // Sincronizar <dialog> del modal principal
  useEffect(() => {
    const dialog = modalRef.current;
    if (!dialog) return;
    if (modalAbierto && !dialog.open) dialog.showModal();
    if (!modalAbierto && dialog.open) dialog.close();
  }, [modalAbierto]);

  // Sincronizar <dialog> de confirmación de borrado
  useEffect(() => {
    const dialog = confirmRef.current;
    if (!dialog) return;
    if (confirmAbierto && !dialog.open) dialog.showModal();
    if (!confirmAbierto && dialog.open) dialog.close();
  }, [confirmAbierto]);

  // Escuchar evento global para abrir el modal desde el menú móvil
  useEffect(() => {
    const onAbrirPerfil = () => abrirPerfil();
    window.addEventListener('agro:abrir-perfil', onAbrirPerfil);
    return () => window.removeEventListener('agro:abrir-perfil', onAbrirPerfil);
  });

  function cargarPerfilActual() {
    setForm({
      nombre: userData?.nombre ?? '',
      correo: userData?.correo ?? '',
      telefono: userData?.telefono ?? '',
      ubicacion: userData?.ubicacion ?? 'Constanza',
    });
    setFotoPreview(userData?.foto || DEFAULT_AVATAR);
  }

  function abrirPerfil() {
    setMenuAbierto(false);
    setMensaje(null);
    cargarPerfilActual();
    setModalAbierto(true);
  }

  function cerrarPerfil() {
    setConfirmAbierto(false);
    setModalAbierto(false);
    setMensaje(null);
  }

  function cambiarCuenta(rol) {
    setMenuAbierto(false);
    if (!isFirebaseConfigured) {
      entrarModoDemo(rol);
      navigate('/catalogo');
    } else {
      navigate(`/login?cuenta=${encodeURIComponent(rol)}`);
    }
  }

  async function cerrarSesion() {
    setMenuAbierto(false);
    await logout();
    navigate('/login');
  }

  // Guardar cambios usando useActionState (React 19)
  const [, guardarAction, guardando] = useActionState(async (_prev, formData) => {
    setMensaje(null);
    const datos = {
      nombre: String(formData.get('nombre') ?? '').trim(),
      correo: String(formData.get('correo') ?? '').trim(),
      telefono: String(formData.get('telefono') ?? '').trim(),
      ubicacion: String(formData.get('ubicacion') ?? '').trim(),
    };

    try {
      await actualizarPerfil(datos);
      setMensaje({ tipo: 'ok', texto: 'Perfil actualizado correctamente.' });
    } catch (err) {
      setMensaje({ tipo: 'error', texto: err.message || 'No se guardaron los cambios.' });
    }
    return null;
  }, null);

  async function cambiarFoto(event) {
    const input = event.target;
    const archivo = input.files?.[0];
    if (!archivo) return;

    if (!archivo.type.startsWith('image/')) {
      setMensaje({ tipo: 'error', texto: 'Por favor seleccione un formato de imagen válido.' });
      input.value = '';
      return;
    }

    setSubiendoFoto(true);
    setMensaje(null);

    try {
      const nuevaUrl = await actualizarFotoPerfil(archivo);
      setFotoPreview(nuevaUrl);
      setMensaje({ tipo: 'ok', texto: 'Foto de perfil actualizada correctamente.' });
    } catch (err) {
      setMensaje({ tipo: 'error', texto: err.message || 'No se pudo actualizar la foto de perfil.' });
    } finally {
      setSubiendoFoto(false);
      input.value = '';
    }
  }

  async function borrarPerfil() {
    setEliminando(true);
    setMensaje(null);
    try {
      await eliminarPerfil();
      setConfirmAbierto(false);
      setModalAbierto(false);
      navigate('/login');
    } catch (err) {
      setConfirmAbierto(false);
      setMensaje({ tipo: 'error', texto: err.message || 'No se pudo eliminar el perfil.' });
    } finally {
      setEliminando(false);
    }
  }

  const actualizarCampo = (campo) => (e) => {
    const valor = e.target.value;
    setForm((prev) => ({ ...prev, [campo]: valor }));
  };

  if (!userData) return null;

  const avatarActual = userData.foto || DEFAULT_AVATAR;

  return (
    <div className="perfil relative" ref={menuContainerRef}>
      {/* Botón del menú de perfil */}
      <button
        ref={triggerBtnRef}
        id="btnperfil"
        type="button"
        aria-haspopup="menu"
        aria-expanded={menuAbierto}
        aria-controls={menuId}
        onClick={() => setMenuAbierto((prev) => !prev)}
        className="flex items-center gap-2 pl-1 pr-2.5 py-1 rounded-full bg-agro-900/90 hover:bg-agro-800 border border-agro-700/80 text-white transition-colors cursor-pointer"
      >
        <img
          src={avatarActual}
          alt=""
          onError={(e) => {
            e.currentTarget.src = DEFAULT_AVATAR;
          }}
          className="w-7 h-7 rounded-full object-cover border border-agro-500/40 bg-slate-200 shrink-0"
        />
        <span className="hidden md:inline text-xs font-semibold max-w-[130px] truncate">
          {userData.nombre}
        </span>
        <ChevronDown
          className={`w-3.5 h-3.5 text-agro-300 transition-transform ${
            menuAbierto ? 'rotate-180' : ''
          }`}
        />
      </button>

      {/* Menú desplegable */}
      {menuAbierto && (
        <div
          id={menuId}
          role="menu"
          aria-labelledby="btnperfil"
          className="absolute right-0 top-[calc(100%+8px)] w-64 rounded-2xl bg-white text-slate-900 border border-tierra-200 shadow-card-hover p-2 z-[2000] animate-fade-up"
        >
          {/* Cuenta actual */}
          <div className="flex items-center gap-3 px-2.5 py-2.5 rounded-xl bg-tierra-50 border border-tierra-200/70 mb-1.5">
            <img
              src={avatarActual}
              alt="Avatar actual"
              onError={(e) => {
                e.currentTarget.src = DEFAULT_AVATAR;
              }}
              className="w-10 h-10 rounded-full object-cover border border-slate-200 shrink-0"
            />
            <div className="min-w-0">
              <p className="text-[11px] font-bold uppercase tracking-wider text-agro-700">
                Cuenta actual · {userData.rol}
              </p>
              <p className="text-xs font-bold text-slate-900 truncate">{userData.nombre}</p>
              <p className="text-[11px] text-slate-500 truncate">{userData.correo}</p>
            </div>
          </div>

          <button
            type="button"
            role="menuitem"
            onClick={abrirPerfil}
            className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-sm font-medium text-slate-800 hover:bg-agro-50 hover:text-agro-900 transition-colors cursor-pointer"
          >
            <UserRound className="w-4 h-4 text-agro-700" />
            Mi Perfil
          </button>

          <hr className="my-1.5 border-slate-100" />

          <div className="px-3 pt-1 pb-1 flex items-center justify-between gap-2">
            <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
              Cambiar de cuenta
            </p>
            <span className="text-[10px] font-semibold text-agro-700 bg-agro-50 px-1.5 py-0.5 rounded-md">
              {identificador?.cuentas?.length ?? 0}{' '}
              {(identificador?.cuentas?.length ?? 0) === 1 ? 'cuenta' : 'cuentas'}
            </span>
          </div>

          <p className="px-3 pb-1.5 text-[11px] text-slate-500">{estadoCuentas}</p>

          {(identificador?.cuentas ?? []).map((cuenta) => {
            const esActiva = userData.rol === cuenta.rol;
            const esAgricultor = cuenta.rol === 'agricultor';
            return (
              <button
                key={cuenta.id}
                type="button"
                role="menuitem"
                onClick={() => cambiarCuenta(cuenta.rol)}
                className={`w-full flex items-center justify-between gap-2 px-3 py-2 rounded-xl text-sm font-medium transition-colors cursor-pointer ${
                  esActiva
                    ? esAgricultor
                      ? 'bg-agro-50 text-agro-900 font-semibold'
                      : 'bg-amber-50 text-amber-900 font-semibold'
                    : 'text-slate-700 hover:bg-slate-50'
                }`}
              >
                <span className="flex items-center gap-2.5 min-w-0">
                  {esAgricultor ? (
                    <Tractor className="w-4 h-4 text-agro-600 shrink-0" />
                  ) : (
                    <Store className="w-4 h-4 text-amber-600 shrink-0" />
                  )}
                  <span className="text-left min-w-0">
                    <span className="block truncate leading-tight">{cuenta.nombre}</span>
                    <span className="block text-[10px] text-slate-400 truncate leading-tight">
                      ID {cuenta.id} · {cuenta.etiqueta}
                    </span>
                  </span>
                </span>
                {esActiva && (
                  <span
                    className={`text-[10px] font-bold text-white px-1.5 py-0.5 rounded-md shrink-0 ${
                      esAgricultor ? 'bg-agro-600' : 'bg-amber-600'
                    }`}
                  >
                    Activa
                  </span>
                )}
              </button>
            );
          })}

          <hr className="my-1.5 border-slate-100" />

          <button
            type="button"
            role="menuitem"
            onClick={cerrarSesion}
            className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-sm font-semibold text-rose-600 hover:bg-rose-50 transition-colors cursor-pointer"
          >
            <LogOut className="w-4 h-4" />
            Cerrar sesión
          </button>
        </div>
      )}

      {/* Modal Mi Perfil (<dialog> nativo) */}
      <dialog
        ref={modalRef}
        id="modalPerfil"
        aria-labelledby={tituloModalId}
        onCancel={(e) => {
          e.preventDefault();
          cerrarPerfil();
        }}
        onClick={(e) => {
          if (e.target === modalRef.current) cerrarPerfil();
        }}
        className="p-0 bg-transparent border-none backdrop:bg-black/60 backdrop:backdrop-blur-[2px] max-w-[calc(100%-32px)] w-[400px] m-auto"
      >
        <div className="bg-white rounded-2xl shadow-2xl p-6 max-h-[85vh] overflow-y-auto text-slate-900 border border-tierra-200 relative">
          <button
            type="button"
            onClick={cerrarPerfil}
            aria-label="Cerrar"
            className="absolute top-4 right-4 p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>

          <div className="mb-4 pr-8">
            <h2 id={tituloModalId} className="text-xl font-extrabold text-slate-900">
              Mi Perfil
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Cuenta {userData.rol === 'agricultor' ? 'Agricultor' : 'Comprador'}
              {!isFirebaseConfigured ? ' · Guardado en modo demo local' : ''}
            </p>
          </div>

          {mensaje && (
            <div
              role={mensaje.tipo === 'error' ? 'alert' : 'status'}
              className={`flex items-center gap-2 px-3 py-2.5 rounded-xl text-xs font-medium mb-4 border ${
                mensaje.tipo === 'ok'
                  ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                  : 'bg-rose-50 text-rose-700 border-rose-200'
              }`}
            >
              {mensaje.tipo === 'ok' ? (
                <CheckCircle2 className="w-4 h-4 shrink-0" />
              ) : (
                <AlertCircle className="w-4 h-4 shrink-0" />
              )}
              <span>{mensaje.texto}</span>
            </div>
          )}

          <form action={guardarAction} className="space-y-3.5">
            {/* Avatar + selector de imagen */}
            <div className="flex flex-col items-center pb-2">
              <div className="relative group">
                <img
                  id="fotodePerfil"
                  src={fotoPreview || DEFAULT_AVATAR}
                  alt="foto de perfil"
                  onError={(e) => {
                    e.currentTarget.src = DEFAULT_AVATAR;
                  }}
                  className="w-[100px] h-[100px] rounded-full object-cover border-2 border-agro-200 shadow-sm bg-slate-100"
                />
                <label
                  htmlFor={fotoInputId}
                  title="Cambiar foto de perfil"
                  className="absolute bottom-0 right-0 w-8 h-8 rounded-full bg-agro-700 hover:bg-agro-800 text-white flex items-center justify-center shadow-md border-2 border-white cursor-pointer transition-colors"
                >
                  <Camera className="w-4 h-4" />
                </label>
              </div>
              <input
                type="file"
                id={fotoInputId}
                accept="image/*"
                disabled={subiendoFoto}
                onChange={cambiarFoto}
                className="sr-only"
              />
              <label
                htmlFor={fotoInputId}
                className="mt-2 text-xs font-semibold text-agro-700 hover:underline cursor-pointer"
              >
                {subiendoFoto ? 'Subiendo foto…' : 'Cambiar foto de perfil'}
              </label>
            </div>

            <div>
              <label htmlFor={nombreId} className="block text-xs font-semibold text-slate-700 mb-1">
                Nombre Completo
              </label>
              <input
                type="text"
                id={nombreId}
                name="nombre"
                required
                autoComplete="name"
                value={form.nombre}
                onChange={actualizarCampo('nombre')}
                className="w-full border border-slate-300 rounded-xl px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-agro-600/30 focus:border-agro-600"
              />
            </div>

            <div>
              <label htmlFor={correoId} className="block text-xs font-semibold text-slate-700 mb-1">
                Correo Electrónico
              </label>
              <input
                type="email"
                id={correoId}
                name="correo"
                required
                autoComplete="email"
                value={form.correo}
                onChange={actualizarCampo('correo')}
                className="w-full border border-slate-300 rounded-xl px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-agro-600/30 focus:border-agro-600"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label htmlFor={telefonoId} className="block text-xs font-semibold text-slate-700 mb-1">
                  Teléfono
                </label>
                <input
                  type="tel"
                  id={telefonoId}
                  name="telefono"
                  autoComplete="tel"
                  placeholder="809-000-0000"
                  value={form.telefono}
                  onChange={actualizarCampo('telefono')}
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
                  onChange={actualizarCampo('ubicacion')}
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

            <div className="pt-3 border-t border-slate-100 flex flex-wrap items-center justify-between gap-2">
              <button
                type="button"
                disabled={guardando || eliminando}
                onClick={() => setConfirmAbierto(true)}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold text-rose-600 border border-rose-200 hover:bg-rose-50 transition-colors cursor-pointer disabled:opacity-60"
              >
                <Trash2 className="w-3.5 h-3.5" />
                Eliminar perfil
              </button>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={cerrarPerfil}
                  className="px-3.5 py-2 rounded-xl text-xs font-semibold text-slate-700 border border-slate-300 hover:bg-slate-50 transition-colors cursor-pointer"
                >
                  Cerrar
                </button>
                <button
                  type="submit"
                  disabled={guardando || subiendoFoto}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold bg-agro-700 hover:bg-agro-800 text-white transition-colors cursor-pointer disabled:opacity-60"
                >
                  <Save className="w-3.5 h-3.5" />
                  {guardando ? 'Guardando…' : 'Guardar Cambios'}
                </button>
              </div>
            </div>
          </form>
        </div>
      </dialog>

      {/* Diálogo de confirmación para borrar perfil */}
      <dialog
        ref={confirmRef}
        aria-labelledby={tituloConfirmId}
        onCancel={(e) => {
          e.preventDefault();
          if (!eliminando) setConfirmAbierto(false);
        }}
        onClick={(e) => {
          if (!eliminando && e.target === confirmRef.current) {
            setConfirmAbierto(false);
          }
        }}
        className="p-0 bg-transparent border-none backdrop:bg-black/60 max-w-[calc(100%-32px)] w-[360px] m-auto"
      >
        <div className="bg-white rounded-2xl shadow-2xl p-6 text-slate-900 border border-tierra-200">
          <h3 id={tituloConfirmId} className="text-lg font-extrabold text-slate-900">
            Eliminar perfil
          </h3>
          <p className="text-sm text-slate-600 mt-2 mb-5 leading-relaxed">
            ¿Está seguro de que desea borrar su perfil? Esta acción no se puede deshacer.
          </p>
          <div className="flex justify-end gap-2">
            <button
              type="button"
              disabled={eliminando}
              onClick={() => setConfirmAbierto(false)}
              className="px-4 py-2 rounded-xl text-xs font-semibold text-slate-700 border border-slate-300 hover:bg-slate-50 cursor-pointer disabled:opacity-60"
            >
              Cancelar
            </button>
            <button
              type="button"
              disabled={eliminando}
              onClick={borrarPerfil}
              className="px-4 py-2 rounded-xl text-xs font-bold bg-rose-600 hover:bg-rose-700 text-white cursor-pointer disabled:opacity-60"
            >
              {eliminando ? 'Eliminando…' : 'Sí, eliminar'}
            </button>
          </div>
        </div>
      </dialog>
    </div>
  );
}
