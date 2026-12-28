import { useState, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { ExternalLink, Calendar } from "lucide-react";

export function RdvSection() {
  const [url, setUrl] = useState("");
  const [saved, setSaved] = useState("");
  const [saving, setSaving] = useState(false);
  const [loading, setLoading] = useState(true);
  const [profilId, setProfilId] = useState<string | null>(null);
  const [showSql, setShowSql] = useState(false);

  useEffect(() => {
    supabase.from("profil").select("id, calcom_url").single().then(({ data }) => {
      if (data) {
        setProfilId(data.id);
        if (data.calcom_url) { setUrl(data.calcom_url); setSaved(data.calcom_url); }
      }
      setLoading(false);
    });
  }, []);

  async function save() {
    if (!profilId) { toast.error("Profil introuvable"); return; }
    setSaving(true);
    const clean = url.trim().replace(/^https?:\/\/cal\.com\//, "").replace(/^cal\.com\//, "").replace(/\/$/, "");
    const full = clean ? `https://cal.com/${clean}` : "";
    const { error } = await supabase.from("profil").update({ calcom_url: full || null }).eq("id", profilId);
    if (error) toast.error("Erreur : " + error.message);
    else { toast.success("Lien Cal.com sauvegardé"); setSaved(full); setUrl(full); }
    setSaving(false);
  }

  if (loading) return <div className="h-24 animate-pulse rounded-sm bg-foreground/5" />;

  return (
    <div className="max-w-xl flex flex-col gap-6">
      {/* Intro */}
      <div className="rounded-sm border border-foreground/10 bg-foreground/[0.02] p-5">
        <div className="flex items-center gap-2 mb-2">
          <Calendar className="h-4 w-4 text-primary" />
          <p className="font-dm-sans text-sm font-semibold text-foreground">Cal.com - Prise de rendez-vous</p>
        </div>
        <p className="font-dm-sans text-xs text-foreground/50 leading-relaxed">
          Cal.com gère vos disponibilités, envoie les emails de confirmation et rappels, et se synchronise avec votre calendrier. Créez votre compte sur{" "}
          <a href="https://cal.com" target="_blank" rel="noopener noreferrer" className="text-primary hover:underline">cal.com</a>,
          puis collez votre lien ici.
        </p>
      </div>

      {/* Champ URL */}
      <div>
        <label className="font-dm-sans text-[10px] uppercase tracking-wider text-foreground/40 mb-2 block">
          Votre lien Cal.com
        </label>
        <div className="flex gap-2">
          <input
            value={url}
            onChange={(e) => setUrl(e.target.value)}
            placeholder="cal.com/votre-nom  ou  cal.com/votre-nom/consultation"
            className="flex-1 rounded-sm border border-foreground/15 bg-transparent px-3 py-2 font-dm-sans text-sm text-foreground placeholder:text-foreground/25 focus:border-primary focus:outline-none"
          />
          <button onClick={save} disabled={saving}
            className="rounded-sm bg-primary px-4 py-2 font-dm-sans text-xs font-semibold uppercase tracking-widest text-white hover:bg-primary/85 transition-colors disabled:opacity-50 shrink-0">
            {saving ? "…" : "Sauver"}
          </button>
        </div>
        <p className="font-dm-sans text-[10px] text-foreground/30 mt-1.5">
          Exemple : cal.com/abdoul-aziz-fall/consultation
        </p>
      </div>

      {/* Aperçu */}
      {saved && (
        <div className="rounded-sm border border-green-500/20 bg-green-500/5 p-4 flex items-center justify-between gap-4">
          <div>
            <p className="font-dm-sans text-xs font-semibold text-foreground mb-0.5">Lien actif</p>
            <p className="font-mono text-[10px] text-foreground/50 break-all">{saved}</p>
          </div>
          <a href={saved} target="_blank" rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 rounded-sm border border-foreground/15 px-3 py-1.5 font-dm-sans text-xs text-foreground/60 hover:text-foreground transition-colors shrink-0">
            <ExternalLink className="h-3 w-3" /> Tester
          </a>
        </div>
      )}

      {/* Instructions */}
      <div className="rounded-sm border border-foreground/8 p-4">
        <p className="font-dm-sans text-[10px] uppercase tracking-wider text-foreground/30 mb-3">Comment configurer Cal.com</p>
        <ol className="font-dm-sans text-xs text-foreground/50 space-y-1.5 list-decimal list-inside">
          <li>Créer un compte sur <a href="https://cal.com" target="_blank" rel="noopener noreferrer" className="text-primary hover:underline">cal.com</a></li>
          <li>Connecter votre Google Calendar ou Outlook</li>
          <li>Définir vos disponibilités et créer un type de RDV</li>
          <li>Copier votre lien de réservation et le coller ci-dessus</li>
          <li>Le widget s'affiche automatiquement sur votre page publique</li>
        </ol>
      </div>

      {/* Migration SQL - masquée */}
      <div className="rounded-sm border border-foreground/8">
        <button
          onClick={() => setShowSql(s => !s)}
          className="w-full flex items-center justify-between px-4 py-2.5 font-dm-sans text-[10px] uppercase tracking-wider text-foreground/25 hover:text-foreground/40 transition-colors"
        >
          <span>SQL de migration (si colonne absente)</span>
          <span>{showSql ? "▲" : "▼"}</span>
        </button>
        {showSql && (
          <pre className="font-mono text-[10px] text-primary/80 bg-primary/5 rounded-sm mx-4 mb-4 p-3 overflow-x-auto whitespace-pre-wrap">
{`ALTER TABLE public.profil
  ADD COLUMN IF NOT EXISTS calcom_url TEXT;`}
          </pre>
        )}
      </div>
    </div>
  );
}
