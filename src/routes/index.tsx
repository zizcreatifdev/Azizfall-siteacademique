import { createFileRoute, Link } from "@tanstack/react-router";
import { useState, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Clock, Banknote, ArrowRight, MapPin, Calendar, Layers, Microscope, Presentation, Wrench, Globe } from "lucide-react";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Abdoul Aziz Fall — Design graphique & Recherche" },
      { name: "description", content: "Portfolio académique, recherche en design graphique et conseil." },
    ],
  }),
  component: Home,
});

type Poste = { id: string; titre: string; duree: string | null; remuneration: number | null; devise: string | null };
type HeroImage = { id: string; url: string; alt: string | null; focal_point: string | null };
type HeroSlide = { id: string; url: string; alt: string | null; focal_point: string | null; label?: string };
type Event = { id: string; titre: string; date: string; heure_debut: string | null; type: string | null; lieu: string | null };
type Consultance = { id: string; titre: string; description: string | null; photo_url: string | null };

const TYPE_LABELS: Record<string, string> = {
  conference: "Conférence", atelier: "Atelier", exposition: "Exposition",
  cours: "Cours ouvert", soutenance: "Soutenance", autre: "Événement",
};

const SERVICES = [
  {
    icon: Layers,
    titre: "Direction artistique",
    desc: "Conseil en design graphique, identité visuelle et systèmes de communication pour institutions, entreprises et projets culturels.",
  },
  {
    icon: Microscope,
    titre: "Recherche appliquée",
    desc: "Accompagnement de projets de recherche en design, sémiologie et culture visuelle. Collaboration pour publications et études.",
  },
  {
    icon: Presentation,
    titre: "Formation & ateliers",
    desc: "Interventions pédagogiques sur mesure, ateliers de pratique et conférences pour universités, écoles et organisations.",
  },
  {
    icon: Wrench,
    titre: "Projets sur mesure",
    desc: "Conception et réalisation de projets graphiques complexes, édition, signalétique et communication institutionnelle.",
  },
];

function Home() {
  const [postes, setPostes] = useState<Poste[]>([]);
  const [heroSlides, setHeroSlides] = useState<HeroSlide[]>([]);
  const [events, setEvents] = useState<Event[]>([]);
  const [consultances, setConsultances] = useState<Consultance[]>([]);
  const [currentHero, setCurrentHero] = useState(0);

  useEffect(() => {
    supabase.from("postes").select("id,titre,duree,remuneration,devise").eq("statut", "ouvert").order("created_at", { ascending: false }).then(({ data }) => {
      if (data) setPostes(data as Poste[]);
    });
    supabase.from("evenements").select("*").eq("is_public", true).order("date", { ascending: true }).limit(3).then(({ data }) => {
      if (data) setEvents(data as Event[]);
    });

    Promise.all([
      supabase.from("hero_images").select("id,url,alt,focal_point").order("ordre", { ascending: true }),
      supabase.from("consultances").select("id,titre,description,photo_url").eq("visible", true).order("ordre", { ascending: true }),
    ]).then(([hi, co]) => {
      const slides: HeroSlide[] = [
        ...((hi.data ?? []) as HeroImage[]).map((img) => ({ ...img, url: img.url })),
        ...((co.data ?? []) as Consultance[])
          .filter((c) => c.photo_url)
          .map((c) => ({ id: c.id, url: c.photo_url!, alt: c.titre, focal_point: "center center", label: "Communication stratégique" })),
      ];
      setHeroSlides(slides);
      if (co.data) setConsultances(co.data as Consultance[]);
    });
  }, []);

  useEffect(() => {
    if (heroSlides.length <= 1) return;
    const t = setInterval(() => setCurrentHero((i) => (i + 1) % heroSlides.length), 4000);
    return () => clearInterval(t);
  }, [heroSlides.length]);

  return (
    <div className="min-h-screen bg-background pt-16">

      {/* ── Hero ─────────────────────────────────────────────────────────── */}
      <section className="relative h-[calc(100vh-4rem)] overflow-hidden bg-black">
        {heroSlides.map((img, i) => (
          <img key={img.id} src={img.url} alt={img.alt ?? ""}
            className="absolute inset-0 h-full w-full object-cover transition-opacity duration-1000"
            style={{ opacity: i === currentHero ? 1 : 0, objectPosition: img.focal_point ?? "center center" }}
            loading={i === 0 ? "eager" : "lazy"} />
        ))}
        <div className="absolute inset-0" style={{ background: "linear-gradient(to top, rgba(0,0,0,0.92) 0%, rgba(0,0,0,0.45) 40%, rgba(0,0,0,0.08) 70%)" }} />
        <div className="absolute inset-0" style={{ background: "linear-gradient(to right, rgba(0,0,0,0.55) 0%, transparent 55%)" }} />

        <div className="absolute bottom-12 left-0 right-0 px-8 md:px-14">
          <span className="font-dm-sans text-[10px] uppercase tracking-[0.4em] text-white/40 block mb-3">
            {heroSlides[currentHero]?.label ?? "Design · Recherche · Communication stratégique"}
          </span>
          <h1 className="font-bebas uppercase leading-[0.9] tracking-wide text-white"
            style={{ fontSize: "clamp(4rem, 11vw, 7.5rem)" }}>
            Abdoul Aziz Fall
          </h1>
          <p className="font-dm-serif italic text-white/55 mt-4 leading-relaxed"
            style={{ fontSize: "clamp(1rem, 1.4vw, 1.15rem)", maxWidth: "32rem" }}>
            Le design comme langage.<br />La recherche comme territoire.<br />La communication comme levier d'action.
          </p>
          <div className="flex flex-wrap gap-3 mt-7">
            <Link to="/recherche"
              className="inline-flex items-center gap-2 rounded-sm bg-primary px-6 py-2.5 font-dm-sans text-xs font-semibold uppercase tracking-widest text-white transition-colors hover:bg-primary/85">
              Mes recherches <ArrowRight className="h-3.5 w-3.5" />
            </Link>
            <Link to="/contact"
              className="inline-flex items-center gap-2 rounded-sm border border-white/20 px-6 py-2.5 font-dm-sans text-xs font-semibold uppercase tracking-widest text-white/60 transition-colors hover:border-white/40 hover:text-white">
              Me contacter
            </Link>
          </div>
        </div>

        {heroSlides.length > 1 && (
          <div className="absolute bottom-12 right-10 flex flex-col gap-2">
            {heroSlides.map((_, i) => (
              <button key={i} onClick={() => setCurrentHero(i)}
                className={`rounded-full transition-all duration-300 ${i === currentHero ? "h-5 w-1.5 bg-primary" : "h-1.5 w-1.5 bg-white/25 hover:bg-white/50"}`} />
            ))}
          </div>
        )}
      </section>

      {/* ── Strip chiffres ───────────────────────────────────────────────── */}
      <section className="border-t border-foreground/10 bg-foreground/[0.02]">
        <div className="mx-auto max-w-4xl px-4 py-8 grid grid-cols-2 sm:grid-cols-4 divide-x divide-foreground/8">
          {[
            { n: "10+", label: "ans d'expérience" },
            { n: "2", label: "universités" },
            { n: "L1 → M2", label: "niveaux enseignés" },
            { n: "Design", label: "graphique & recherche" },
          ].map((s) => (
            <div key={s.label} className="px-6 py-2 text-center first:pl-0 last:pr-0">
              <p className="font-bebas text-3xl tracking-wider text-primary">{s.n}</p>
              <p className="font-dm-sans text-[10px] uppercase tracking-wider text-foreground/35 mt-0.5">{s.label}</p>
            </div>
          ))}
        </div>
      </section>

      {/* ── Conseil & Expertise ──────────────────────────────────────────── */}
      <section className="border-t border-foreground/10 py-20 px-4">
        <div className="mx-auto max-w-4xl">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-6 mb-12">
            <div>
              <span className="font-dm-sans text-xs uppercase tracking-[0.2em] text-primary">Conseil</span>
              <h2 className="mt-1 font-bebas text-[clamp(2rem,5vw,3.5rem)] uppercase tracking-wider text-foreground leading-tight">
                Expertise & Services
              </h2>
              <p className="mt-3 font-dm-serif text-base italic text-foreground/45 max-w-sm">
                Chercheur et enseignant, j'accompagne également institutions et entreprises dans leurs projets de design.
              </p>
            </div>
            <Link to="/contact"
              className="inline-flex items-center gap-2 rounded-sm border border-primary/30 px-5 py-2.5 font-dm-sans text-xs font-semibold uppercase tracking-widest text-primary hover:bg-primary hover:text-white transition-colors shrink-0">
              Discuter d'un projet <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-px bg-foreground/8 rounded-sm overflow-hidden border border-foreground/8">
            {SERVICES.map((s) => {
              const Icon = s.icon;
              return (
                <div key={s.titre} className="bg-background p-7 group hover:bg-primary/[0.03] transition-colors">
                  <div className="flex items-center gap-3 mb-3">
                    <div className="rounded-sm bg-primary/10 p-2 group-hover:bg-primary/15 transition-colors">
                      <Icon className="h-4 w-4 text-primary" />
                    </div>
                    <h3 className="font-dm-sans text-sm font-semibold text-foreground">{s.titre}</h3>
                  </div>
                  <p className="font-dm-sans text-sm text-foreground/50 leading-relaxed">{s.desc}</p>
                </div>
              );
            })}
          </div>

          <div className="mt-6 flex items-center gap-4 rounded-sm border border-foreground/8 bg-foreground/[0.02] px-6 py-4">
            <div className="h-1.5 w-1.5 rounded-full bg-primary shrink-0" />
            <p className="font-dm-sans text-sm text-foreground/50">
              Disponible pour des missions ponctuelles, des collaborations continues ou des interventions académiques.
            </p>
            <Link to="/contact" className="font-dm-sans text-xs font-semibold text-primary hover:underline shrink-0 ml-auto">
              Prendre contact →
            </Link>
          </div>
        </div>
      </section>

      {/* ── Consultance ──────────────────────────────────────────────────── */}
      {consultances.length > 0 && (
        <section className="border-t border-foreground/10 py-20 px-4">
          <div className="mx-auto max-w-4xl">
            <div className="flex items-end justify-between gap-6 mb-10">
              <div>
                <span className="font-dm-sans text-xs uppercase tracking-[0.2em] text-primary">Conseil</span>
                <h2 className="mt-1 font-bebas text-[clamp(2rem,5vw,3.5rem)] uppercase tracking-wider text-foreground leading-tight">
                  Communication stratégique
                </h2>
                <p className="mt-2 font-dm-serif text-base italic text-foreground/45 max-w-sm">
                  Missions institutionnelles et événements d'envergure internationale.
                </p>
              </div>
              <Link to="/consultance"
                className="inline-flex items-center gap-2 rounded-sm border border-primary/30 px-5 py-2.5 font-dm-sans text-xs font-semibold uppercase tracking-widest text-primary hover:bg-primary hover:text-white transition-colors shrink-0">
                Toutes les missions <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-5">
              {consultances.map((c) => (
                <Link key={c.id} to="/consultance"
                  className="group rounded-sm border border-foreground/10 overflow-hidden hover:border-foreground/25 transition-colors">
                  {c.photo_url ? (
                    <div className="relative h-44 overflow-hidden bg-black">
                      <img src={c.photo_url} alt={c.titre}
                        className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105" />
                      <div className="absolute inset-0 bg-gradient-to-t from-black/50 to-transparent" />
                    </div>
                  ) : (
                    <div className="h-44 bg-foreground/[0.03] flex items-center justify-center border-b border-foreground/10">
                      <Globe className="h-8 w-8 text-foreground/10" />
                    </div>
                  )}
                  <div className="p-4">
                    <p className="font-dm-serif text-base text-foreground leading-snug line-clamp-2">{c.titre}</p>
                    {c.description && (
                      <p className="mt-1.5 font-dm-sans text-xs text-foreground/45 line-clamp-2 leading-relaxed">{c.description}</p>
                    )}
                  </div>
                </Link>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* ── Événements ───────────────────────────────────────────────────── */}
      {events.length > 0 && (
        <section className="border-t border-foreground/10 py-20 px-4">
          <div className="mx-auto max-w-4xl">
            <div className="flex items-center justify-between mb-8">
              <div>
                <span className="font-dm-sans text-xs uppercase tracking-[0.2em] text-primary">Agenda</span>
                <h2 className="mt-1 font-bebas text-3xl uppercase tracking-wider text-foreground">Prochains événements</h2>
              </div>
              <Link to="/agenda" className="font-dm-sans text-xs text-primary uppercase tracking-widest hover:underline transition-colors">
                Voir tout →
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
                  <div className="flex-1 min-w-0">
                    <p className="font-dm-serif text-base text-foreground truncate">{e.titre}</p>
                    <div className="flex gap-4 mt-0.5 flex-wrap">
                      {e.type && <span className="font-dm-sans text-xs text-foreground/40">{TYPE_LABELS[e.type] ?? e.type}</span>}
                      {e.lieu && <span className="inline-flex items-center gap-1 font-dm-sans text-xs text-foreground/40"><MapPin className="h-3 w-3" />{e.lieu}</span>}
                      {e.heure_debut && <span className="inline-flex items-center gap-1 font-dm-sans text-xs text-foreground/40"><Clock className="h-3 w-3" />{e.heure_debut}</span>}
                    </div>
                  </div>
                  <Calendar className="h-4 w-4 text-foreground/20 shrink-0" />
                </div>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* ── Quick links ──────────────────────────────────────────────────── */}
      <section className="border-t border-foreground/10 py-20 px-4">
        <div className="mx-auto max-w-4xl">
          <span className="font-dm-sans text-xs uppercase tracking-[0.2em] text-primary">Explorer</span>
          <div className="mt-6 grid grid-cols-1 sm:grid-cols-3 gap-4">
            {[
              { to: "/cours", label: "Cours", tag: "Enseignement", desc: "Supports, exercices et ressources pédagogiques pour mes étudiants.", accent: false },
              { to: "/recherche", label: "Recherche", tag: "Publications", desc: "Articles, projets de recherche et travaux en design graphique.", accent: true },
              { to: "/consultance", label: "Consultance", tag: "Communication", desc: "Missions de communication stratégique et conseil institutionnel.", accent: false },
            ].map((item) => (
              <Link key={item.to} to={item.to}
                className={`group relative rounded-sm border p-7 overflow-hidden transition-all hover:-translate-y-0.5 hover:shadow-lg ${item.accent ? "border-primary/20 bg-primary/[0.03] hover:bg-primary/[0.06]" : "border-foreground/10 hover:border-foreground/20"}`}>
                <span className={`font-dm-sans text-[10px] uppercase tracking-widest ${item.accent ? "text-primary" : "text-foreground/35"}`}>{item.tag}</span>
                <h3 className={`mt-1 font-bebas text-3xl uppercase tracking-wider transition-colors ${item.accent ? "text-primary group-hover:text-primary" : "text-foreground group-hover:text-primary"}`}>{item.label}</h3>
                <p className="mt-2 font-dm-sans text-sm text-foreground/45 leading-relaxed">{item.desc}</p>
                <ArrowRight className={`absolute bottom-6 right-6 h-4 w-4 opacity-0 group-hover:opacity-100 transition-all translate-x-2 group-hover:translate-x-0 ${item.accent ? "text-primary" : "text-foreground/40"}`} />
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* ── Recrutement ──────────────────────────────────────────────────── */}
      {postes.length > 0 && (
        <section className="border-t border-foreground/10 py-20 px-4">
          <div className="mx-auto max-w-4xl">
            <div className="flex items-center justify-between mb-8">
              <div>
                <span className="font-dm-sans text-xs uppercase tracking-[0.2em] text-primary">Recrutement</span>
                <h2 className="mt-1 font-bebas text-3xl uppercase tracking-wider text-foreground">Postes ouverts</h2>
              </div>
              <Link to="/recrutement" className="font-dm-sans text-xs text-primary uppercase tracking-widest hover:underline transition-colors">
                Voir toutes les offres →
              </Link>
            </div>
            <div className="flex flex-col gap-3">
              {postes.slice(0, 3).map((p) => (
                <div key={p.id} className="flex items-center justify-between rounded-sm border border-foreground/10 px-6 py-4 hover:border-foreground/20 transition-colors">
                  <div>
                    <p className="font-dm-serif text-lg text-foreground">{p.titre}</p>
                    <div className="flex gap-4 mt-1">
                      {p.duree && <span className="inline-flex items-center gap-1.5 font-dm-sans text-xs text-foreground/50"><Clock className="h-3 w-3 text-primary" />{p.duree}</span>}
                      {p.remuneration && <span className="inline-flex items-center gap-1.5 font-dm-sans text-xs text-foreground/50"><Banknote className="h-3 w-3 text-primary" />{p.remuneration.toLocaleString("fr-FR")} {p.devise ?? "FCFA"}/mois</span>}
                    </div>
                  </div>
                  <Link to="/recrutement" className="rounded-sm bg-primary px-4 py-2 font-dm-sans text-xs font-semibold uppercase tracking-widest text-white transition-colors hover:bg-primary/85">
                    Postuler →
                  </Link>
                </div>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* ── Footer CTA ───────────────────────────────────────────────────── */}
      <section className="border-t border-foreground/10 py-20 px-4 bg-foreground/[0.015]">
        <div className="mx-auto max-w-4xl text-center flex flex-col items-center gap-6">
          <h2 className="font-bebas text-[clamp(2rem,5vw,3.5rem)] uppercase tracking-wider text-foreground">
            Un projet en tête ?
          </h2>
          <p className="font-dm-serif text-base italic text-foreground/45 max-w-md">
            Que ce soit pour une collaboration, une intervention ou un simple échange, je suis disponible.
          </p>
          <div className="flex flex-wrap gap-3 justify-center">
            <Link to="/contact"
              className="inline-flex items-center gap-2 rounded-sm bg-primary px-8 py-3 font-dm-sans text-xs font-semibold uppercase tracking-widest text-white hover:bg-primary/85 transition-colors">
              Me contacter <ArrowRight className="h-3.5 w-3.5" />
            </Link>
            <Link to="/contact"
              className="inline-flex items-center gap-2 rounded-sm border border-foreground/15 px-8 py-3 font-dm-sans text-xs font-semibold uppercase tracking-widest text-foreground/50 hover:border-foreground/30 hover:text-foreground transition-colors">
              Prendre un rendez-vous
            </Link>
          </div>
        </div>
      </section>

    </div>
  );
}
