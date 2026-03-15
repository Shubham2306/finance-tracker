import { ReactNode, useState } from "react";
import { Link, useLocation } from "wouter";
import { Wallet, Lightbulb, Search, User, Menu, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { useTheme } from "@/hooks/use-theme";

interface LayoutProps {
  children: ReactNode;
}

export function Layout({ children }: LayoutProps) {
  const [location] = useLocation();
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const { darkMode, toggleTheme } = useTheme();

  const navLinks = [
    { href: "/dashboard", label: "Dashboard" },
    { href: "/loan", label: "Loan" },
    { href: "/budget", label: "Budget" },
    { href: "/goals", label: "Goals" },
    { href: "/report", label: "Report" },
    { href: "/creditcard", label: "Debt" },
  ];

  return (
    <div className="min-h-screen bg-background flex flex-col font-sans">
      <header className="sticky top-0 z-50 w-full border-b bg-card/80 backdrop-blur-xl">
        <div className="container mx-auto px-4 h-16 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-lg bg-primary flex items-center justify-center shadow-lg shadow-primary/25">
              <Wallet className="w-5 h-5 text-primary-foreground" />
            </div>
            <span className="font-bold text-lg tracking-tight">
              Finance Tracker
            </span>
          </div>

          <nav className="hidden md:flex items-center gap-6 text-sm font-medium text-muted-foreground">
            {navLinks.map((link) => (
              <Link
                key={link.label}
                href={link.href}
                className={cn(
                  "transition-colors hover:text-foreground",
                  location === link.href && "text-foreground",
                )}
              >
                {link.label}
              </Link>
            ))}
          </nav>

          <div className="flex items-center gap-2">
            <div className="hidden sm:flex items-center gap-3 mr-2">
              <Button
                variant="ghost"
                size="icon"
                className="text-muted-foreground"
              >
                <Search className="w-5 h-5" />
              </Button>
              <Button
                variant="ghost"
                size="icon"
                onClick={() => toggleTheme(!darkMode)}
                className={cn(
                  "transition-colors",
                  darkMode
                    ? "text-yellow-400 hover:text-yellow-300"
                    : "text-muted-foreground hover:text-foreground",
                )}
                title={
                  darkMode ? "Switch to Light Mode" : "Switch to Dark Mode"
                }
              >
                <Lightbulb
                  className={cn("w-5 h-5", darkMode && "fill-yellow-400")}
                />
              </Button>
            </div>

            <div
              className="w-8 h-8 rounded-full bg-secondary border border-border flex items-center justify-center cursor-pointer hover:ring-2 hover:ring-primary/20 transition-all"
              onClick={() => (window.location.href = "/")}
            >
              <User className="w-4 h-4 text-secondary-foreground" />
            </div>

            <Button
              variant="ghost"
              size="icon"
              className="md:hidden text-muted-foreground"
              onClick={() => setIsMenuOpen(!isMenuOpen)}
            >
              {isMenuOpen ? (
                <X className="w-6 h-6" />
              ) : (
                <Menu className="w-6 h-6" />
              )}
            </Button>
          </div>
        </div>

        {/* Mobile Menu */}
        {isMenuOpen && (
          <div className="md:hidden border-b bg-card animate-in slide-in-from-top duration-300">
            <nav className="container mx-auto px-4 py-4 flex flex-col gap-4 text-sm font-medium">
              {navLinks.map((link) => (
                <Link
                  key={link.label}
                  href={link.href}
                  className={cn(
                    "py-2 transition-colors hover:text-foreground",
                    location === link.href
                      ? "text-primary font-bold"
                      : "text-muted-foreground",
                  )}
                  onClick={() => setIsMenuOpen(false)}
                >
                  {link.label}
                </Link>
              ))}
              <div className="flex items-center gap-4 pt-4 border-t mt-2">
                <Button variant="outline" size="sm" className="flex-1 gap-2">
                  <Search className="w-4 h-4" /> Search
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  className={cn(
                    "flex-1 gap-2",
                    darkMode && "text-yellow-500 border-yellow-500/30",
                  )}
                  onClick={() => toggleTheme(!darkMode)}
                >
                  <Lightbulb
                    className={cn(
                      "w-4 h-4",
                      darkMode && "fill-yellow-400 text-yellow-400",
                    )}
                  />
                  {darkMode ? "Light Mode" : "Dark Mode"}
                </Button>
              </div>
            </nav>
          </div>
        )}
      </header>

      <main className="flex-1 container mx-auto px-4 py-8 max-w-6xl">
        {children}
      </main>
    </div>
  );
}
