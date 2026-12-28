import { createContext, useContext, useEffect, useRef, useState } from 'react';
import { auth, db, storage, googleProvider, isFirebaseConfigured } from '../services/firebase';
import {
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
  onAuthStateChanged,
  deleteUser,
  sendPasswordResetEmail,
  sendEmailVerification,
  updatePassword,
  verifyBeforeUpdateEmail,
  EmailAuthProvider,
  reauthenticateWithCredential,
} from 'firebase/auth';
import { doc, getDoc, setDoc, updateDoc, deleteDoc, serverTimestamp } from 'firebase/firestore';
import { ref, uploadBytes, getDownloadURL } from 'firebase/storage';
import { formatearTelefonoRD, safeJsonParse } from '../utils/constants';
import {
  validarCorreoEstricto,
  validarNombreEstricto,
  validarPasswordEstricto,
  validarTelefonoEstrictoRD,
} from '../utils/validators';
import { traducirErrorAuth } from '../utils/authErrors';

const AuthContext = createContext();
export const useAuth = () => useContext(AuthContext);

const DEMO_USER_KEY = 'agro_demo_user';
const DEMO_PROFILES_KEY = 'agro_demo_perfiles_v1';
const DEMO_USERS_DB_KEY = 'agro_demo_usuarios_v1';
const DEMO_DEFAULT_PASS = 'demo1234';

const PERFILES_DEMO_BASE = {
  agricultor: {
    uid: 'demo-agricultor',
    nombre: 'Finquita Valle Verde',
    correo: 'productor@agro.do',
    rol: 'agricultor',
    telefono: '809-555-0142',
    ubicacion: 'Constanza',
    fotoUrl: '',
    emailVerificado: true,
  },
  comprador: {
    uid: 'demo-comprador',
    nombre: 'Restaurante El Conuco',
    correo: 'comprador@agro.do',
    rol: 'comprador',
    telefono: '809-555-0198',
    ubicacion: 'Santo Domingo',
    fotoUrl: '',
    emailVerificado: true,
  },
};

async function hashPasswordDemo(uid, password) {
  const input = `agroconecta-rd::${uid}::${password}`;
  if (typeof crypto !== 'undefined' && crypto.subtle && typeof TextEncoder !== 'undefined') {
    const buffer = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(input));
    return Array.from(new Uint8Array(buffer))
      .map((b) => b.toString(16).padStart(2, '0'))
      .join('');
  }
  // Fallback determinístico cuando Web Crypto no está disponible (p. ej. contexto HTTP no seguro)
  let hash = 5381;
  for (let i = 0; i < input.length; i += 1) {
    hash = ((hash << 5) + hash + input.charCodeAt(i)) >>> 0;
  }
  return `fb-${hash.toString(16)}`;
}

function leerPerfilesDemo() {
  const parsed = safeJsonParse(localStorage.getItem(DEMO_PROFILES_KEY), null);
  if (!parsed || typeof parsed !== 'object') return { ...PERFILES_DEMO_BASE };
  return {
    agricultor: { ...PERFILES_DEMO_BASE.agricultor, ...(parsed.agricultor || {}) },
    comprador: { ...PERFILES_DEMO_BASE.comprador, ...(parsed.comprador || {}) },
  };
}

function guardarPerfilDemo(rol, perfil) {
  const actuales = leerPerfilesDemo();
  const actualizados = { ...actuales, [rol]: perfil };
  localStorage.setItem(DEMO_PROFILES_KEY, JSON.stringify(actualizados));
  return actualizados;
}

async function asegurarDirectorioUsuariosDemo() {
  const perfiles = leerPerfilesDemo();
  const existentes = safeJsonParse(localStorage.getItem(DEMO_USERS_DB_KEY), null);
  if (Array.isArray(existentes) && existentes.length > 0) {
    return existentes;
  }
  const inicial = [
    {
      ...perfiles.agricultor,
      passwordHash: await hashPasswordDemo(perfiles.agricultor.uid, DEMO_DEFAULT_PASS),
    },
    {
      ...perfiles.comprador,
      passwordHash: await hashPasswordDemo(perfiles.comprador.uid, DEMO_DEFAULT_PASS),
    },
  ];
  localStorage.setItem(DEMO_USERS_DB_KEY, JSON.stringify(inicial));
  return inicial;
}

function quitarHash(cuenta) {
  if (!cuenta) return null;
  const { passwordHash: _ignored, ...limpio } = cuenta;
  return limpio;
}

function leerArchivoComoDataUrl(archivo) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result);
    reader.onerror = () => reject(new Error('No se pudo leer la imagen seleccionada.'));
    reader.readAsDataURL(archivo);
  });
}

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [userData, setUserData] = useState(null);
  const [perfilesDemo, setPerfilesDemo] = useState(() => leerPerfilesDemo());
  const [perfilIncompleto, setPerfilIncompleto] = useState(false);
  const [authError, setAuthError] = useState('');
  const [loading, setLoading] = useState(true);
  const creatingProfileRef = useRef(false);

  const entrarModoDemo = (rol) => {
    if (isFirebaseConfigured) return;
    const actuales = leerPerfilesDemo();
    const perfilDemo = rol === 'agricultor' ? actuales.agricultor : actuales.comprador;
    setPerfilesDemo(actuales);
    setUser({ uid: perfilDemo.uid, email: perfilDemo.correo, emailVerified: true });
    setUserData(perfilDemo);
    setPerfilIncompleto(false);
    setAuthError('');
    localStorage.setItem(DEMO_USER_KEY, JSON.stringify(perfilDemo));
  };

  async function register({ nombre, correo, password, rol, telefono, ubicacion }) {
    const nombreLimpio = nombre.trim();
    const correoLimpio = correo.trim().toLowerCase();
    const telefonoLimpio = formatearTelefonoRD(telefono || '');

    const checkNombre = validarNombreEstricto(nombreLimpio);
    if (!checkNombre.valido) throw new Error(checkNombre.error);

    const checkCorreo = validarCorreoEstricto(correoLimpio);
    if (!checkCorreo.valido) throw new Error(checkCorreo.error);

    const checkPassword = validarPasswordEstricto(password);
    if (!checkPassword.valido) throw new Error(checkPassword.error);

    const checkTel = validarTelefonoEstrictoRD(telefonoLimpio, { obligatorio: true });
    if (!checkTel.valido) throw new Error(checkTel.error);

    if (!isFirebaseConfigured) {
      const usuarios = await asegurarDirectorioUsuariosDemo();
      const yaExiste = usuarios.some((u) => u.correo.trim().toLowerCase() === correoLimpio);
      if (yaExiste) {
        throw new Error('Ya existe una cuenta registrada con este correo electrónico.');
      }

      const uidNuevo = 'user-' + Date.now();
      const passwordHash = await hashPasswordDemo(uidNuevo, password);
      const nuevaCuenta = {
        uid: uidNuevo,
        nombre: nombreLimpio,
        correo: correoLimpio,
        rol,
        telefono: telefonoLimpio,
        ubicacion,
        fotoUrl: '',
        emailVerificado: true,
        passwordHash,
      };
      const listaActualizada = [...usuarios, nuevaCuenta];
      localStorage.setItem(DEMO_USERS_DB_KEY, JSON.stringify(listaActualizada));

      const perfil = quitarHash(nuevaCuenta);
      setUser({ uid: perfil.uid, email: perfil.correo, emailVerified: true });
      setUserData(perfil);
      setPerfilIncompleto(false);
      localStorage.setItem(DEMO_USER_KEY, JSON.stringify(perfil));
      return perfil;
    }

    creatingProfileRef.current = true;
    try {
      const cred = await createUserWithEmailAndPassword(auth, correoLimpio, password);
      const perfil = {
        uid: cred.user.uid,
        nombre: nombreLimpio,
        correo: correoLimpio,
        rol,
        telefono: telefonoLimpio,
        ubicacion,
        fotoUrl: '',
        creadoEn: serverTimestamp(),
      };
      await setDoc(doc(db, 'usuarios', cred.user.uid), perfil);
      sendEmailVerification(cred.user).catch(() => {});
      setUser(cred.user);
      setUserData({ ...perfil, emailVerificado: Boolean(cred.user.emailVerified) });
      setPerfilIncompleto(false);
      return perfil;
    } catch (err) {
      throw new Error(traducirErrorAuth(err, 'No se pudo completar el registro.'));
    } finally {
      creatingProfileRef.current = false;
    }
  }

  async function login(correo, password) {
    const correoLimpio = correo.trim().toLowerCase();
    if (!correoLimpio || !password) {
      throw new Error('Completa tu correo electrónico y contraseña.');
    }

    if (!isFirebaseConfigured) {
      const usuarios = await asegurarDirectorioUsuariosDemo();
      const cuenta = usuarios.find((u) => u.correo.trim().toLowerCase() === correoLimpio);
      if (!cuenta) {
        throw new Error('No encontramos una cuenta con ese correo. Verifica los datos o crea una cuenta nueva.');
      }
      const hashIngresado = await hashPasswordDemo(cuenta.uid, password);
      if (cuenta.passwordHash !== hashIngresado) {
        throw new Error('Contraseña incorrecta. Verifica tus credenciales o usa "¿Olvidaste tu contraseña?".');
      }
      const perfil = quitarHash(cuenta);
      setUser({ uid: perfil.uid, email: perfil.correo, emailVerified: true });
      setUserData(perfil);
      setPerfilIncompleto(false);
      localStorage.setItem(DEMO_USER_KEY, JSON.stringify(perfil));
      return perfil;
    }

    try {
      const cred = await signInWithEmailAndPassword(auth, correoLimpio, password);
      return cred.user;
    } catch (err) {
      throw new Error(traducirErrorAuth(err, 'Credenciales inválidas. Verifica correo y contraseña.'));
    }
  }

  async function loginConGoogle() {
    if (!isFirebaseConfigured || !googleProvider) {
      throw new Error('El acceso con Google se habilita al conectar Firebase (.env).');
    }
    try {
      const cred = await signInWithPopup(auth, googleProvider);
      const snap = await getDoc(doc(db, 'usuarios', cred.user.uid));
      if (snap.exists()) {
        setUserData({ ...snap.data(), emailVerificado: Boolean(cred.user.emailVerified) });
        setPerfilIncompleto(false);
      } else {
        setUserData(null);
        setPerfilIncompleto(true);
      }
      return cred.user;
    } catch (err) {
      throw new Error(traducirErrorAuth(err, 'No se pudo iniciar sesión con Google.'));
    }
  }

  async function completarPerfilGoogle({ nombre, rol, telefono, ubicacion }) {
    if (!isFirebaseConfigured || !auth.currentUser) {
      throw new Error('No hay una sesión de Google activa.');
    }
    const nombreLimpio = nombre.trim();
    const telefonoLimpio = formatearTelefonoRD(telefono || '');
    const checkNombre = validarNombreEstricto(nombreLimpio);
    if (!checkNombre.valido) throw new Error(checkNombre.error);
    const checkTel = validarTelefonoEstrictoRD(telefonoLimpio, { obligatorio: true });
    if (!checkTel.valido) throw new Error(checkTel.error);

    const perfil = {
      uid: auth.currentUser.uid,
      nombre: nombreLimpio,
      correo: (auth.currentUser.email || '').toLowerCase(),
      rol,
      telefono: telefonoLimpio,
      ubicacion,
      fotoUrl: auth.currentUser.photoURL || '',
      creadoEn: serverTimestamp(),
    };
    await setDoc(doc(db, 'usuarios', auth.currentUser.uid), perfil);
    setUserData({ ...perfil, emailVerificado: Boolean(auth.currentUser.emailVerified) });
    setPerfilIncompleto(false);
    return perfil;
  }

  async function recuperarContrasena(correo, nuevaPasswordDemo = '') {
    const correoLimpio = correo.trim().toLowerCase();
    const checkCorreo = validarCorreoEstricto(correoLimpio);
    if (!checkCorreo.valido) throw new Error(checkCorreo.error);

    if (!isFirebaseConfigured) {
      const usuarios = await asegurarDirectorioUsuariosDemo();
      const idx = usuarios.findIndex((u) => u.correo.trim().toLowerCase() === correoLimpio);
      if (idx === -1) {
        throw new Error('No encontramos ninguna cuenta registrada con ese correo electrónico.');
      }
      const checkPass = validarPasswordEstricto(nuevaPasswordDemo);
      if (!checkPass.valido) {
        throw new Error(checkPass.error);
      }
      const nuevoHash = await hashPasswordDemo(usuarios[idx].uid, nuevaPasswordDemo);
      const actualizados = usuarios.map((u, i) => (i === idx ? { ...u, passwordHash: nuevoHash } : u));
      localStorage.setItem(DEMO_USERS_DB_KEY, JSON.stringify(actualizados));
      return {
        modoDemo: true,
        mensaje: 'Contraseña restablecida en modo demo. Ya puedes iniciar sesión con tu nueva clave.',
      };
    }

    try {
      await sendPasswordResetEmail(auth, correoLimpio);
      return {
        modoDemo: false,
        mensaje: 'Enviamos un enlace de recuperación a tu correo electrónico. Revisa también tu carpeta de spam.',
      };
    } catch (err) {
      throw new Error(traducirErrorAuth(err, 'No se pudo enviar el correo de recuperación.'));
    }
  }

  async function cambiarContrasena(passwordActual, nuevaPassword) {
    if (!userData) throw new Error('No hay una sesión activa.');
    if (!passwordActual) throw new Error('Ingresa tu contraseña actual.');
    const checkPass = validarPasswordEstricto(nuevaPassword);
    if (!checkPass.valido) throw new Error(checkPass.error);
    if (passwordActual === nuevaPassword) {
      throw new Error('La nueva contraseña debe ser diferente a la actual.');
    }

    if (!isFirebaseConfigured) {
      const usuarios = await asegurarDirectorioUsuariosDemo();
      const idx = usuarios.findIndex((u) => u.uid === userData.uid);
      if (idx === -1) throw new Error('No se encontró la cuenta en el almacenamiento local.');

      const hashActual = await hashPasswordDemo(usuarios[idx].uid, passwordActual);
      if (usuarios[idx].passwordHash !== hashActual) {
        throw new Error('La contraseña actual no coincide.');
      }
      const nuevoHash = await hashPasswordDemo(usuarios[idx].uid, nuevaPassword);
      const actualizados = usuarios.map((u, i) => (i === idx ? { ...u, passwordHash: nuevoHash } : u));
      localStorage.setItem(DEMO_USERS_DB_KEY, JSON.stringify(actualizados));
      return;
    }

    try {
      const currentUser = auth.currentUser;
      if (!currentUser || !currentUser.email) {
        throw new Error('Esta cuenta no admite cambio de contraseña con correo.');
      }
      const cred = EmailAuthProvider.credential(currentUser.email, passwordActual);
      await reauthenticateWithCredential(currentUser, cred);
      await updatePassword(currentUser, nuevaPassword);
    } catch (err) {
      throw new Error(traducirErrorAuth(err, 'No se pudo actualizar la contraseña.'));
    }
  }

  async function reenviarVerificacion() {
    if (!isFirebaseConfigured) {
      return 'Tu cuenta demo ya figura como verificada.';
    }
    if (!auth.currentUser) throw new Error('No hay una sesión activa.');
    try {
      await sendEmailVerification(auth.currentUser);
      return 'Enviamos un nuevo correo de verificación. Revisa tu bandeja de entrada.';
    } catch (err) {
      throw new Error(traducirErrorAuth(err, 'No se pudo reenviar el correo de verificación.'));
    }
  }

  function logout() {
    localStorage.removeItem(DEMO_USER_KEY);
    setUser(null);
    setUserData(null);
    setPerfilIncompleto(false);
    setAuthError('');
    return isFirebaseConfigured ? signOut(auth) : Promise.resolve();
  }

  async function actualizarPerfil({ nombre, correo, telefono, ubicacion }) {
    if (!userData) throw new Error('No hay una sesión activa.');
    const nombreLimpio = nombre.trim();
    const correoLimpio = correo.trim().toLowerCase();
    const telefonoLimpio = formatearTelefonoRD(telefono || '');

    const checkNombre = validarNombreEstricto(nombreLimpio);
    if (!checkNombre.valido) throw new Error(checkNombre.error);

    const checkCorreo = validarCorreoEstricto(correoLimpio);
    if (!checkCorreo.valido) throw new Error(checkCorreo.error);

    const checkTel = validarTelefonoEstrictoRD(telefonoLimpio, { obligatorio: false });
    if (!checkTel.valido) throw new Error(checkTel.error);

    const cambios = {
      nombre: nombreLimpio,
      correo: correoLimpio,
      telefono: telefonoLimpio,
      ubicacion: ubicacion || userData.ubicacion || 'Santo Domingo',
    };

    if (!isFirebaseConfigured) {
      const usuarios = await asegurarDirectorioUsuariosDemo();
      const correoDuplicado = usuarios.some(
        (u) => u.uid !== userData.uid && u.correo.trim().toLowerCase() === correoLimpio
      );
      if (correoDuplicado) {
        throw new Error('Ya existe otra cuenta registrada con ese correo electrónico.');
      }

      const actualizado = { ...userData, ...cambios };
      const listaActualizada = await Promise.all(
        usuarios.map(async (u) => {
          if (u.uid !== userData.uid) return u;
          return { ...u, ...cambios };
        })
      );
      localStorage.setItem(DEMO_USERS_DB_KEY, JSON.stringify(listaActualizada));
      setUser({ uid: actualizado.uid, email: actualizado.correo, emailVerified: true });
      setUserData(actualizado);
      localStorage.setItem(DEMO_USER_KEY, JSON.stringify(actualizado));
      if (actualizado.uid === 'demo-agricultor' || actualizado.uid === 'demo-comprador') {
        setPerfilesDemo(guardarPerfilDemo(actualizado.rol, actualizado));
      }
      return { perfil: actualizado, correoPendienteVerificacion: false };
    }

    try {
      let correoPendienteVerificacion = false;
      const correoActual = (auth.currentUser?.email || userData.correo || '').toLowerCase();
      if (auth.currentUser && correoLimpio !== correoActual) {
        await verifyBeforeUpdateEmail(auth.currentUser, correoLimpio);
        correoPendienteVerificacion = true;
      }

      const cambiosFirestore = correoPendienteVerificacion
        ? { nombre: cambios.nombre, telefono: cambios.telefono, ubicacion: cambios.ubicacion }
        : cambios;

      await updateDoc(doc(db, 'usuarios', user.uid), cambiosFirestore);
      const actualizado = { ...userData, ...cambiosFirestore };
      setUserData(actualizado);
      return { perfil: actualizado, correoPendienteVerificacion };
    } catch (err) {
      throw new Error(traducirErrorAuth(err, 'No se pudieron guardar los cambios del perfil.'));
    }
  }

  async function actualizarFotoPerfil(archivoImagen) {
    if (!userData) throw new Error('No hay una sesión activa.');
    if (!archivoImagen || !archivoImagen.type.startsWith('image/')) {
      throw new Error('Selecciona un archivo de imagen válido (JPG, PNG o WebP).');
    }
    if (archivoImagen.size > 2 * 1024 * 1024) {
      throw new Error('La imagen supera el límite de 2 MB.');
    }

    let fotoUrl = '';
    if (!isFirebaseConfigured) {
      fotoUrl = await leerArchivoComoDataUrl(archivoImagen);
      const actualizado = { ...userData, fotoUrl };
      const usuarios = await asegurarDirectorioUsuariosDemo();
      const listaActualizada = usuarios.map((u) => (u.uid === userData.uid ? { ...u, fotoUrl } : u));
      localStorage.setItem(DEMO_USERS_DB_KEY, JSON.stringify(listaActualizada));
      setUserData(actualizado);
      localStorage.setItem(DEMO_USER_KEY, JSON.stringify(actualizado));
      if (actualizado.uid === 'demo-agricultor' || actualizado.uid === 'demo-comprador') {
        setPerfilesDemo(guardarPerfilDemo(actualizado.rol, actualizado));
      }
      return fotoUrl;
    }

    const storageRef = ref(storage, `perfiles/${user.uid}_${Date.now()}_${archivoImagen.name}`);
    await uploadBytes(storageRef, archivoImagen);
    fotoUrl = await getDownloadURL(storageRef);
    await updateDoc(doc(db, 'usuarios', user.uid), { fotoUrl });
    setUserData((prev) => ({ ...prev, fotoUrl }));
    return fotoUrl;
  }

  async function eliminarPerfil(passwordConfirmacion = '') {
    if (!userData) return;

    if (!isFirebaseConfigured) {
      localStorage.removeItem(DEMO_USER_KEY);
      const usuarios = await asegurarDirectorioUsuariosDemo();
      if (userData.uid === 'demo-agricultor' || userData.uid === 'demo-comprador') {
        const base = PERFILES_DEMO_BASE[userData.rol];
        const baseHash = await hashPasswordDemo(base.uid, DEMO_DEFAULT_PASS);
        setPerfilesDemo(guardarPerfilDemo(userData.rol, base));
        const listaActualizada = usuarios.map((u) =>
          u.uid === userData.uid ? { ...base, passwordHash: baseHash } : u
        );
        localStorage.setItem(DEMO_USERS_DB_KEY, JSON.stringify(listaActualizada));
      } else {
        const filtrados = usuarios.filter((u) => u.uid !== userData.uid);
        localStorage.setItem(DEMO_USERS_DB_KEY, JSON.stringify(filtrados));
      }
      setUser(null);
      setUserData(null);
      return;
    }

    try {
      const currentUser = auth.currentUser;
      const usaPassword = currentUser?.providerData?.some((p) => p.providerId === 'password');
      if (usaPassword && passwordConfirmacion) {
        const cred = EmailAuthProvider.credential(currentUser.email, passwordConfirmacion);
        await reauthenticateWithCredential(currentUser, cred);
      }
      const uid = user.uid;
      if (currentUser) {
        await deleteUser(currentUser);
      }
      await deleteDoc(doc(db, 'usuarios', uid)).catch(() => {});
      setUser(null);
      setUserData(null);
      setPerfilIncompleto(false);
    } catch (err) {
      throw new Error(traducirErrorAuth(err, 'No se pudo eliminar la cuenta.'));
    }
  }

  useEffect(() => {
    if (!isFirebaseConfigured) {
      asegurarDirectorioUsuariosDemo().finally(() => {
        const parsed = safeJsonParse(localStorage.getItem(DEMO_USER_KEY), null);
        if (parsed && parsed.uid) {
          setUser({ uid: parsed.uid, email: parsed.correo, emailVerified: true });
          setUserData(parsed);
        }
        setLoading(false);
      });
      return;
    }

    const unsub = onAuthStateChanged(auth, async (currentUser) => {
      setUser(currentUser);
      setAuthError('');
      if (!currentUser) {
        setUserData(null);
        setPerfilIncompleto(false);
        setLoading(false);
        return;
      }

      if (creatingProfileRef.current) {
        setLoading(false);
        return;
      }

      try {
        const snap = await getDoc(doc(db, 'usuarios', currentUser.uid));
        if (snap.exists()) {
          setUserData({ ...snap.data(), emailVerificado: Boolean(currentUser.emailVerified) });
          setPerfilIncompleto(false);
        } else {
          setUserData(null);
          setPerfilIncompleto(true);
        }
      } catch (err) {
        setAuthError(traducirErrorAuth(err, 'No se pudo cargar tu perfil desde Firebase.'));
      } finally {
        setLoading(false);
      }
    });
    return unsub;
  }, []);

  return (
    <AuthContext.Provider
      value={{
        user,
        userData,
        perfilesDemo,
        perfilIncompleto,
        authError,
        isFirebaseConfigured,
        register,
        login,
        loginConGoogle,
        completarPerfilGoogle,
        recuperarContrasena,
        cambiarContrasena,
        reenviarVerificacion,
        logout,
        entrarModoDemo,
        actualizarPerfil,
        actualizarFotoPerfil,
        eliminarPerfil,
        loading,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}
