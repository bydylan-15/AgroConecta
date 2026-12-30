import { createContext, useContext, useEffect, useState } from 'react';
import { auth, db, storage, isFirebaseConfigured } from '../services/firebase';
import {
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  signOut,
  onAuthStateChanged,
  deleteUser,
} from 'firebase/auth';
import { doc, getDoc, setDoc, updateDoc, deleteDoc, serverTimestamp } from 'firebase/firestore';
import { ref, uploadBytes, getDownloadURL } from 'firebase/storage';

const AuthContext = createContext();
export const useAuth = () => useContext(AuthContext);

const DEMO_USER_KEY = 'agro_demo_user';
const DEMO_PROFILES_KEY = 'agro_demo_profiles';

const DEFAULT_DEMO_PROFILES = {
  agricultor: {
    uid: 'demo-agricultor',
    nombre: 'Finquita Valle Verde',
    correo: 'productor@agro.do',
    telefono: '809-555-0142',
    rol: 'agricultor',
    ubicacion: 'Constanza',
    foto: '',
  },
  comprador: {
    uid: 'demo-comprador',
    nombre: 'Restaurante El Conuco',
    correo: 'comprador@agro.do',
    telefono: '809-555-0198',
    rol: 'comprador',
    ubicacion: 'Santo Domingo',
    foto: '',
  },
};

function leerPerfilesDemo() {
  try {
    const saved = localStorage.getItem(DEMO_PROFILES_KEY);
    if (!saved) return { ...DEFAULT_DEMO_PROFILES };
    const parsed = JSON.parse(saved);
    return {
      agricultor: { ...DEFAULT_DEMO_PROFILES.agricultor, ...(parsed.agricultor || {}) },
      comprador: { ...DEFAULT_DEMO_PROFILES.comprador, ...(parsed.comprador || {}) },
    };
  } catch {
    return { ...DEFAULT_DEMO_PROFILES };
  }
}

function guardarPerfilDemo(perfil) {
  localStorage.setItem(DEMO_USER_KEY, JSON.stringify(perfil));
  if (perfil?.rol === 'agricultor' || perfil?.rol === 'comprador') {
    const perfiles = leerPerfilesDemo();
    perfiles[perfil.rol] = { ...perfiles[perfil.rol], ...perfil };
    try {
      localStorage.setItem(DEMO_PROFILES_KEY, JSON.stringify(perfiles));
    } catch {
      // Ignorar si la imagen supera el límite de cuota de localStorage
    }
  }
}

function leerArchivoComoDataURL(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(new Error('No se pudo leer la imagen.'));
    reader.readAsDataURL(file);
  });
}

function construirIdentificador(userData, isFirebaseConfigured) {
  if (!userData) return null;

  if (!isFirebaseConfigured) {
    const perfiles = leerPerfilesDemo();
    const cuentas = [
      {
        id: 101,
        uid: perfiles.agricultor.uid,
        rol: 'agricultor',
        nombre: 'Cuenta Agricultor',
        etiqueta: perfiles.agricultor.nombre,
      },
      {
        id: 102,
        uid: perfiles.comprador.uid,
        rol: 'comprador',
        nombre: 'Cuenta Comprador',
        etiqueta: perfiles.comprador.nombre,
      },
    ];

    return {
      id: 1,
      nombre: userData.rol === 'comprador' ? 'Comprador' : 'Agricultor',
      cuentas,
    };
  }

  return {
    id: userData.uid,
    nombre: userData.nombre,
    cuentas: [
      {
        id: userData.uid,
        uid: userData.uid,
        rol: userData.rol,
        nombre: userData.rol === 'comprador' ? 'Cuenta Comprador' : 'Cuenta Agricultor',
        etiqueta: userData.nombre,
      },
    ],
  };
}

function describirCantidadCuentas(identificador) {
  const cantidad = identificador?.cuentas?.length ?? 0;
  if (cantidad === 1) return 'El usuario tiene una sola cuenta';
  if (cantidad > 1) return 'El usuario tiene varias cuentas';
  return 'El usuario no tiene cuentas';
}

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [userData, setUserData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [demoProfilesVersion, setDemoProfilesVersion] = useState(0);

  const identificador = construirIdentificador(userData, isFirebaseConfigured);
  const estadoCuentas = describirCantidadCuentas(identificador);

  useEffect(() => {
    if (!identificador) return;
    console.log(estadoCuentas, identificador);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user?.uid, demoProfilesVersion]);

  const entrarModoDemo = (rol) => {
    const key = rol === 'comprador' ? 'comprador' : 'agricultor';
    const perfilDemo = leerPerfilesDemo()[key];
    setUser({ uid: perfilDemo.uid, email: perfilDemo.correo });
    setUserData(perfilDemo);
    localStorage.setItem(DEMO_USER_KEY, JSON.stringify(perfilDemo));
  };

  async function register({ nombre, correo, password, rol, telefono, ubicacion }) {
    if (!isFirebaseConfigured) {
      const perfil = { uid: 'user-' + Date.now(), nombre, correo, rol, telefono, ubicacion, foto: '' };
      setUser({ uid: perfil.uid, email: correo });
      setUserData(perfil);
      guardarPerfilDemo(perfil);
      return;
    }
    const cred = await createUserWithEmailAndPassword(auth, correo, password);
    const perfil = {
      uid: cred.user.uid,
      nombre,
      correo,
      rol,
      telefono,
      ubicacion,
      foto: '',
      creadoEn: serverTimestamp(),
    };
    await setDoc(doc(db, 'usuarios', cred.user.uid), perfil);
    setUserData(perfil);
  }

  function login(correo, password) {
    if (!isFirebaseConfigured) {
      entrarModoDemo(correo.includes('comprador') ? 'comprador' : 'agricultor');
      return Promise.resolve();
    }
    return signInWithEmailAndPassword(auth, correo, password);
  }

  function logout() {
    localStorage.removeItem(DEMO_USER_KEY);
    setUser(null);
    setUserData(null);
    return isFirebaseConfigured ? signOut(auth) : Promise.resolve();
  }

  async function actualizarPerfil(cambios) {
    if (!userData) throw new Error('No hay sesión activa.');
    const datosLimpios = {
      nombre: String(cambios.nombre ?? userData.nombre ?? '').trim(),
      correo: String(cambios.correo ?? userData.correo ?? '').trim(),
      telefono: String(cambios.telefono ?? userData.telefono ?? '').trim(),
      ubicacion: String(cambios.ubicacion ?? userData.ubicacion ?? '').trim(),
    };

    if (!isFirebaseConfigured) {
      const actualizado = { ...userData, ...datosLimpios };
      setUser({ uid: actualizado.uid, email: actualizado.correo });
      setUserData(actualizado);
      guardarPerfilDemo(actualizado);
      setDemoProfilesVersion((v) => v + 1);
      return actualizado;
    }

    await updateDoc(doc(db, 'usuarios', user.uid), datosLimpios);
    const actualizado = { ...userData, ...datosLimpios };
    setUserData(actualizado);
    return actualizado;
  }

  async function actualizarFotoPerfil(archivo) {
    if (!userData) throw new Error('No hay sesión activa.');
    if (!archivo || !archivo.type.startsWith('image/')) {
      throw new Error('Por favor selecciona un archivo de imagen válido.');
    }

    if (!isFirebaseConfigured) {
      const dataUrl = await leerArchivoComoDataURL(archivo);
      const actualizado = { ...userData, foto: dataUrl };
      setUserData(actualizado);
      guardarPerfilDemo(actualizado);
      setDemoProfilesVersion((v) => v + 1);
      return dataUrl;
    }

    const extension = archivo.name.split('.').pop() || 'jpg';
    const fotoRef = ref(storage, `perfiles/${user.uid}.${extension}`);
    await uploadBytes(fotoRef, archivo);
    const url = await getDownloadURL(fotoRef);
    const urlConCache = `${url}${url.includes('?') ? '&' : '?'}t=${Date.now()}`;
    await updateDoc(doc(db, 'usuarios', user.uid), { foto: urlConCache });
    setUserData((prev) => ({ ...prev, foto: urlConCache }));
    return urlConCache;
  }

  async function eliminarPerfil() {
    if (!userData) return;

    if (!isFirebaseConfigured) {
      if (userData.rol === 'agricultor' || userData.rol === 'comprador') {
        const perfiles = leerPerfilesDemo();
        perfiles[userData.rol] = { ...DEFAULT_DEMO_PROFILES[userData.rol] };
        localStorage.setItem(DEMO_PROFILES_KEY, JSON.stringify(perfiles));
      }
      localStorage.removeItem(DEMO_USER_KEY);
      setUser(null);
      setUserData(null);
      setDemoProfilesVersion((v) => v + 1);
      return;
    }

    const currentUser = auth.currentUser;
    if (currentUser) {
      await deleteDoc(doc(db, 'usuarios', currentUser.uid));
      await deleteUser(currentUser);
    }
    setUser(null);
    setUserData(null);
  }

  useEffect(() => {
    if (!isFirebaseConfigured) {
      try {
        const saved = localStorage.getItem(DEMO_USER_KEY);
        if (saved) {
          const parsed = JSON.parse(saved);
          setUser({ uid: parsed.uid, email: parsed.correo });
          setUserData(parsed);
        }
      } catch {
        localStorage.removeItem(DEMO_USER_KEY);
      }
      setLoading(false);
      return;
    }
    const unsub = onAuthStateChanged(auth, async (currentUser) => {
      setUser(currentUser);
      if (currentUser) {
        const snap = await getDoc(doc(db, 'usuarios', currentUser.uid));
        if (snap.exists()) setUserData(snap.data());
      } else {
        setUserData(null);
      }
      setLoading(false);
    });
    return unsub;
  }, []);

  return (
    <AuthContext.Provider
      value={{
        user,
        userData,
        identificador,
        estadoCuentas,
        register,
        login,
        logout,
        entrarModoDemo,
        actualizarPerfil,
        actualizarFotoPerfil,
        eliminarPerfil,
        loading,
      }}
    >
      {!loading && children}
    </AuthContext.Provider>
  );
}
