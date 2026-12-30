import { HashRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import Navbar from './components/ui/Navbar';
import Login from './pages/Login';
import Register from './pages/Register';
import Catalogo from './pages/Catalogo';
import Solicitudes from './pages/Solicitudes';
import MisPedidos from './pages/MisPedidos';
import Dashboard from './pages/Dashboard';

function RutaPrivada({ children }) {
  const { user } = useAuth();
  return user ? children : <Navigate to="/login" replace />;
}

function LayoutShell() {
  const { user } = useAuth();
  return (
    <div className="min-h-screen flex flex-col bg-transparent text-slate-900">
      {user && <Navbar />}
      <main className="flex-1">
        <Routes>
          <Route path="/login" element={user ? <Navigate to="/catalogo" replace /> : <Login />} />
          <Route path="/register" element={user ? <Navigate to="/catalogo" replace /> : <Register />} />
          <Route path="/catalogo" element={<RutaPrivada><Catalogo /></RutaPrivada>} />
          <Route path="/solicitudes" element={<RutaPrivada><Solicitudes /></RutaPrivada>} />
          <Route path="/pedidos" element={<RutaPrivada><MisPedidos /></RutaPrivada>} />
          <Route path="/dashboard" element={<RutaPrivada><Dashboard /></RutaPrivada>} />
          <Route path="*" element={<Navigate to={user ? '/catalogo' : '/login'} replace />} />
        </Routes>
      </main>
      {user && (
        <footer className="border-t border-tierra-200 bg-white/70 mt-12">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 py-4 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500">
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
    <AuthProvider>
      <HashRouter>
        <LayoutShell />
      </HashRouter>
    </AuthProvider>
  );
}
