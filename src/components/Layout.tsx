import { Link, useRouterState } from "@tanstack/react-router";
import { Moon, Sun, Menu, X } from "lucide-react";
import { useState } from "react";
import { useTheme } from "./ThemeProvider";

const NAV_LINKS = [
  { to: "/", label: "Accueil" },
  { to: "/a-propos", label: "À propos" },
  { to: "/cours", label: "Cours" },
  { to: "/recherche", label: "Recherche" },
  { to: "/consultance", label: "Consultance" },
  { to: "/agenda", label: "Événements" },
  { to: "/contact", label: "Contact" },
];

function Navbar() {
  const { theme, toggle } = useTheme();
  const [open, setOpen] = useState(false);
  const state = useRouterState();
  const path = state.location.pathname;

  return (
    <nav className="fixed top-0 left-0 right-0 z-50 border-b border-foreground/10 bg-background/80 backdrop-blur-md">
      <div className="mx-auto flex max-w-6xl items-center justify-between px-4 sm:px-8 h-16">
        <Link to="/" className="flex items-center">
          <img
            src="/Logo_AAF-01.svg"
            alt="AAF"
            className="h-11 dark:invert transition-opacity hover:opacity-70"
            onError={(e) => {
              const img = e.target as HTMLImageElement;
              img.style.display = "none";
              const span = document.createElement("span");
              span.className = "font-bebas text-2xl tracking-widest text-foreground";
              span.textContent = "AAF";
              img.parentNode?.appendChild(span);
            }}
          />
        </Link>

        {/* Desktop nav */}
        <div className="hidden md:flex items-center gap-6">
          {NAV_LINKS.map((l) => (
            <Link
              key={l.to}
              to={l.to}
              className={`font-dm-sans text-xs uppercase tracking-widest transition-colors ${
                path === l.to ? "text-primary" : "text-foreground/50 hover:text-foreground"
              }`}
            >
              {l.label}
            </Link>
          ))}
        </div>

        <div className="flex items-center gap-3">
          <button onClick={toggle} className="rounded-sm p-2 text-foreground/40 hover:text-foreground transition-colors">
            {theme === "dark" ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
          </button>
          <button onClick={() => setOpen((v) => !v)} className="md:hidden rounded-sm p-2 text-foreground/40 hover:text-foreground transition-colors">
            {open ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {/* Mobile menu */}
      {open && (
        <div className="md:hidden border-t border-foreground/10 bg-background px-4 py-4 flex flex-col gap-3">
          {NAV_LINKS.map((l) => (
            <Link
              key={l.to}
              to={l.to}
              onClick={() => setOpen(false)}
              className={`font-dm-sans text-sm uppercase tracking-widest py-2 transition-colors ${
                path === l.to ? "text-primary" : "text-foreground/50"
              }`}
            >
              {l.label}
            </Link>
          ))}
        </div>
      )}
    </nav>
  );
}

function Footer() {
  return (
    <footer className="border-t border-foreground/10 py-10 mt-20">
      <div className="mx-auto max-w-6xl px-4 sm:px-8 flex flex-col sm:flex-row items-center justify-between gap-4">
        <span className="font-bebas text-xl tracking-widest text-foreground/30">AAF</span>
        <div className="flex gap-6">
          {NAV_LINKS.map((l) => (
            <Link key={l.to} to={l.to} className="font-dm-sans text-xs text-foreground/30 hover:text-foreground/60 uppercase tracking-widest transition-colors">
              {l.label}
            </Link>
          ))}
        </div>
        <div className="flex items-center gap-4">
          <p className="font-dm-sans text-xs text-foreground/20">© {new Date().getFullYear()} Abdoul Aziz Fall</p>
          <Link to="/merci" className="font-dm-sans text-xs text-foreground/20 hover:text-foreground/50 uppercase tracking-widest transition-colors">Merci</Link>
        </div>
      </div>
    </footer>
  );
}

export function Layout({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-screen bg-background">
      <Navbar />
      <main>{children}</main>
      <Footer />
    </div>
  );
}
