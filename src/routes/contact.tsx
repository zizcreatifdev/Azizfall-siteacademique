import { createFileRoute, Link } from "@tanstack/react-router";
import { useState, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { Clock, Banknote, Loader2, Mail, MapPin, Timer } from "lucide-react";

export const Route = createFileRoute("/contact")({
  head: () => ({
    meta: [
      { title: "Contact — AAF" },
      { name: "description", content: "Contactez Abdoul Aziz Fall — collaborations, recherche, rendez-vous." },
    ],
  }),
  component: Contact,
});

type Poste = { id: string; titre: string; duree: string | null; remuneration: number | null; devise: string | null };
type Profil = { email: string | null; institution: string | null; calcom_url: string | null };

const SUBJECTS = [
  { id: "Collaboration", label: "Collaboration" },
  { id: "Recherche", label: "Recherche" },
  { id: "Cours", label: "Cours" },
  { id: "Recrutement", label: "Recrutement" },
  { id: "Rendez-vous", label: "Rendez-vous" },
  { id: "Autre", label: "Autre" },
];

function CalEmbed({ url }: { url: string }) {
  const src = url.replace(/\/?$/, "") + "?embed=true&hideEventTypeDetails=0&layout=month_view";
  return (
    <div className="rounded-sm overflow-hidden border border-foreground/10">
      <iframe src={src} title="Réserver un rendez-vous" frameBorder="0"
        style={{ width: "100%", height: "680px", display: "block" }} allow="payment" />
    </div>
  );
}

function Contact() {
  const [sujet, setSujet] = useState("Collaboration");
  const [form, setForm] = useState({ nom: "", email: "", message: "", hp: "" });
  const [sending, setSending] = useState(false);
  const [sent, setSent] = useState(false);
  const [postes, setPostes] = useState<Poste[]>([]);
  const [profil, setProfil] = useState<Profil | null>(null);

  useEffect(() => {
    supabase.from("postes").select("id,titre,duree,remuneration,devise").eq("statut", "ouvert").order("created_at", { ascending: false }).then(({ data }) => {
      if (data) setPostes(data as Poste[]);
    });
    supabase.from("profil").select("email,institution,calcom_url").single().then(({ data }) => {
      if (data) setProfil(data as Profil);
    });
  }, []);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (form.hp) return;
    setSending(true);
    const { error } = await supabase.from("messages").insert({ nom: form.nom, email: form.email, sujet, message: form.message });
    setSending(false);
    if (error) toast.error("Erreur lors de l'envoi. Veuillez réessayer.");
    else { toast.success("Message envoyé !"); setSent(true); }
  }

  const isRdv = sujet === "Rendez-vous";
  const inputCls = "rounded-sm border border-foreground/10 bg-background px-3 py-2.5 font-dm-sans text-sm text-foreground placeholder:text-foreground/25 outline-none focus:border-primary transition-colors w-full";

  return (
    <div className="min-h-screen bg-background pt-24">
      <div className="mx-auto max-w-6xl px-4 sm:px-8 py-10 sm:py-16">

        {/* Header */}
        <div className="mb-12">
          <span className="font-dm-sans text-xs uppercase tracking-[0.2em] text-primary">Contact</span>
          <h1 className="mt-2 font-bebas text-[clamp(3rem,7vw,5.5rem)] uppercase leading-none tracking-wider text-foreground">
            Me contacter
          </h1>
          <p className="mt-3 font-dm-serif text-lg italic text-foreground/50 max-w-lg">
            Pour une collaboration, une question académique ou prendre rendez-vous directement.
          </p>
        </div>

        {/* Two-column layout */}
        <div className="grid grid-cols-1 lg:grid-cols-[300px_1fr] gap-12 lg:gap-20">

          {/* Left — Info */}
          <div className="flex flex-col gap-8">
            <div>
              <p className="font-dm-sans text-[10px] uppercase tracking-widest text-foreground/30 mb-4">Informations</p>
              <div className="flex flex-col gap-4">
                {profil?.email && (
                  <div className="flex items-start gap-3">
                    <Mail className="h-4 w-4 text-primary mt-0.5 shrink-0" />
                    <div>
                      <p className="font-dm-sans text-[10px] uppercase tracking-wider text-foreground/30 mb-0.5">Email</p>
                      <a href={`mailto:${profil.email}`} className="font-dm-sans text-sm text-foreground/70 hover:text-primary transition-colors break-all">
                        {profil.email}
                      </a>
                    </div>
                  </div>
                )}
                {profil?.institution && (
                  <div className="flex items-start gap-3">
                    <MapPin className="h-4 w-4 text-primary mt-0.5 shrink-0" />
                    <div>
                      <p className="font-dm-sans text-[10px] uppercase tracking-wider text-foreground/30 mb-0.5">Institution</p>
                      <p className="font-dm-sans text-sm text-foreground/70">{profil.institution}</p>
                    </div>
                  </div>
                )}
                <div className="flex items-start gap-3">
                  <Timer className="h-4 w-4 text-primary mt-0.5 shrink-0" />
                  <div>
                    <p className="font-dm-sans text-[10px] uppercase tracking-wider text-foreground/30 mb-0.5">Délai de réponse</p>
                    <p className="font-dm-sans text-sm text-foreground/70">2 à 3 jours ouvrables</p>
                  </div>
                </div>
              </div>
            </div>

            {/* Divider */}
            <div className="border-t border-foreground/8" />

            <div>
              <p className="font-dm-sans text-[10px] uppercase tracking-widest text-foreground/30 mb-3">Je peux vous aider pour</p>
              <ul className="font-dm-sans text-sm text-foreground/50 space-y-1.5">
                <li>— Collaborations de recherche</li>
                <li>— Encadrement & direction de thèse</li>
                <li>— Interventions & conférences</li>
                <li>— Partenariats académiques</li>
              </ul>
            </div>
          </div>

          {/* Right — Form */}
          <div>
            {/* Subject chips */}
            <div className="flex flex-wrap gap-2 mb-8">
              {SUBJECTS.map((s) => (
                <button key={s.id} onClick={() => setSujet(s.id)}
                  className={`rounded-sm px-4 py-2 font-dm-sans text-xs font-semibold uppercase tracking-widest transition-colors ${
                    sujet === s.id
                      ? "bg-primary text-white"
                      : "border border-foreground/15 text-foreground/50 hover:border-foreground/30 hover:text-foreground"
                  }`}>
                  {s.label}
                </button>
              ))}
            </div>

            {/* Content */}
            {sent ? (
              <div className="rounded-sm border border-green-500/20 bg-green-500/10 p-10 text-center">
                <p className="font-dm-serif text-2xl text-green-400">Message envoyé !</p>
                <p className="mt-2 font-dm-sans text-sm text-foreground/50">Je vous répondrai dans les meilleurs délais.</p>
              </div>
            ) : isRdv ? (
              profil?.calcom_url ? (
                <CalEmbed url={profil.calcom_url} />
              ) : (
                <div className="rounded-sm border border-primary/20 bg-primary/5 py-16 text-center">
                  <p className="font-dm-sans text-sm font-semibold text-foreground/60 mb-1">Calendrier non configuré</p>
                  <p className="font-dm-sans text-xs text-foreground/35">La prise de rendez-vous sera disponible prochainement.</p>
                </div>
              )
            ) : (
              <form onSubmit={handleSubmit} className="flex flex-col gap-4">
                <input type="text" name="hp" value={form.hp} onChange={(e) => setForm({ ...form, hp: e.target.value })} className="hidden" tabIndex={-1} autoComplete="off" />
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <input className={inputCls} placeholder="Nom complet *" required value={form.nom} onChange={(e) => setForm({ ...form, nom: e.target.value })} />
                  <input type="email" className={inputCls} placeholder="Adresse e-mail *" required value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
                </div>
                <textarea className={inputCls} rows={6} placeholder="Votre message *" required value={form.message} onChange={(e) => setForm({ ...form, message: e.target.value })} />
                <button type="submit" disabled={sending}
                  className="self-start inline-flex items-center gap-2 rounded-sm bg-primary px-8 py-3 font-dm-sans text-xs font-semibold uppercase tracking-widest text-white transition-colors hover:bg-primary/85 disabled:opacity-50">
                  {sending && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                  Envoyer le message
                </button>
              </form>
            )}
          </div>
        </div>

        {/* Recrutement section */}
        {postes.length > 0 && (
          <div className="mt-20 border-t border-foreground/10 pt-12">
            <div className="flex items-center justify-between mb-8">
              <div>
                <span className="font-dm-sans text-xs uppercase tracking-[0.2em] text-primary">Recrutement</span>
                <h2 className="mt-1 font-bebas text-3xl uppercase tracking-wider text-foreground">Rejoindre l'équipe</h2>
              </div>
              <Link to="/recrutement" className="font-dm-sans text-xs text-primary hover:text-primary/70 uppercase tracking-widest transition-colors">Voir toutes →</Link>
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
                  <button onClick={() => { setSujet("Recrutement"); setForm((f) => ({ ...f, message: `Candidature pour le poste : ${p.titre}` })); window.scrollTo({ top: 0, behavior: "smooth" }); }}
                    className="rounded-sm bg-primary px-4 py-2 font-dm-sans text-xs font-semibold uppercase tracking-widest text-white transition-colors hover:bg-primary/85">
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
