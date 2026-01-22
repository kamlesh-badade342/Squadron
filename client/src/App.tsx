import { Switch, Route, useLocation } from "wouter";
import { queryClient } from "./lib/queryClient";
import { QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { AuthProvider, useAuth } from "@/hooks/use-auth";
import NotFound from "@/pages/not-found";

// Pages
import Login from "@/pages/Login";
import FinanceDashboard from "@/pages/finance/Dashboard";
import ManagerDashboard from "@/pages/manager/Dashboard";
import EmployeeVerification from "@/pages/employee/Verification";
import VerificationReview from "@/pages/finance/VerificationReview";

function ProtectedRoute({ 
  component: Component, 
  allowedRoles 
}: { 
  component: React.ComponentType, 
  allowedRoles: string[] 
}) {
  const { user, isLoading } = useAuth();
  const [, setLocation] = useLocation();

  if (isLoading) return <div className="min-h-screen flex items-center justify-center">Loading...</div>;

  if (!user) {
    setLocation("/");
    return null;
  }

  if (!allowedRoles.includes(user.role)) {
    setLocation("/"); // Or unauthorized page
    return null;
  }

  return <Component />;
}

function Router() {
  return (
    <Switch>
      <Route path="/" component={Login} />
      
      {/* Finance Routes */}
      <Route path="/finance">
        <ProtectedRoute component={FinanceDashboard} allowedRoles={['finance']} />
      </Route>
      <Route path="/finance/reviews">
        <ProtectedRoute component={VerificationReview} allowedRoles={['finance']} />
      </Route>

      {/* Manager Routes */}
      <Route path="/manager">
        <ProtectedRoute component={ManagerDashboard} allowedRoles={['manager']} />
      </Route>

      {/* Employee Routes */}
      <Route path="/employee">
        <ProtectedRoute component={EmployeeVerification} allowedRoles={['employee']} />
      </Route>

      <Route component={NotFound} />
    </Switch>
  );
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <AuthProvider>
          <Toaster />
          <Router />
        </AuthProvider>
      </TooltipProvider>
    </QueryClientProvider>
  );
}

export default App;
