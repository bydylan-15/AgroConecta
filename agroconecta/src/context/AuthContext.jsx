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
const DEMO_PROFILES_KEY = 'agro_demo_perfiles_v1';

const PERFILES_DEMO_BASE = {
  agricultor: {
    uid: 'demo-agricultor',
    nombre: 'Finquita Valle Verde',
    correo: 'productor@agro.do',
    rol: 'agricultor',
    telefono: '809-555-0142',
    ubicacion: 'Constanza',
    fotoUrl: '',
  },
  comprador: {
    uid: 'demo-comprador',
    nombre: 'Restaurante El Conuco',
    correo: 'comprador@agro.do',
    rol: 'comprador',
    telefono: '809-555-0198',
    ubicacion: 'Santo Domingo',
    fotoUrl: '',
  },
};

function leerPerfilesDemo() {
  try {
    const saved = localStorage.getItem(DEMO_PROFILES_KEY);
    if (!saved) return { ...PERFILES_DEMO_BASE };
    const parsed = JSON.parse(saved);
    return {
      agricultor: { ...PERFILES_DEMO_BASE.agricultor, ...(parsed.agricultor || {}) },
      comprador: { ...PERFILES_DEMO_BASE.comprador, ...(parsed.comprador || {}) },
    };
  } catch {
    return { ...PERFILES_DEMO_BASE };
  }
}

function guardarPerfilDemo(rol, perfil) {
  const actuales = leerPerfilesDemo();
  const actualizados = { ...actuales, [rol]: perfil };
  localStorage.setItem(DEMO_PROFILES_KEY, JSON.stringify(actualizados));
  return actualizados;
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
  const [loading, setLoading] = useState(true);

  const entrarModoDemo = (rol) => {
    const actuales = leerPerfilesDemo();
    const perfilDemo = rol === 'agricultor' ? actuales.agricultor : actuales.comprador;
    setPerfilesDemo(actuales);
    setUser({ uid: perfilDemo.uid, email: perfilDemo.correo });
    setUserData(perfilDemo);
    localStorage.setItem(DEMO_USER_KEY, JSON.stringify(perfilDemo));
  };

  async function register({ nombre, correo, password, rol, telefono, ubicacion }) {
    if (!isFirebaseConfigured) {
      const perfil = {
        uid: 'user-' + Date.now(),
        nombre,
        correo,
        rol,
        telefono,
        ubicacion,
        fotoUrl: '',
      };
      setUser({ uid: perfil.uid, email: correo });
      setUserData(perfil);
      localStorage.setItem(DEMO_USER_KEY, JSON.stringify(perfil));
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
      fotoUrl: '',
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

  async function actualizarPerfil({ nombre, correo, telefono, ubicacion }) {
    if (!userData) throw new Error('No hay una sesión activa.');
    const cambios = {
      nombre: nombre.trim(),
      correo: correo.trim(),
      telefono: (telefono || '').trim(),
      ubicacion: ubicacion || userData.ubicacion || 'Santo Domingo',
    };

    if (!isFirebaseConfigured) {
      const actualizado = { ...userData, ...cambios };
      setUser({ uid: actualizado.uid, email: actualizado.correo });
      setUserData(actualizado);
      localStorage.setItem(DEMO_USER_KEY, JSON.stringify(actualizado));
      if (actualizado.uid === 'demo-agricultor' || actualizado.uid === 'demo-comprador') {
        setPerfilesDemo(guardarPerfilDemo(actualizado.rol, actualizado));
      }
      return actualizado;
    }

    await updateDoc(doc(db, 'usuarios', user.uid), cambios);
    const actualizado = { ...userData, ...cambios };
    setUserData(actualizado);
    return actualizado;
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

  async function eliminarPerfil() {
    if (!userData) return;

    if (!isFirebaseConfigured) {
      localStorage.removeItem(DEMO_USER_KEY);
      if (userData.uid === 'demo-agricultor' || userData.uid === 'demo-comprador') {
        const base = PERFILES_DEMO_BASE[userData.rol];
        setPerfilesDemo(guardarPerfilDemo(userData.rol, base));
      }
      setUser(null);
      setUserData(null);
      return;
    }

    await deleteDoc(doc(db, 'usuarios', user.uid));
    if (auth.currentUser) {
      await deleteUser(auth.currentUser);
    }
    setUser(null);
    setUserData(null);
  }

  useEffect(() => {
    if (!isFirebaseConfigured) {
      const saved = localStorage.getItem(DEMO_USER_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        setUser({ uid: parsed.uid, email: parsed.correo });
        setUserData(parsed);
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
        perfilesDemo,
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
