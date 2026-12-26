import { createFileRoute, Link } from "@tanstack/react-router";
import { useState, useEffect, useRef } from "react";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { Clock, Banknote, Loader2 } from "lucide-react";

export const Route = createFileRoute("/contact")({
  head: () => ({
    meta: [
      { title: "Contact — AAF" },
      { name: "description", content: "Contactez Abdoul Aziz Fall — design graphique, recherche, collaborations." },
    ],
  }),
  component: Contact,
});

type Poste = { id: string; titre: string; duree: string | null; remuneration: number | null; devise: string | null };

const SUBJECTS = ["Collaboration", "Recherche", "Cours", "Recrutement", "Rendez-vous", "Autre"];

function CalEmbed({ url }: { url: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const initialized = useRef(false);

  useEffect(() => {
    if (initialized.current || !ref.current) return;
    initialized.current = true;
    const slug = url.replace(/^https?:\/\/cal\.com\//, "").replace(/\/$/, "");

    // If script already loaded (e.g. from a previous mount), init directly
    // @ts-expect-error
    if (window.Cal) {
      // @ts-expect-error
      window.Cal("init", { origin: "https://cal.com" });
      // @ts-expect-error
      window.Cal("inline", { elementOrSelector: "#cal-embed-contact", calLink: slug });
      return;
    }

    const script = document.createElement("script");
    script.src = "https://app.cal.com/embed/embed.js";
    script.async = true;
    script.onload = () => {
      // @ts-expect-error
      if (window.Cal) {
        // @ts-expect-error
        window.Cal("init", { origin: "https://cal.com" });
        // @ts-expect-error
        window.Cal("inline", { elementOrSelector: "#cal-embed-contact", calLink: slug });
      }
    };
    document.head.appendChild(script);
  }, [url]);

  return (
    <div ref={ref} className="mt-6">
      <div id="cal-embed-contact" style={{ width: "100%", height: "680px", overflow: "scroll" }} />
    </div>
  );
}

function Contact() {
  const [form, setForm] = useState({ nom: "", email: "", sujet: "Collaboration", message: "", hp: "" });
  const [sending, setSending] = useState(false);
  const [sent, setSent] = useState(false);
  const [postes, setPostes] = useState<Poste[]>([]);
  const [calcomUrl, setCalcomUrl] = useState<string | null>(null);

  useEffect(() => {
    supabase.from("postes").select("id,titre,duree,remuneration,devise").eq("statut", "ouvert").order("created_at", { ascending: false }).then(({ data }) => {
      if (data) setPostes(data as Poste[]);
    });
    supabase.from("profil").select("calcom_url").single().then(({ data }) => {
      if (data?.calcom_url) setCalcomUrl(data.calcom_url);
    });
  }, []);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (form.hp) return;
    setSending(true);
    const { error } = await supabase.from("messages").insert({ nom: form.nom, email: form.email, sujet: form.sujet, message: form.message });
    setSending(false);
    if (error) toast.error("Erreur lors de l'envoi. Veuillez réessayer.");
    else { toast.success("Message envoyé !"); setSent(true); }
  }

  const inputCls = "rounded-sm border border-foreground/10 bg-background px-3 py-2 font-dm-sans text-sm text-foreground placeholder:text-foreground/25 outline-none focus:border-primary transition-colors w-full";
  const isRdv = form.sujet === "Rendez-vous";

  return (
    <div className="min-h-screen bg-background pt-24">
      <div className="mx-auto max-w-4xl px-4 sm:px-8 py-10 sm:py-16">
        <span className="font-dm-sans text-xs uppercase tracking-[0.2em] text-primary">Contact</span>
        <h1 className="mt-2 font-bebas text-[clamp(2.5rem,6vw,4.5rem)] uppercase leading-tight tracking-wider text-foreground">
          Me contacter
        </h1>

        {sent ? (
          <div className="mt-10 rounded-sm border border-green-500/20 bg-green-500/10 p-8 text-center">
            <p className="font-dm-serif text-xl text-green-400">Message envoyé !</p>
            <p className="mt-2 font-dm-sans text-sm text-foreground/50">Je vous répondrai dans les meilleurs délais.</p>
          </div>
        ) : (
          <div className="mt-10 max-w-xl">
            {/* Honeypot */}
            <input type="text" name="hp" value={form.hp} onChange={(e) => setForm({ ...form, hp: e.target.value })} className="hidden" tabIndex={-1} autoComplete="off" />

            {/* Subject selector — always visible */}
            <select className={inputCls} value={form.sujet} onChange={(e) => setForm({ ...form, sujet: e.target.value })}>
              {SUBJECTS.map((s) => <option key={s} value={s}>{s}</option>)}
            </select>

            {/* Cal.com embed when Rendez-vous is selected */}
            {isRdv ? (
              calcomUrl ? (
                <CalEmbed url={calcomUrl} />
              ) : (
                <div className="mt-6 rounded-sm border border-primary/30 bg-primary/5 py-12 px-6 text-center">
                  <p className="font-dm-sans text-sm font-semibold text-foreground/70 mb-1">Calendrier non configuré</p>
                  <p className="font-dm-sans text-xs text-foreground/40">La prise de rendez-vous sera disponible prochainement.</p>
                </div>
              )
            ) : (
              /* Regular contact form */
              <form onSubmit={handleSubmit} className="flex flex-col gap-4 mt-4">
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <input className={inputCls} placeholder="Nom complet *" required value={form.nom} onChange={(e) => setForm({ ...form, nom: e.target.value })} />
                  <input type="email" className={inputCls} placeholder="Adresse e-mail *" required value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
                </div>
                <textarea className={inputCls} rows={5} placeholder="Votre message *" required value={form.message} onChange={(e) => setForm({ ...form, message: e.target.value })} />
                <button type="submit" disabled={sending} className="inline-flex items-center justify-center gap-2 rounded-sm bg-primary px-6 py-3 font-dm-sans text-xs font-semibold uppercase tracking-widest text-primary-foreground transition-colors hover:bg-accent hover:text-accent-foreground disabled:opacity-50">
                  {sending && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                  Envoyer le message
                </button>
              </form>
            )}
          </div>
        )}

        {/* Recrutement section */}
        {postes.length > 0 && (
          <div className="mt-20 border-t border-foreground/10 pt-12">
            <div className="flex items-center justify-between mb-8">
              <div>
                <span className="font-dm-sans text-xs uppercase tracking-[0.2em] text-primary">Recrutement</span>
                <h2 className="mt-1 font-bebas text-3xl uppercase tracking-wider text-foreground">Rejoindre l'équipe</h2>
              </div>
              <Link to="/recrutement" className="font-dm-sans text-xs text-primary hover:text-accent uppercase tracking-widest transition-colors">Voir toutes →</Link>
            </div>
            <div className="flex flex-col gap-3">
              {postes.map((p) => (
                <div key={p.id} className="flex items-center justify-between rounded-sm border border-foreground/10 px-6 py-4 hover:border-foreground/20 transition-colors">
                  <div>
                    <p className="font-dm-serif text-lg text-foreground">{p.titre}</p>
                    <div className="flex gap-4 mt-1">
                      {p.duree && <span className="inline-flex items-center gap-1.5 font-dm-sans text-xs text-foreground/50"><Clock className="h-3 w-3 text-primary" /> {p.duree}</span>}
                      {p.remuneration && <span className="inline-flex items-center gap-1.5 font-dm-sans text-xs text-foreground/50"><Banknote className="h-3 w-3 text-primary" /> {p.remuneration.toLocaleString("fr-FR")} {p.devise ?? "FCFA"}/mois</span>}
                    </div>
                  </div>
                  <button onClick={() => { setForm((f) => ({ ...f, sujet: "Recrutement", message: `Candidature pour le poste : ${p.titre}` })); window.scrollTo({ top: 0, behavior: "smooth" }); }} className="rounded-sm bg-primary px-4 py-2 font-dm-sans text-xs font-semibold uppercase tracking-widest text-primary-foreground transition-colors hover:bg-accent hover:text-accent-foreground">
                    Postuler →
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
