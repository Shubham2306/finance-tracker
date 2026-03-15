import { Switch, Route } from "wouter";
import { queryClient } from "./lib/queryClient";
import { QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { ProtectedRoute } from "@/components/protected-route";
import Dashboard from "@/pages/dashboard";
import LoanPage from "@/pages/loan";
import BudgetPage from "@/pages/budget";
import CreditInfo from "@/pages/creditcard";
import AuthPage from "@/pages/auth";
import GoalsPage from "@/pages/goals";
import ReportPage from "@/pages/report";
import { useTheme } from "@/hooks/use-theme";
import NotFound from "@/pages/not-found";

function Router() {
  useTheme();
  return (
    <Switch>
      <Route path="/" component={AuthPage} />

      <ProtectedRoute path="/dashboard" component={Dashboard} />
      <ProtectedRoute path="/loan" component={LoanPage} />
      <ProtectedRoute path="/budget" component={BudgetPage} />
      <ProtectedRoute path="/goals" component={GoalsPage} />
      <ProtectedRoute path="/report" component={ReportPage} />
      <ProtectedRoute path="/creditcard" component={CreditInfo} />
      <Route component={NotFound} />
    </Switch>
  );
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <Toaster />
        <Router />
      </TooltipProvider>
    </QueryClientProvider>
  );
}

export default App;
