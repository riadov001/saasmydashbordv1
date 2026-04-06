import { useLocation } from "wouter";
import { useAuth, type UserRole } from "../../contexts/AuthContext";

interface ProtectedRouteProps {
  children: React.ReactNode;
  minRole?: UserRole;
}

export default function ProtectedRoute({ children, minRole }: ProtectedRouteProps) {
  const { user, loading, hasRole } = useAuth();
  const [, setLocation] = useLocation();

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-950 flex items-center justify-center">
        <div className="flex flex-col items-center gap-4">
          <div className="w-10 h-10 border-4 border-blue-600/30 border-t-blue-600 rounded-full animate-spin" />
          <p className="text-slate-400 text-sm">Chargement...</p>
        </div>
      </div>
    );
  }

  if (!user) {
    setLocation("/login");
    return null;
  }

  if (minRole && !hasRole(minRole)) {
    return (
      <div className="flex flex-col items-center justify-center h-full py-20 gap-4">
        <div className="text-5xl">🔒</div>
        <h2 className="text-xl font-bold text-slate-800">Accès refusé</h2>
        <p className="text-slate-500 text-sm">Vous n'avez pas les permissions nécessaires pour accéder à cette section.</p>
      </div>
    );
  }

  return <>{children}</>;
}
