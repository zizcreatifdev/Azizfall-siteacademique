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
    supabase.from("evenements").select("*").eq("is_public", true).order("created_at", { ascending: false }).limit(3).then(({ data }) => {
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
      {/* Hero — plein écran photographique */}
      <section className="relative h-[calc(100vh-4rem)] overflow-hidden bg-black">

        {/* Images avec crossfade */}
        {heroImages.map((img, i) => (
          <img key={img.id} src={img.url} alt={img.alt ?? ""}
            className="absolute inset-0 h-full w-full object-cover transition-opacity duration-1000"
            style={{ opacity: i === currentHero ? 1 : 0 }}
            loading={i === 0 ? "eager" : "lazy"}
          />
        ))}

        {/* Gradient : image visible au centre/haut, sombre en bas */}
        <div className="absolute inset-0" style={{background: 'linear-gradient(to top, rgba(0,0,0,0.95) 0%, rgba(0,0,0,0.5) 35%, rgba(0,0,0,0.05) 65%, rgba(0,0,0,0.3) 100%)'}} />
        <div className="absolute inset-0" style={{background: 'linear-gradient(to right, rgba(0,0,0,0.6) 0%, transparent 50%)'}} />

        {/* Coin supérieur droit — métadonnées */}
        <div className="absolute top-6 right-8 text-right hidden md:block">
          <p className="font-dm-sans text-[9px] uppercase tracking-[0.35em] text-white/35">Dakar, Sénégal</p>
          <p className="font-dm-sans text-[9px] uppercase tracking-[0.35em] text-white/20 mt-0.5">Enseignant · Chercheur · Designer</p>
        </div>

        {/* Numéro de slide — top left */}
        {heroImages.length > 1 && (
          <div className="absolute top-6 left-8 md:left-14">
            <span className="font-bebas text-5xl text-white/10 leading-none select-none">{String(currentHero + 1).padStart(2, "0")}</span>
          </div>
        )}

        {/* Contenu principal */}
        <div className="absolute bottom-14 left-0 right-0 px-8 md:px-14"
          style={{animation: 'hero-fade-in 0.8s ease both'}}>
          <div className="flex items-end gap-5">
            {/* Barre accent rouge */}
            <div className="w-0.5 h-24 shrink-0 self-end mb-1" style={{background: 'var(--aaf-red)'}} />
            <div>
              <span className="font-dm-sans text-[10px] uppercase tracking-[0.4em] text-white/40 block mb-2">
                Design graphique · Recherche
              </span>
              <h1 className="font-bebas uppercase leading-[0.9] tracking-wide text-white"
                style={{fontSize: 'clamp(3.8rem, 10.5vw, 7.5rem)'}}>
                Abdoul<br />Aziz Fall
              </h1>
              <p className="font-dm-serif italic text-white/50 mt-4 leading-relaxed"
                style={{fontSize: 'clamp(1rem, 1.5vw, 1.2rem)', maxWidth: '28rem'}}>
                Le design comme langage.<br />La recherche comme territoire.
              </p>
              <div className="flex flex-wrap gap-3 mt-7">
                <Link to="/recherche"
                  className="inline-flex items-center gap-2 rounded-sm px-6 py-2.5 font-dm-sans text-xs font-semibold uppercase tracking-widest text-white transition-colors"
                  style={{background: 'var(--aaf-red)'}}>
                  Mes recherches <ArrowRight className="h-3.5 w-3.5" />
                </Link>
                <Link to="/contact"
                  className="inline-flex items-center gap-2 rounded-sm border border-white/20 px-6 py-2.5 font-dm-sans text-xs font-semibold uppercase tracking-widest text-white/60 transition-colors hover:border-white/40 hover:text-white">
                  Me contacter
                </Link>
              </div>
            </div>
          </div>
        </div>

        {/* Dots navigation */}
        {heroImages.length > 1 && (
          <div className="absolute bottom-14 right-10 flex flex-col gap-2">
            {heroImages.map((_, i) => (
              <button key={i} onClick={() => setCurrentHero(i)}
                className={`rounded-full transition-all duration-300 ${i === currentHero ? "h-5 w-1.5 bg-primary" : "h-1.5 w-1.5 bg-white/25 hover:bg-white/50"}`} />
            ))}
          </div>
        )}

        {/* Ticker défilement disciplines */}
        <div className="absolute bottom-0 left-0 right-0 overflow-hidden border-t border-white/8 py-2.5"
          style={{background: 'rgba(0,0,0,0.65)', backdropFilter: 'blur(8px)'}}>
          <div className="flex whitespace-nowrap" style={{animation: 'ticker 25s linear infinite'}}>
            {[...Array(2)].flatMap(() =>
              ["DESIGN GRAPHIQUE", "RECHERCHE", "CULTURES AFRICAINES", "SYSTÈMES VISUELS", "TYPOGRAPHIE", "IDENTITÉ VISUELLE", "PÉDAGOGIE"].map((item, i) => (
                <span key={`${item}-${i}`} className="font-dm-sans text-[9px] uppercase tracking-[0.3em] text-white/25 px-8 shrink-0">
                  {item} <span style={{color: 'var(--aaf-red)'}}>·</span>
                </span>
              ))
            )}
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
