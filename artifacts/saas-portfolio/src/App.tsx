import { Switch, Route, Router as WouterRouter, useLocation } from "wouter";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { Sidebar } from "@/components/layout/Sidebar";
import Header from "./components/layout/Header";
import { AuthProvider, useAuth } from "./contexts/AuthContext";
import ProtectedRoute from "./components/auth/ProtectedRoute";
import LoginPage from "@/pages/LoginPage";
import Dashboard from "@/pages/Dashboard";
import Apps from "@/pages/Apps";
import AppDetail from "@/pages/AppDetail";
import Tasks from "@/pages/Tasks";
import Finance from "@/pages/Finance";
import Resources from "@/pages/Resources";
import Monitoring from "@/pages/Monitoring";
import Risks from "@/pages/Risks";
import Notifications from "@/pages/Notifications";
import Users from "@/pages/Users";
import Audit from "@/pages/Audit";
import EmailSettings from "@/pages/EmailSettings";
import NotFound from "@/pages/not-found";

const queryClient = new QueryClient({
  defaultOptions: {
    queries: { retry: 1, staleTime: 30000 },
  },
});

function AppLayout() {
  const { user, loading } = useAuth();
  const [location] = useLocation();

  if (loading) {
    return (
      <div className="min-h-screen bg-[#0a0a0a] flex items-center justify-center">
        <div className="flex flex-col items-center gap-4">
          <div className="w-10 h-10 border-4 border-red-600/30 border-t-red-600 rounded-full animate-spin" />
          <p className="text-neutral-500 text-sm">Chargement...</p>
        </div>
      </div>
    );
  }

  if (!user || location === "/login") {
    return (
      <Switch>
        <Route path="/login" component={LoginPage} />
        <Route component={LoginPage} />
      </Switch>
    );
  }

  return (
    <div className="flex h-screen overflow-hidden bg-background">
      <Sidebar />
      <main className="flex-1 overflow-y-auto lg:pl-64">
        <Header />
        <div className="pt-0">
          <Switch>
            <Route path="/">
              <ProtectedRoute><Dashboard /></ProtectedRoute>
            </Route>
            <Route path="/apps">
              <ProtectedRoute><Apps /></ProtectedRoute>
            </Route>
            <Route path="/apps/:id">
              <ProtectedRoute><AppDetail /></ProtectedRoute>
            </Route>
            <Route path="/tasks">
              <ProtectedRoute><Tasks /></ProtectedRoute>
            </Route>
            <Route path="/finance">
              <ProtectedRoute minRole="admin"><Finance /></ProtectedRoute>
            </Route>
            <Route path="/resources">
              <ProtectedRoute minRole="admin"><Resources /></ProtectedRoute>
            </Route>
            <Route path="/monitoring">
              <ProtectedRoute><Monitoring /></ProtectedRoute>
            </Route>
            <Route path="/risks">
              <ProtectedRoute minRole="admin"><Risks /></ProtectedRoute>
            </Route>
            <Route path="/notifications">
              <ProtectedRoute><Notifications /></ProtectedRoute>
            </Route>
            <Route path="/users">
              <ProtectedRoute minRole="super_admin"><Users /></ProtectedRoute>
            </Route>
            <Route path="/audit">
              <ProtectedRoute minRole="root_admin"><Audit /></ProtectedRoute>
            </Route>
            <Route path="/email-settings">
              <ProtectedRoute minRole="super_admin"><EmailSettings /></ProtectedRoute>
            </Route>
            <Route component={NotFound} />
          </Switch>
        </div>
      </main>
    </div>
  );
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <WouterRouter base={import.meta.env.BASE_URL.replace(/\/$/, "")}>
          <AuthProvider>
            <AppLayout />
          </AuthProvider>
        </WouterRouter>
        <Toaster />
      </TooltipProvider>
    </QueryClientProvider>
  );
}

export default App;
