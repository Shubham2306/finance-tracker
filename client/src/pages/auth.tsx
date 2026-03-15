import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useState } from "react";
import { useLocation } from "wouter";
import { Wallet } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { useLogin } from "@/hooks/use-auth";

export default function AuthPage() {
  const { toast } = useToast();
  const [, setLocation] = useLocation();
  const [isLogin, ] = useState(true);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const performLogin = useLogin();
  const expiry = localStorage.getItem("expiry")
  if(expiry && new Date(expiry) > new Date()) {
    setLocation("/dashboard");
  }
  const handleSubmit = () => {
    performLogin.mutate(
      { email, password },
      {
        onSuccess: (data) => {
          toast({ title: "Logged In successfully" });
          localStorage.setItem("expiry", data.expiry);
          setLocation("/dashboard");
        },
        onError: () => {
          toast({
            title: "Login failed",
            description: "Invalid credentials",
            variant: "destructive",
          });
        },
      },
    );
  };

  return (
    <div className="min-h-screen w-full flex items-center justify-center bg-muted/30 p-4">
      <Card className="w-full max-w-md shadow-xl border-none">
        <CardHeader className="space-y-1 flex flex-col items-center">
          <div className="w-12 h-12 rounded-xl bg-primary flex items-center justify-center shadow-lg shadow-primary/25 mb-4">
            <Wallet className="w-7 h-7 text-primary-foreground" />
          </div>
          <CardTitle className="text-2xl font-bold tracking-tight">
            {isLogin ? "Welcome back" : "Create an account"}
          </CardTitle>
          <CardDescription>
            {isLogin
              ? "Enter your credentials to access your tracker"
              : "Enter your details to start tracking your finances"}
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          {!isLogin && (
            <div className="space-y-2">
              <Label htmlFor="name">Full Name</Label>
              <Input id="name" placeholder="John Doe" />
            </div>
          )}
          <div className="space-y-2">
            <Label htmlFor="email">Email</Label>
            <Input
              id="email"
              type="email"
              placeholder="m@example.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="password">Password</Label>
            <Input
              id="password"
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
          </div>
          <Button
            className="w-full h-11 text-base font-semibold"
            onClick={handleSubmit}
            data-testid="button-auth-submit"
          >
            {isLogin ? "Sign In" : "Sign Up"}
          </Button>
        </CardContent>
      </Card>
    </div>
  );
}
