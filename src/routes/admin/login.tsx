import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Loader2 } from "lucide-react";

export const Route = createFileRoute("/admin/login")({
  component: Login,
});

function Login() {
  const navigate = useNavigate();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [resetSent, setResetSent] = useState(false);

  const inputCls = "rounded-sm border border-foreground/10 bg-background px-3 py-2 font-dm-sans text-sm text-foreground placeholder:text-foreground/25 outline-none focus:border-primary transition-colors w-full";

  async function handleLogin(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError("");
    const { error } = await supabase.auth.signInWithPassword({ email, password });
    setLoading(false);
    if (error) setError("Email ou mot de passe incorrect.");
    else navigate({ to: "/admin/dashboard" });
  }

  async function handleReset() {
    if (!email) { setError("Entrez votre email d'abord."); return; }
    await supabase.auth.resetPasswordForEmail(email, { redirectTo: `${window.location.origin}/admin/login` });
    setResetSent(true);
  }

  return (
    <div className="min-h-screen bg-background flex items-center justify-center px-4">
      <div className="w-full max-w-sm">
        <div className="mb-8 text-center">
          <span className="font-bebas text-4xl tracking-widest text-foreground">AAF</span>
          <p className="mt-1 font-dm-sans text-xs text-foreground/40 uppercase tracking-widest">Administration</p>
        </div>

        {resetSent ? (
          <div className="rounded-sm border border-green-500/20 bg-green-500/10 p-4 text-center font-dm-sans text-sm text-green-400">
            Email de réinitialisation envoyé.
          </div>
        ) : (
          <form onSubmit={handleLogin} className="flex flex-col gap-4">
            <input type="email" className={inputCls} placeholder="Email" required value={email} onChange={(e) => setEmail(e.target.value)} />
            <input type="password" className={inputCls} placeholder="Mot de passe" required value={password} onChange={(e) => setPassword(e.target.value)} />
            {error && <p className="font-dm-sans text-xs text-primary">{error}</p>}
            <button type="submit" disabled={loading} className="inline-flex items-center justify-center gap-2 rounded-sm bg-primary py-3 font-dm-sans text-xs font-semibold uppercase tracking-widest text-primary-foreground transition-colors hover:bg-accent hover:text-accent-foreground disabled:opacity-50">
              {loading && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
              Se connecter
            </button>
            <button type="button" onClick={handleReset} className="font-dm-sans text-xs text-foreground/30 hover:text-foreground transition-colors text-center">
              Mot de passe oublié ?
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
