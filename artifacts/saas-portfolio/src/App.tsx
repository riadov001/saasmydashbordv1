import { Switch, Route, Router as WouterRouter } from "wouter";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { Sidebar } from "@/components/layout/Sidebar";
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
import NotFound from "@/pages/not-found";

const queryClient = new QueryClient({
  defaultOptions: {
    queries: { retry: 1, staleTime: 30000 },
  },
});

function Router() {
  return (
    <div className="flex h-screen overflow-hidden bg-background">
      <Sidebar />
      <main className="flex-1 overflow-y-auto">
        <Switch>
          <Route path="/" component={Dashboard} />
          <Route path="/apps" component={Apps} />
          <Route path="/apps/:id" component={AppDetail} />
          <Route path="/tasks" component={Tasks} />
          <Route path="/finance" component={Finance} />
          <Route path="/resources" component={Resources} />
          <Route path="/monitoring" component={Monitoring} />
          <Route path="/risks" component={Risks} />
          <Route path="/notifications" component={Notifications} />
          <Route path="/users" component={Users} />
          <Route path="/audit" component={Audit} />
          <Route component={NotFound} />
        </Switch>
      </main>
    </div>
  );
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <WouterRouter base={import.meta.env.BASE_URL.replace(/\/$/, "")}>
          <Router />
        </WouterRouter>
        <Toaster />
      </TooltipProvider>
    </QueryClientProvider>
  );
}

export default App;
