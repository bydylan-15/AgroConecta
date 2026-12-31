import { Suspense, lazy } from 'react';
import { HashRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import { useAuth } from './context/useAuth';
import ErrorBoundary from './components/ui/ErrorBoundary';
import Navbar from './components/ui/Navbar';
import { Sprout, AlertCircle } from 'lucide-react';

// Code-splitting por vista para acelerar carga inicial en conexiones móviles rurales (3G/4G)
const Login = lazy(() => import('./pages/Login'));
const Register = lazy(() => import('./pages/Register'));
const CompletarPerfil = lazy(() => import('./pages/CompletarPerfil'));
const Catalogo = lazy(() => import('./pages/Catalogo'));
const Solicitudes = lazy(() => import('./pages/Solicitudes'));
const MisPedidos = lazy(() => import('./pages/MisPedidos'));
const Dashboard = lazy(() => import('./pages/Dashboard'));
const ResenasProductores = lazy(() => import('./pages/ResenasProductores'));

function PantallaCarga({ texto = 'Cargando AgroConecta RD…', subtexto = 'Preparando tu sesión comercial' }) {
  return (
    <div className="min-h-[60vh] flex flex-col items-center justify-center bg-transparent text-slate-800 px-4">
      <div className="bg-white/90 backdrop-blur-md border border-tierra-200/80 rounded-2xl px-8 py-6 shadow-card flex flex-col items-center">
        <div className="w-12 h-12 rounded-2xl bg-agro-900 text-agro-300 flex items-center justify-center shadow-card animate-pulse">
          <Sprout className="w-6 h-6" />
        </div>
        <p className="mt-3 text-sm font-bold text-agro-950">{texto}</p>
        <p className="text-xs text-slate-600 mt-0.5">{subtexto}</p>
      </div>
    </div>
  );
}

function RutaPrivada({ children }) {
  const { user, userData, perfilIncompleto } = useAuth();
  if (!user) return <Navigate to="/login" replace />;
  if (perfilIncompleto || !userData) return <Navigate to="/completar-perfil" replace />;
  return children;
}

function RutaPorRol({ rolPermitido, fallbackTo, children }) {
  const { user, userData, perfilIncompleto } = useAuth();
  if (!user) return <Navigate to="/login" replace />;
  if (perfilIncompleto || !userData) return <Navigate to="/completar-perfil" replace />;
  if (userData.rol !== rolPermitido) return <Navigate to={fallbackTo} replace />;
  return children;
}

function LayoutShell() {
  const { user, userData, perfilIncompleto, loading, authError } = useAuth();

  if (loading) return <PantallaCarga />;

  const autenticadoCompleto = Boolean(user && userData && !perfilIncompleto);

  return (
    <div className="min-h-screen flex flex-col bg-transparent text-slate-900">
      {autenticadoCompleto && <Navbar />}
      {authError && (
        <div
          role="alert"
          className="bg-rose-50 border-b border-rose-200 text-rose-800 text-xs font-medium px-4 py-2.5 flex items-center justify-center gap-2"
        >
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{authError}</span>
        </div>
      )}
      <main className="flex-1">
        <Suspense fallback={<PantallaCarga texto="Cargando vista…" subtexto="AgroConecta RD" />}>
          <Routes>
            <Route
              path="/login"
              element={
                autenticadoCompleto ? (
                  <Navigate to="/catalogo" replace />
                ) : user && perfilIncompleto ? (
                  <Navigate to="/completar-perfil" replace />
                ) : (
                  <Login />
                )
              }
            />
            <Route
              path="/register"
              element={
                autenticadoCompleto ? (
                  <Navigate to="/catalogo" replace />
                ) : user && perfilIncompleto ? (
                  <Navigate to="/completar-perfil" replace />
                ) : (
                  <Register />
                )
              }
            />
            <Route
              path="/completar-perfil"
              element={
                !user ? (
                  <Navigate to="/login" replace />
                ) : autenticadoCompleto ? (
                  <Navigate to="/catalogo" replace />
                ) : (
                  <CompletarPerfil />
                )
              }
            />
            <Route path="/catalogo" element={<RutaPrivada><Catalogo /></RutaPrivada>} />
            <Route path="/solicitudes" element={<RutaPrivada><Solicitudes /></RutaPrivada>} />
            <Route path="/pedidos" element={<RutaPrivada><MisPedidos /></RutaPrivada>} />
            <Route
              path="/dashboard"
              element={
                <RutaPorRol rolPermitido="agricultor" fallbackTo="/resenas">
                  <Dashboard />
                </RutaPorRol>
              }
            />
            <Route
              path="/resenas"
              element={
                <RutaPorRol rolPermitido="comprador" fallbackTo="/dashboard">
                  <ResenasProductores />
                </RutaPorRol>
              }
            />
            <Route
              path="*"
              element={
                <Navigate
                  to={autenticadoCompleto ? '/catalogo' : user && perfilIncompleto ? '/completar-perfil' : '/login'}
                  replace
                />
              }
            />
          </Routes>
        </Suspense>
      </main>
      {autenticadoCompleto && (
        <footer className="border-t border-tierra-200 bg-white/90 backdrop-blur-md mt-12">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 py-4 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-600">
            <span className="font-semibold text-agro-900">AgroConecta RD · Del campo al mercado, sin barreras.</span>
            <span>Prototipo PWA — Crea RD Hackathon Agrotecnológico 2.0</span>
          </div>
        </footer>
      )}
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <AuthProvider>
        <HashRouter>
          <LayoutShell />
        </HashRouter>
      </AuthProvider>
    </ErrorBoundary>
  );
}
