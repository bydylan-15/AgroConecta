import { useEffect, useId, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { PROVINCIAS_RD } from '../../utils/constants';
import { formatearInputTelefonoRD } from '../../utils/validators';
import {
  Camera,
  CheckCircle2,
  AlertCircle,
  Trash2,
  X,
  Tractor,
  Store,
  Save,
  KeyRound,
  MailCheck,
  Eye,
  EyeOff,
} from 'lucide-react';

function esClickFuera(e, dialog) {
  const r = dialog.getBoundingClientRect();
  return e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom;
}

export default function PerfilModal({ abierto, onCerrar }) {
  const {
    user,
    userData,
    isFirebaseConfigured,
    actualizarPerfil,
    actualizarFotoPerfil,
    cambiarContrasena,
    reenviarVerificacion,
    eliminarPerfil,
  } = useAuth();
  const navigate = useNavigate();

  const tituloModalId = useId();
  const tituloConfirmId = useId();
  const fotoInputId = useId();
  const nombreId = useId();
  const correoId = useId();
  const telefonoId = useId();
  const ubicacionId = useId();
  const passActualId = useId();
  const passNuevaId = useId();
  const passEliminarId = useId();

  const modalRef = useRef(null);
  const confirmRef = useRef(null);
  const pressedOutsideModalRef = useRef(false);
  const pressedOutsideConfirmRef = useRef(false);

  const [pestana, setPestana] = useState('datos');
  const [form, setForm] = useState({
    nombre: userData?.nombre || '',
    correo: userData?.correo || user?.email || '',
    telefono: userData?.telefono || '',
    ubicacion: userData?.ubicacion || 'Constanza',
  });
  const [passActual, setPassActual] = useState('');
  const [passNueva, setPassNueva] = useState('');
  const [mostrarClaves, setMostrarClaves] = useState(false);
  const [passEliminar, setPassEliminar] = useState('');
  const [confirmAbierto, setConfirmAbierto] = useState(false);
  const [guardando, setGuardando] = useState(false);
  const [cambiandoPass, setCambiandoPass] = useState(false);
  const [subiendoFoto, setSubiendoFoto] = useState(false);
  const [enviandoVerif, setEnviandoVerif] = useState(false);
  const [eliminando, setEliminando] = useState(false);
  const [mensaje, setMensaje] = useState(null);

  useEffect(() => {
    const dialog = modalRef.current;
    if (!dialog) return;
    if (abierto && !dialog.open) dialog.showModal();
    if (!abierto && dialog.open) dialog.close();
  }, [abierto]);

  useEffect(() => {
    const dialog = confirmRef.current;
    if (!dialog) return;
    if (confirmAbierto && !dialog.open) dialog.showModal();
    if (!confirmAbierto && dialog.open) dialog.close();
  }, [confirmAbierto]);

  const cerrarTodo = () => {
    setConfirmAbierto(false);
    setPassEliminar('');
    setMensaje(null);
    onCerrar();
  };

  const handleGuardar = async (e) => {
    e.preventDefault();
    setMensaje(null);
    const datos = {
      nombre: form.nombre.trim(),
      correo: form.correo.trim(),
      telefono: form.telefono.trim(),
      ubicacion: form.ubicacion.trim(),
    };

    if (!datos.nombre || !datos.correo) {
      setMensaje({ tipo: 'error', texto: 'Nombre y correo electrónico son obligatorios.' });
      return;
    }

    setGuardando(true);
    try {
      const res = await actualizarPerfil(datos);
      setMensaje({
        tipo: 'ok',
        texto: res?.correoPendienteVerificacion
          ? 'Datos actualizados. Enviamos un enlace de verificación al nuevo correo para completar el cambio.'
          : 'Perfil actualizado correctamente.',
      });
    } catch (err) {
      setMensaje({ tipo: 'error', texto: err?.message || 'No se pudieron guardar los cambios.' });
    } finally {
      setGuardando(false);
    }
  };

  const handleCambiarPassword = async (e) => {
    e.preventDefault();
    setMensaje(null);
    setCambiandoPass(true);
    try {
      await cambiarContrasena(passActual, passNueva);
      setPassActual('');
      setPassNueva('');
      setMensaje({ tipo: 'ok', texto: 'Contraseña actualizada correctamente.' });
    } catch (err) {
      setMensaje({ tipo: 'error', texto: err?.message || 'No se pudo cambiar la contraseña.' });
    } finally {
      setCambiandoPass(false);
    }
  };

  const handleReenviarVerificacion = async () => {
    setEnviandoVerif(true);
    setMensaje(null);
    try {
      const msg = await reenviarVerificacion();
      setMensaje({ tipo: 'ok', texto: msg });
    } catch (err) {
      setMensaje({ tipo: 'error', texto: err?.message || 'No se pudo reenviar la verificación.' });
    } finally {
      setEnviandoVerif(false);
    }
  };

  const handleCambiarFoto = async (e) => {
    const input = e.target;
    const archivo = input.files?.[0];
    if (!archivo) return;

    setSubiendoFoto(true);
    setMensaje(null);
    try {
      await actualizarFotoPerfil(archivo);
      setMensaje({ tipo: 'ok', texto: 'Foto de perfil actualizada correctamente.' });
    } catch (err) {
      setMensaje({ tipo: 'error', texto: err?.message || 'No se pudo actualizar la foto de perfil.' });
    } finally {
      setSubiendoFoto(false);
      input.value = '';
    }
  };

  const handleConfirmarEliminar = async () => {
    setEliminando(true);
    setMensaje(null);
    try {
      await eliminarPerfil(passEliminar);
      setConfirmAbierto(false);
      setPassEliminar('');
      onCerrar();
      navigate('/login');
    } catch (err) {
      setConfirmAbierto(false);
      setMensaje({ tipo: 'error', texto: err?.message || 'No se pudo eliminar el perfil.' });
    } finally {
      setEliminando(false);
    }
  };

  const esAgricultor = userData?.rol === 'agricultor';
  const RolIcon = esAgricultor ? Tractor : Store;
  const soportaClosedBy = typeof HTMLDialogElement !== 'undefined' && 'closedBy' in HTMLDialogElement.prototype;
  const emailSinVerificar = isFirebaseConfigured && user && !user.emailVerified;

  return (
    <>
      <dialog
        ref={modalRef}
        aria-labelledby={tituloModalId}
        {...{ closedby: 'any' }}
        onClose={() => {
          setConfirmAbierto(false);
          setMensaje(null);
          onCerrar();
        }}
        onPointerDown={(e) => {
          if (!soportaClosedBy && modalRef.current) {
            pressedOutsideModalRef.current = esClickFuera(e, modalRef.current);
          }
        }}
        onPointerUp={(e) => {
          if (!soportaClosedBy && modalRef.current && pressedOutsideModalRef.current && esClickFuera(e, modalRef.current)) {
            cerrarTodo();
          }
          pressedOutsideModalRef.current = false;
        }}
        className="w-full max-w-md rounded-2xl bg-white text-slate-900 border border-tierra-200 shadow-2xl p-0 m-auto max-h-[88vh] overflow-y-auto"
      >
        <div className="p-6 space-y-5">
          {/* Header */}
          <div className="flex items-start justify-between gap-3 border-b border-tierra-100 pb-4">
            <div>
              <div className="flex items-center gap-1.5">
                <span
                  className={`inline-flex items-center gap-1 text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full ${
                    esAgricultor ? 'bg-agro-100 text-agro-800' : 'bg-amber-100 text-amber-800'
                  }`}
                >
                  <RolIcon className="w-3 h-3" />
                  {userData?.rol}
                </span>
                {emailSinVerificar && (
                  <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full bg-amber-50 text-amber-800 border border-amber-200">
                    Correo sin verificar
                  </span>
                )}
              </div>
              <h1 id={tituloModalId} className="text-xl font-extrabold text-slate-900 mt-1 leading-tight">
                Mi Perfil
              </h1>
              <p className="text-xs text-slate-500 mt-0.5">
                Gestiona tus datos comerciales, foto y seguridad de acceso.
              </p>
            </div>
            <button
              type="button"
              onClick={cerrarTodo}
              aria-label="Cerrar ventana de perfil"
              className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-tierra-100 transition-colors cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Section Tabs */}
          <div className="grid grid-cols-2 gap-1.5 p-1 bg-tierra-100 rounded-xl">
            <button
              type="button"
              onClick={() => {
                setPestana('datos');
                setMensaje(null);
              }}
              className={`py-1.5 px-3 rounded-lg text-xs font-bold transition-colors cursor-pointer ${
                pestana === 'datos' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Datos y foto
            </button>
            <button
              type="button"
              onClick={() => {
                setPestana('seguridad');
                setMensaje(null);
              }}
              className={`py-1.5 px-3 rounded-lg text-xs font-bold transition-colors cursor-pointer inline-flex items-center justify-center gap-1.5 ${
                pestana === 'seguridad' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <KeyRound className="w-3.5 h-3.5" />
              Seguridad
            </button>
          </div>

          {mensaje && (
            <div
              role={mensaje.tipo === 'error' ? 'alert' : 'status'}
              className={`flex items-center gap-2 px-3.5 py-2.5 rounded-xl text-xs font-semibold border ${
                mensaje.tipo === 'ok'
                  ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                  : 'bg-rose-50 text-rose-800 border-rose-200'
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

          {pestana === 'datos' ? (
            <>
              {/* Avatar + Upload */}
              <div className="flex items-center gap-4 p-3.5 rounded-2xl bg-tierra-50 border border-tierra-200/80">
                {userData?.fotoUrl ? (
                  <img
                    src={userData.fotoUrl}
                    alt={`Foto de ${userData.nombre}`}
                    className="w-16 h-16 rounded-full object-cover border-2 border-white shadow-sm shrink-0"
                  />
                ) : (
                  <div
                    className={`w-16 h-16 rounded-full flex items-center justify-center shrink-0 border-2 border-white shadow-sm ${
                      esAgricultor ? 'bg-agro-700 text-white' : 'bg-amber-600 text-white'
                    }`}
                  >
                    <RolIcon className="w-7 h-7" />
                  </div>
                )}

                <div className="min-w-0 flex-1">
                  <p className="text-sm font-bold text-slate-900 truncate">{userData?.nombre}</p>
                  <p className="text-xs text-slate-500 mb-2">JPG, PNG o WebP (máx. 2 MB)</p>
                  <label
                    htmlFor={fotoInputId}
                    className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold border transition-colors ${
                      subiendoFoto
                        ? 'bg-slate-100 text-slate-400 border-slate-200 cursor-not-allowed'
                        : 'bg-white hover:bg-agro-50 text-agro-900 border-agro-300 cursor-pointer'
                    }`}
                  >
                    <Camera className="w-3.5 h-3.5" />
                    {subiendoFoto ? 'Subiendo foto…' : 'Cambiar foto'}
                  </label>
                  <input
                    id={fotoInputId}
                    type="file"
                    accept="image/*"
                    disabled={subiendoFoto}
                    onChange={handleCambiarFoto}
                    className="sr-only"
                  />
                </div>
              </div>

              {/* Profile Form */}
              <form onSubmit={handleGuardar} className="space-y-3.5">
                <div>
                  <label htmlFor={nombreId} className="block text-xs font-semibold text-slate-700 mb-1">
                    Nombre o Razón Social
                  </label>
                  <input
                    id={nombreId}
                    name="nombre"
                    type="text"
                    autoComplete="name"
                    autoFocus
                    required
                    value={form.nombre}
                    onChange={(e) => setForm((prev) => ({ ...prev, nombre: e.target.value }))}
                    className="w-full border border-slate-300 rounded-xl px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-agro-600/30 focus:border-agro-600"
                  />
                </div>

                <div>
                  <label htmlFor={correoId} className="block text-xs font-semibold text-slate-700 mb-1">
                    Correo electrónico
                  </label>
                  <input
                    id={correoId}
                    name="correo"
                    type="email"
                    autoComplete="email"
                    spellCheck={false}
                    required
                    value={form.correo}
                    onChange={(e) => setForm((prev) => ({ ...prev, correo: e.target.value }))}
                    className="w-full border border-slate-300 rounded-xl px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-agro-600/30 focus:border-agro-600"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label htmlFor={telefonoId} className="block text-xs font-semibold text-slate-700 mb-1">
                      Teléfono (RD)
                    </label>
                    <input
                      id={telefonoId}
                      name="telefono"
                      type="tel"
                      inputMode="numeric"
                      maxLength={12}
                      autoComplete="tel"
                      placeholder="809-555-0142"
                      value={form.telefono}
                      onChange={(e) => setForm((prev) => ({ ...prev, telefono: formatearInputTelefonoRD(e.target.value) }))}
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
                      onChange={(e) => setForm((prev) => ({ ...prev, ubicacion: e.target.value }))}
                      className="w-full border border-slate-300 rounded-xl px-3 py-2.5 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-agro-600/30 focus:border-agro-600"
                    >
                      {PROVINCIAS_RD.map((prov) => (
                        <option key={prov} value={prov}>
                          {prov}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 pt-3 border-t border-tierra-100">
                  <button
                    type="button"
                    disabled={guardando || eliminando}
                    onClick={() => setConfirmAbierto(true)}
                    className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-rose-200 text-xs font-bold text-rose-700 hover:bg-rose-50 transition-colors cursor-pointer disabled:opacity-60"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    Eliminar perfil
                  </button>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={cerrarTodo}
                      className="px-3.5 py-2 rounded-xl border border-slate-300 text-xs font-semibold text-slate-700 hover:bg-slate-50 transition-colors cursor-pointer"
                    >
                      Cerrar
                    </button>
                    <button
                      type="submit"
                      disabled={guardando || subiendoFoto}
                      className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-agro-700 hover:bg-agro-800 text-white text-xs font-bold shadow-xs transition-colors cursor-pointer disabled:opacity-60"
                    >
                      <Save className="w-3.5 h-3.5" />
                      {guardando ? 'Guardando…' : 'Guardar cambios'}
                    </button>
                  </div>
                </div>
              </form>
            </>
          ) : (
            <div className="space-y-4">
              {emailSinVerificar && (
                <div className="p-3.5 rounded-xl bg-amber-50 border border-amber-200 flex items-center justify-between gap-3">
                  <div className="text-xs text-amber-900">
                    <p className="font-bold flex items-center gap-1.5">
                      <MailCheck className="w-4 h-4 shrink-0" />
                      Verifica tu correo electrónico
                    </p>
                    <p className="mt-0.5 text-amber-800/90">
                      Confirma tu correo para mayor seguridad en pedidos y recuperación de cuenta.
                    </p>
                  </div>
                  <button
                    type="button"
                    disabled={enviandoVerif}
                    onClick={handleReenviarVerificacion}
                    className="shrink-0 px-3 py-1.5 rounded-lg bg-amber-700 hover:bg-amber-800 text-white text-xs font-bold cursor-pointer disabled:opacity-60"
                  >
                    {enviandoVerif ? 'Enviando…' : 'Reenviar'}
                  </button>
                </div>
              )}

              <form onSubmit={handleCambiarPassword} className="space-y-3.5">
                <div>
                  <label htmlFor={passActualId} className="block text-xs font-semibold text-slate-700 mb-1">
                    Contraseña actual
                  </label>
                  <div className="relative">
                    <input
                      id={passActualId}
                      type={mostrarClaves ? 'text' : 'password'}
                      autoComplete="current-password"
                      required
                      value={passActual}
                      onChange={(e) => setPassActual(e.target.value)}
                      placeholder={isFirebaseConfigured ? 'Tu contraseña actual' : 'En cuentas demo: demo1234'}
                      className="w-full border border-slate-300 rounded-xl pl-3.5 pr-10 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-agro-600/30 focus:border-agro-600"
                    />
                    <button
                      type="button"
                      onClick={() => setMostrarClaves((v) => !v)}
                      aria-label={mostrarClaves ? 'Ocultar contraseñas' : 'Mostrar contraseñas'}
                      aria-pressed={mostrarClaves}
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-slate-500 hover:text-slate-800 cursor-pointer"
                    >
                      {mostrarClaves ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                </div>

                <div>
                  <label htmlFor={passNuevaId} className="block text-xs font-semibold text-slate-700 mb-1">
                    Nueva contraseña
                  </label>
                  <input
                    id={passNuevaId}
                    type={mostrarClaves ? 'text' : 'password'}
                    autoComplete="new-password"
                    minLength={6}
                    required
                    value={passNueva}
                    onChange={(e) => setPassNueva(e.target.value)}
                    placeholder="Mínimo 6 caracteres"
                    className="w-full border border-slate-300 rounded-xl px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-agro-600/30 focus:border-agro-600"
                  />
                </div>

                <div className="flex justify-end gap-2 pt-2 border-t border-tierra-100">
                  <button
                    type="button"
                    onClick={cerrarTodo}
                    className="px-3.5 py-2 rounded-xl border border-slate-300 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
                  >
                    Cerrar
                  </button>
                  <button
                    type="submit"
                    disabled={cambiandoPass}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-agro-700 hover:bg-agro-800 text-white text-xs font-bold cursor-pointer disabled:opacity-60"
                  >
                    <KeyRound className="w-3.5 h-3.5" />
                    {cambiandoPass ? 'Actualizando…' : 'Actualizar contraseña'}
                  </button>
                </div>
              </form>
            </div>
          )}
        </div>
      </dialog>

      {/* Confirmation Dialog for Deleting Profile */}
      <dialog
        ref={confirmRef}
        aria-labelledby={tituloConfirmId}
        onClose={() => {
          if (!eliminando) {
            setConfirmAbierto(false);
            setPassEliminar('');
          }
        }}
        onPointerDown={(e) => {
          if (!eliminando && confirmRef.current) {
            pressedOutsideConfirmRef.current = esClickFuera(e, confirmRef.current);
          }
        }}
        onPointerUp={(e) => {
          if (!eliminando && confirmRef.current && pressedOutsideConfirmRef.current && esClickFuera(e, confirmRef.current)) {
            setConfirmAbierto(false);
          }
          pressedOutsideConfirmRef.current = false;
        }}
        className="w-full max-w-sm rounded-2xl bg-white text-slate-900 border border-rose-200 shadow-2xl p-6 m-auto"
      >
        <h1 id={tituloConfirmId} className="text-lg font-extrabold text-slate-900">
          Eliminar perfil
        </h1>
        <p className="text-sm text-slate-600 mt-2 leading-relaxed">
          ¿Estás seguro de que deseas eliminar tu perfil de <strong>{userData?.nombre}</strong>? Esta acción cerrará tu sesión y no se puede deshacer.
        </p>

        {isFirebaseConfigured && (
          <div className="mt-4">
            <label htmlFor={passEliminarId} className="block text-xs font-semibold text-slate-700 mb-1">
              Confirma tu contraseña (si accedes con correo)
            </label>
            <input
              id={passEliminarId}
              type="password"
              autoComplete="current-password"
              value={passEliminar}
              onChange={(e) => setPassEliminar(e.target.value)}
              placeholder="Contraseña actual"
              className="w-full border border-slate-300 rounded-xl px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-rose-500/30 focus:border-rose-500"
            />
          </div>
        )}

        <div className="flex justify-end gap-2 mt-5">
          <button
            type="button"
            autoFocus
            disabled={eliminando}
            onClick={() => setConfirmAbierto(false)}
            className="px-4 py-2 rounded-xl border border-slate-300 text-xs font-semibold text-slate-700 hover:bg-slate-50 transition-colors cursor-pointer disabled:opacity-60"
          >
            Cancelar
          </button>
          <button
            type="button"
            disabled={eliminando}
            onClick={handleConfirmarEliminar}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold transition-colors cursor-pointer disabled:opacity-60"
          >
            <Trash2 className="w-3.5 h-3.5" />
            {eliminando ? 'Eliminando…' : 'Sí, eliminar'}
          </button>
        </div>
      </dialog>
    </>
  );
}
