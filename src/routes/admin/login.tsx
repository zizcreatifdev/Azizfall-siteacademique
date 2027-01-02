import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Loader2, Eye, EyeOff } from "lucide-react";

export const Route = createFileRoute("/admin/login")({
  component: Login,
});

function Login() {
  const navigate = useNavigate();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPwd, setShowPwd] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [resetSent, setResetSent] = useState(false);
  const [resetMode, setResetMode] = useState(false);

  async function handleLogin(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError("");
    const { error } = await supabase.auth.signInWithPassword({ email, password });
    setLoading(false);
    if (error) setError("Email ou mot de passe incorrect.");
    else navigate({ to: "/admin/dashboard", search: { section: "messages", sub: "" } });
  }

  async function handleReset(e: React.FormEvent) {
    e.preventDefault();
    if (!email) { setError("Entrez votre email."); return; }
    setLoading(true);
    await supabase.auth.resetPasswordForEmail(email, { redirectTo: `${window.location.origin}/admin/login` });
    setLoading(false);
    setResetSent(true);
  }

  return (
    <div className="min-h-screen bg-background flex">
      {/* Panneau gauche - déco */}
      <div className="hidden lg:flex lg:w-1/2 relative bg-foreground overflow-hidden items-end p-16">
        {/* Grille décorative */}
        <div className="absolute inset-0 opacity-5" style={{ backgroundImage: "linear-gradient(var(--color-background) 1px, transparent 1px), linear-gradient(90deg, var(--color-background) 1px, transparent 1px)", backgroundSize: "48px 48px" }} />
        {/* Cercle accent */}
        <div className="absolute top-1/3 right-0 translate-x-1/2 h-96 w-96 rounded-full border border-primary/20" />
        <div className="absolute top-1/3 right-0 translate-x-1/2 h-64 w-64 rounded-full border border-primary/30" />
        <div className="absolute top-[38%] right-[-80px] h-32 w-32 rounded-full bg-primary/10" />
        {/* Logo + texte */}
        <div className="relative z-10">
          <img src="/Logo_AAF-01.svg" alt="AAF" className="h-16 mb-8 invert opacity-90" onError={(e) => { (e.target as HTMLImageElement).style.display = "none"; }} />
          <p className="font-dm-serif text-4xl text-background leading-tight">
            Espace<br />Administration
          </p>
          <p className="mt-4 font-dm-sans text-sm text-background/40 leading-relaxed max-w-xs">
            Gérez votre contenu académique, vos publications, cours et candidatures.
          </p>
        </div>
      </div>

      {/* Panneau droit - formulaire */}
      <div className="flex-1 flex flex-col items-center justify-center px-6 py-12">
        {/* Logo mobile */}
        <div className="lg:hidden mb-10 text-center">
          <img src="/Logo_AAF-01.svg" alt="AAF" className="h-10 mx-auto mb-3 dark:invert" onError={(e) => { (e.target as HTMLImageElement).style.display = "none"; }} />
        </div>

        <div className="w-full max-w-sm">
          {!resetMode ? (
            <>
              <div className="mb-8">
                <h1 className="font-dm-serif text-3xl text-foreground">Connexion</h1>
                <p className="mt-1.5 font-dm-sans text-sm text-foreground/40">Accès réservé à l'administrateur.</p>
              </div>

              <form onSubmit={handleLogin} className="flex flex-col gap-4">
                {/* Email */}
                <div className="flex flex-col gap-1.5">
                  <label className="font-dm-sans text-xs text-foreground/50 uppercase tracking-widest">Email</label>
                  <input
                    type="email"
                    autoComplete="email"
                    className="rounded-sm border border-foreground/15 bg-transparent px-4 py-3 font-dm-sans text-sm text-foreground placeholder:text-foreground/20 outline-none focus:border-primary transition-colors"
                    placeholder="admin@exemple.com"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                  />
                </div>

                {/* Mot de passe */}
                <div className="flex flex-col gap-1.5">
                  <label className="font-dm-sans text-xs text-foreground/50 uppercase tracking-widest">Mot de passe</label>
                  <div className="relative">
                    <input
                      type={showPwd ? "text" : "password"}
                      autoComplete="current-password"
                      className="w-full rounded-sm border border-foreground/15 bg-transparent px-4 py-3 pr-11 font-dm-sans text-sm text-foreground placeholder:text-foreground/20 outline-none focus:border-primary transition-colors"
                      placeholder="••••••••"
                      required
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                    />
                    <button type="button" onClick={() => setShowPwd(!showPwd)} className="absolute right-3 top-1/2 -translate-y-1/2 text-foreground/30 hover:text-foreground transition-colors">
                      {showPwd ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                    </button>
                  </div>
                </div>

                {error && (
                  <div className="rounded-sm border border-primary/20 bg-primary/8 px-4 py-3 font-dm-sans text-xs text-primary">
                    {error}
                  </div>
                )}

                <button
                  type="submit"
                  disabled={loading}
                  className="mt-2 inline-flex items-center justify-center gap-2 rounded-sm bg-primary py-3.5 font-dm-sans text-xs font-semibold uppercase tracking-widest text-primary-foreground transition-colors hover:bg-accent hover:text-accent-foreground disabled:opacity-50"
                >
                  {loading && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                  {loading ? "Connexion…" : "Se connecter"}
                </button>

                <button
                  type="button"
                  onClick={() => { setResetMode(true); setError(""); }}
                  className="font-dm-sans text-xs text-foreground/30 hover:text-foreground transition-colors text-center pt-1"
                >
                  Mot de passe oublié ?
                </button>
              </form>
            </>
          ) : (
            <>
              <div className="mb-8">
                <h1 className="font-dm-serif text-3xl text-foreground">Réinitialisation</h1>
                <p className="mt-1.5 font-dm-sans text-sm text-foreground/40">Recevez un lien par email.</p>
              </div>

              {resetSent ? (
                <div className="rounded-sm border border-green-500/20 bg-green-500/10 p-5 text-center">
                  <p className="font-dm-sans text-sm text-green-400 mb-1">Email envoyé !</p>
                  <p className="font-dm-sans text-xs text-foreground/40">Vérifiez votre boîte de réception.</p>
                </div>
              ) : (
                <form onSubmit={handleReset} className="flex flex-col gap-4">
                  <div className="flex flex-col gap-1.5">
                    <label className="font-dm-sans text-xs text-foreground/50 uppercase tracking-widest">Email</label>
                    <input
                      type="email"
                      className="rounded-sm border border-foreground/15 bg-transparent px-4 py-3 font-dm-sans text-sm text-foreground placeholder:text-foreground/20 outline-none focus:border-primary transition-colors"
                      placeholder="admin@exemple.com"
                      required
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                    />
                  </div>
                  {error && <p className="font-dm-sans text-xs text-primary">{error}</p>}
                  <button type="submit" disabled={loading} className="inline-flex items-center justify-center gap-2 rounded-sm bg-primary py-3.5 font-dm-sans text-xs font-semibold uppercase tracking-widest text-primary-foreground hover:bg-accent hover:text-accent-foreground disabled:opacity-50 transition-colors">
                    {loading && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                    Envoyer le lien
                  </button>
                </form>
              )}

              <button onClick={() => { setResetMode(false); setResetSent(false); setError(""); }} className="mt-4 font-dm-sans text-xs text-foreground/30 hover:text-foreground transition-colors text-center w-full">
                ← Retour à la connexion
              </button>
            </>
          )}
        </div>

        <p className="absolute bottom-6 font-dm-sans text-[10px] text-foreground/15 uppercase tracking-widest">
          AAF - Espace privé
        </p>
      </div>
    </div>
  );
}
