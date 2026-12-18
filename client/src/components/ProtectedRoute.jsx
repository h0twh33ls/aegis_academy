import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';

export default function ProtectedRoute({ children, role }) {
  const { user, loading } = useAuth();
  const location = useLocation();

  if (loading) {
    return (
      <main className="container min-h-[50vh] py-32" aria-busy="true">
        <div className="mx-auto h-5 max-w-48 animate-pulse bg-zinc-800" />
        <p className="mt-4 text-center font-mono text-xs uppercase tracking-[0.2em] text-zinc-500">Verifying session</p>
      </main>
    );
  }
  if (!user) return <Navigate to="/login" replace state={{ from: location }} />;
  if (role && user.role !== role) return <Navigate to="/dashboard" replace />;
  return children;
}
