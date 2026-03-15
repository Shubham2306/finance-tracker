import { Route, Redirect } from "wouter";

interface ProtectedRouteProps {
  path: string;
  component: React.ComponentType<any>;
}

export function ProtectedRoute({
  path,
  component: Component,
}: ProtectedRouteProps) {
  const expiry = localStorage.getItem("expiry");

  const isValid =
    expiry && new Date(expiry).getTime() > Date.now();

  return (
    <Route path={path}>
      {isValid ? <Component /> : <Redirect to="/" />}
    </Route>
  );
}
