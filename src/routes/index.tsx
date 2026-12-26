import { createFileRoute, Link } from "@tanstack/react-router";
import { useState, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Clock, Banknote, ArrowRight, MapPin, Calendar } from "lucide-react";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Abdoul Aziz Fall — Design graphique & Recherche" },
      { name: "description", content: "Portfolio académique et espace de recherche en design graphique." },
    ],
  }),
  component: Home,
});

type Poste = { id: string; titre: string; duree: string | null; remuneration: number | null; devise: string | null };
type HeroImage = { id: string; url: string; alt: string | null };
type Event = { id: string; titre: string; date: string; heure_debut: string | null; type: string | null; lieu: string | null };

const TYPE_LABELS: Record<string, string> = {
  conference: "Conférence", atelier: "Atelier", exposition: "Exposition",
  cours: "Cours ouvert", soutenance: "Soutenance", autre: "Événement",
};

function Home() {
  const [postes, setPostes] = useState<Poste[]>([]);
  const [heroImages, setHeroImages] = useState<HeroImage[]>([]);
  const [events, setEvents] = useState<Event[]>([]);
  const [currentHero, setCurrentHero] = useState(0);

  useEffect(() => {
    supabase.from("postes").select("id,titre,duree,remuneration,devise").eq("statut", "ouvert").order("created_at", { ascending: false }).then(({ data }) => {
      if (data) setPostes(data as Poste[]);
    });
    supabase.from("hero_images").select("id,url,alt").order("ordre", { ascending: true }).then(({ data }) => {
      if (data) setHeroImages(data as HeroImage[]);
    });
    const today = new Date().toISOString().split("T")[0];
    supabase.from("evenements").select("id,titre,date,heure_debut,type,lieu").gte("date", today).order("date", { ascending: true }).limit(3).then(({ data }) => {
      if (data) setEvents(data as Event[]);
    });
  }, []);

  useEffect(() => {
    if (heroImages.length <= 1) return;
    const t = setInterval(() => setCurrentHero((i) => (i + 1) % heroImages.length), 4000);
    return () => clearInterval(t);
  }, [heroImages.length]);

  return (
    <div className="min-h-screen bg-background pt-16">
      {/* Hero */}
      <section className="relative flex min-h-[90vh] flex-col items-center justify-center overflow-hidden px-4 text-center">
        {heroImages.length > 0 && (
          <img
            src={heroImages[currentHero].url}
            alt={heroImages[currentHero].alt ?? ""}
            className="absolute inset-0 h-full w-full object-cover opacity-10"
            loading="eager"
          />
        )}
        <div className="relative z-10 max-w-3xl">
          <span className="font-dm-sans text-xs uppercase tracking-[0.3em] text-primary">Design graphique · Recherche</span>
          <h1 className="mt-4 font-bebas text-[clamp(3rem,10vw,7rem)] uppercase leading-none tracking-wider text-foreground">
            Abdoul Aziz Fall
          </h1>
          <p className="mt-6 font-dm-serif text-xl italic text-foreground/50 max-w-xl mx-auto">
            Enseignant-chercheur en design graphique. Exploration des formes, des systèmes visuels et des cultures africaines contemporaines.
          </p>
          <div className="mt-10 flex flex-wrap justify-center gap-4">
            <Link to="/recherche" className="inline-flex items-center gap-2 rounded-sm bg-primary px-6 py-3 font-dm-sans text-xs font-semibold uppercase tracking-widest text-primary-foreground transition-colors hover:bg-accent hover:text-accent-foreground">
              Mes recherches <ArrowRight className="h-3.5 w-3.5" />
            </Link>
            <Link to="/contact" className="inline-flex items-center gap-2 rounded-sm border border-foreground/20 px-6 py-3 font-dm-sans text-xs font-semibold uppercase tracking-widest text-foreground/60 transition-colors hover:border-foreground/40 hover:text-foreground">
              Me contacter
            </Link>
          </div>
        </div>
      </section>

      {/* Événements à venir */}
      {events.length > 0 && (
        <section className="border-t border-foreground/10 py-20 px-4">
          <div className="mx-auto max-w-4xl">
            <div className="flex items-center justify-between mb-8">
              <div>
                <span className="font-dm-sans text-xs uppercase tracking-[0.2em] text-primary">Agenda</span>
                <h2 className="mt-1 font-bebas text-3xl uppercase tracking-wider text-foreground">Prochains événements</h2>
              </div>
              <Link to="/agenda" className="font-dm-sans text-xs text-primary hover:text-accent uppercase tracking-widest transition-colors">
                Voir tout l'agenda →
              </Link>
            </div>
            <div className="flex flex-col gap-3">
              {events.map((e) => (
                <div key={e.id} className="flex items-center gap-6 rounded-sm border border-foreground/10 px-6 py-4 hover:border-foreground/20 transition-colors">
                  <div className="flex flex-col items-center w-10 shrink-0 text-center">
                    <span className="font-dm-sans text-[10px] uppercase tracking-widest text-primary">
                      {new Date(e.date).toLocaleDateString("fr-FR", { month: "short" })}
                    </span>
                    <span className="font-bebas text-3xl leading-none text-foreground">{new Date(e.date).getDate()}</span>
                  </div>
                  <div className="w-px h-10 bg-foreground/10 shrink-0" />
                  <div className="flex-1">
                    <p className="font-dm-serif text-base text-foreground">{e.titre}</p>
                    <div className="flex gap-4 mt-0.5">
                      {e.type && <span className="font-dm-sans text-xs text-foreground/40">{TYPE_LABELS[e.type] ?? e.type}</span>}
                      {e.lieu && (
                        <span className="inline-flex items-center gap-1 font-dm-sans text-xs text-foreground/40">
                          <MapPin className="h-3 w-3" />{e.lieu}
                        </span>
                      )}
                      {e.heure_debut && (
                        <span className="inline-flex items-center gap-1 font-dm-sans text-xs text-foreground/40">
                          <Clock className="h-3 w-3" />{e.heure_debut}
                        </span>
                      )}
                    </div>
                  </div>
                  <Calendar className="h-4 w-4 text-foreground/20 shrink-0" />
                </div>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* Recrutement section */}
      {postes.length > 0 && (
        <section className="border-t border-foreground/10 py-20 px-4">
          <div className="mx-auto max-w-4xl">
            <div className="flex items-center justify-between mb-8">
              <div>
                <span className="font-dm-sans text-xs uppercase tracking-[0.2em] text-primary">Recrutement</span>
                <h2 className="mt-1 font-bebas text-3xl uppercase tracking-wider text-foreground">Postes ouverts</h2>
              </div>
              <Link to="/recrutement" className="font-dm-sans text-xs text-primary hover:text-accent uppercase tracking-widest transition-colors">
                Voir toutes les offres →
              </Link>
            </div>
            <div className="flex flex-col gap-3">
              {postes.slice(0, 3).map((p) => (
                <div key={p.id} className="flex items-center justify-between rounded-sm border border-foreground/10 px-6 py-4 hover:border-foreground/20 transition-colors">
                  <div>
                    <p className="font-dm-serif text-lg text-foreground">{p.titre}</p>
                    <div className="flex gap-4 mt-1">
                      {p.duree && (
                        <span className="inline-flex items-center gap-1.5 font-dm-sans text-xs text-foreground/50">
                          <Clock className="h-3 w-3 text-primary" /> {p.duree}
                        </span>
                      )}
                      {p.remuneration && (
                        <span className="inline-flex items-center gap-1.5 font-dm-sans text-xs text-foreground/50">
                          <Banknote className="h-3 w-3 text-primary" /> {p.remuneration.toLocaleString("fr-FR")} {p.devise ?? "FCFA"}/mois
                        </span>
                      )}
                    </div>
                  </div>
                  <Link to="/recrutement" className="rounded-sm bg-primary px-4 py-2 font-dm-sans text-xs font-semibold uppercase tracking-widest text-primary-foreground transition-colors hover:bg-accent hover:text-accent-foreground">
                    Postuler →
                  </Link>
                </div>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* Quick links */}
      <section className="border-t border-foreground/10 py-20 px-4">
        <div className="mx-auto max-w-4xl grid grid-cols-1 sm:grid-cols-3 gap-6">
          {[
            { to: "/cours", label: "Cours", desc: "Ressources pédagogiques et supports de cours." },
            { to: "/recherche", label: "Recherche", desc: "Publications, articles et projets en cours." },
            { to: "/portfolio", label: "Portfolio", desc: "Travaux de design graphique et créations." },
          ].map((item) => (
            <Link key={item.to} to={item.to} className="group rounded-sm border border-foreground/10 p-6 hover:border-primary/40 transition-colors">
              <h3 className="font-bebas text-2xl uppercase tracking-wider text-foreground group-hover:text-primary transition-colors">{item.label}</h3>
              <p className="mt-2 font-dm-sans text-sm text-foreground/50">{item.desc}</p>
            </Link>
          ))}
        </div>
      </section>
    </div>
  );
}
