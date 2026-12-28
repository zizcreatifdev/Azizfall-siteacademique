import { createFileRoute } from "@tanstack/react-router";
import { useState, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Skeleton } from "@/components/ui/skeleton";
import { ExternalLink, ChevronLeft, ChevronRight } from "lucide-react";

export const Route = createFileRoute("/a-propos")({
  head: () => ({
    meta: [
      { title: "À propos - AAF" },
      { name: "description", content: "Abdoul Aziz Fall - Design graphique, enseignement et communication stratégique." },
    ],
  }),
  component: APropos,
});

type Profil = {
  nom: string | null;
  titre: string | null;
  institution: string | null;
  bio: string | null;
  photo_url: string | null;
  cv_url: string | null;
};
type AboutPhoto = { id: string; url: string; caption: string | null; ordre: number };
type MerciConfig = { remerciements: string | null; image1_url: string | null; image1_label: string | null; image2_url: string | null; image2_label: string | null };
type Collab = { id: string; nom: string; role: string | null; institution: string | null; photo: string | null; lien: string | null };

const STATS = [
  { n: "+125", l: "Logos créés" },
  { n: "3",    l: "Universités" },
  { n: "72",   l: "Signatures ONU" },
  { n: "8+",   l: "Ans de pratique" },
];

const FORMATIONS = [
  {
    flag: "🇸🇳", annee: "2018",
    titre: "Licence en Infographie",
    etab: "Université Gaston Berger - Saint-Louis",
    note: "Là où la passion devient compétence. Et où naît celle pour la photographie.",
    badge: null, full: false,
  },
  {
    flag: "🇫🇷", annee: "2020",
    titre: "Master 1 - Humanités Numériques",
    etab: "Université Polytechnique Haut de France",
    note: "Découvert par accident pendant le Covid. Une ouverture sur la recherche en design.",
    badge: null, full: false,
  },
  {
    flag: "🇨🇦", annee: "2024",
    titre: "AEC - Photographie Commerciale",
    etab: "Collège Marsan - Montréal",
    note: "Interrompue en 2e session - débauché pour diriger la communication de la présidentielle sénégalaise 2024.",
    badge: "Interrompue", full: false,
  },
  {
    flag: "🇸🇳", annee: "2025",
    titre: "Maîtrise en Art graphique et Numérique",
    etab: "Sup'imax - Dakar",
    note: "Mémoire sur le minimalisme et maximalisme dans le branding africain.",
    badge: null, full: false,
  },
  {
    flag: "🇨🇦", annee: "2026",
    titre: "DESS - Édition Numérique",
    etab: "Université de Montréal",
    note: "Design d'interaction et édition numérique. Le prochain chapitre.",
    badge: "En cours", full: true,
  },
];

const ENSEIGNEMENTS = [
  {
    num: "01",
    etab: "Université Gaston Berger - Saint-Louis",
    periode: "2021 – 2023 · UFR CRAC, 4 départements",
    cours: "DAO · Webdesign · Conception de logo · Analyse & conception de supports · Montage vidéo · Logiciels multimédia",
  },
  {
    num: "02",
    etab: "Institut UPTECH",
    periode: "2018 – 2019 · 2021 – 2022",
    cours: "Animation Adobe Flash · Adobe After Effect · Communication visuelle",
  },
  {
    num: "03",
    etab: "Université Cheikh Anta Diop - ISFAD",
    periode: "Depuis octobre 2024",
    cours: "DAO · Conception de logo",
  },
];

const HYPOTHESES = [
  "Le design maximaliste de Casamançaise fonctionne comme un système sémiotique - il encode identité culturelle et stratégie de différenciation en même temps.",
  "L'hybridation minimalisme/maximalisme renforce la reconnaissance et la mémorisation de marque auprès des consommateurs sénégalais.",
  "L'identité visuelle influence la perception d'origine géographique, d'authenticité et de naturalité - avant même la lecture du produit.",
];

const MISSIONS = [
  {
    year: "2017 – 2024",
    title: "Campagnes électorales",
    desc: "Législatives, présidentielle, locale - direction artistique, photo, stratégie digitale. Jusqu'à diriger la communication d'un candidat à la présidentielle 2024.",
    bg: "24",
  },
  {
    year: "2026",
    title: "Délégation du Sénégal - ONU Eau, Abu Dhabi",
    desc: "Panel international, 18 intervenants (IFC, AMCOW, AquaFed, Commission européenne). Conception, rédaction et coordination du 2 au 9 décembre.",
    bg: "ONU",
  },
  {
    year: "2026",
    title: "Plateforme de signature numérique",
    desc: "Produit conçu et développé en 10 jours. 72 dirigeants ont signé la Déclaration d'Abu Dhabi, remise à la Conférence des Nations Unies sur l'eau.",
    bg: "72",
  },
];

const ROLE_COLORS: Record<string, string> = {
  "Co-chercheur":    "text-blue-400",
  "Doctorant":       "text-green-400",
  "Post-doctorant":  "text-teal-400",
  "Partenaire labo": "text-purple-400",
  "Professeur invité": "text-orange-400",
};

function SectionLabel({ tag, title }: { tag: string; title: string }) {
  return (
    <>
      <p className="font-dm-sans text-[0.6rem] uppercase tracking-[0.4em] text-primary mb-1">{tag}</p>
      <h2 className="font-bebas text-[clamp(2rem,4vw,3rem)] uppercase tracking-wide text-foreground mb-10">{title}</h2>
    </>
  );
}

function MerciCarousel({ merci }: { merci: MerciConfig }) {
  const slides = [
    merci.image1_url ? { url: merci.image1_url, label: merci.image1_label } : null,
    merci.image2_url ? { url: merci.image2_url, label: merci.image2_label } : null,
  ].filter(Boolean) as { url: string; label: string | null }[];

  const [idx, setIdx] = useState(0);
  const prev = () => setIdx((i) => (i - 1 + slides.length) % slides.length);
  const next = () => setIdx((i) => (i + 1) % slides.length);

  return (
    <section className="border-b border-foreground/10 py-24 px-6">
      <div className="max-w-5xl mx-auto">

        {/* En-tete editorial */}
        <div className="mb-16 flex items-end gap-8">
          <span className="font-bebas text-[5rem] md:text-[8rem] leading-none text-foreground/[0.06] select-none tracking-wider">
            MERCI
          </span>
          <div className="pb-3 flex flex-col gap-1">
            <span className="font-dm-sans text-[0.6rem] uppercase tracking-[0.25em] text-primary">
              Remerciements & Soutenance
            </span>
            <div className="w-12 h-px bg-primary/40" />
          </div>
        </div>

        {/* Carousel */}
        {slides.length > 0 && (
          <div className="relative">
            {/* Images en fondu */}
            <div className="relative overflow-hidden">
              {slides.map((s, i) => (
                <div
                  key={i}
                  style={{ opacity: i === idx ? 1 : 0, position: i === idx ? "relative" : "absolute", inset: 0, transition: "opacity 0.6s ease" }}
                >
                  <img
                    src={s.url}
                    alt={s.label ?? ""}
                    className="w-full object-contain max-h-[62vh]"
                    style={{ display: "block" }}
                  />
                </div>
              ))}
            </div>

            {/* Barre de navigation */}
            <div className="mt-6 flex items-center gap-6">
              {slides.length > 1 && (
                <>
                  <button
                    onClick={prev}
                    className="group flex items-center gap-2 font-dm-sans text-[0.6rem] uppercase tracking-widest text-foreground/30 hover:text-primary transition-colors"
                  >
                    <ChevronLeft className="h-3.5 w-3.5 transition-transform group-hover:-translate-x-0.5" />
                    Prev
                  </button>

                  <div className="flex-1 flex gap-1">
                    {slides.map((_, i) => (
                      <button
                        key={i}
                        onClick={() => setIdx(i)}
                        className={`h-px flex-1 transition-colors duration-300 ${i === idx ? "bg-primary" : "bg-foreground/15 hover:bg-foreground/30"}`}
                      />
                    ))}
                  </div>

                  <span className="font-dm-sans text-[0.6rem] tabular-nums text-foreground/25 tracking-widest">
                    0{idx + 1} / 0{slides.length}
                  </span>

                  <button
                    onClick={next}
                    className="group flex items-center gap-2 font-dm-sans text-[0.6rem] uppercase tracking-widest text-foreground/30 hover:text-primary transition-colors"
                  >
                    Next
                    <ChevronRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" />
                  </button>
                </>
              )}

              {slides[idx]?.label && (
                <p className="ml-auto font-dm-sans text-[0.6rem] uppercase tracking-widest text-foreground/25">
                  {slides[idx].label}
                </p>
              )}
            </div>
          </div>
        )}

        {/* Remerciements */}
        {merci.remerciements && (
          <div className="mt-16 grid md:grid-cols-[1fr_2fr] gap-10 items-start border-t border-foreground/5 pt-14">
            <div>
              <span className="font-dm-sans text-[0.6rem] uppercase tracking-[0.25em] text-foreground/25">
                Note de l'auteur
              </span>
            </div>
            <div
              className="font-dm-serif italic text-foreground/55 text-base leading-relaxed [&_p]:mb-3 [&_p:last-child]:mb-0 [&_strong]:text-foreground/80 [&_strong]:not-italic [&_strong]:font-semibold"
              dangerouslySetInnerHTML={{ __html: merci.remerciements }}
            />
          </div>
        )}

      </div>
    </section>
  );
}

function APropos() {
  const [profil, setProfil]   = useState<Profil | null>(null);
  const [photos, setPhotos]   = useState<AboutPhoto[]>([]);
  const [collabs, setCollabs] = useState<Collab[]>([]);
  const [merci, setMerci]     = useState<MerciConfig | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([
      supabase.from("profil").select("nom,titre,bio,photo_url,cv_url").single(),
      supabase.from("about_photos").select("id,url,caption,ordre").order("ordre", { ascending: true }),
      supabase.from("collaborateurs").select("id,nom,role,institution,photo,lien").eq("is_public", true).order("ordre", { ascending: true }),
      supabase.from("merci_config").select("remerciements,image1_url,image1_label,image2_url,image2_label").single(),
    ]).then(([profilRes, photosRes, collabsRes, merciRes]) => {
      if (profilRes.data)                                   setProfil(profilRes.data as Profil);
      if (!photosRes.error && photosRes.data)              setPhotos(photosRes.data as AboutPhoto[]);
      if (!collabsRes.error && collabsRes.data)            setCollabs(collabsRes.data as Collab[]);
      if (!merciRes.error && merciRes.data)                setMerci(merciRes.data as MerciConfig);
      setLoading(false);
    });
  }, []);

  return (
    <div className="min-h-screen bg-background">

      {/* ── HERO ── */}
      <section className="grid grid-cols-1 lg:grid-cols-2" style={{ minHeight: "100svh" }}>
        {/* Photo */}
        <div className="relative overflow-hidden bg-foreground/[0.03] min-h-[55vw] lg:min-h-0">
          {loading ? (
            <div className="w-full h-full flex items-center justify-center min-h-[55vw] lg:min-h-screen">
              <span className="font-bebas text-[10rem] text-foreground/[0.03] leading-none select-none">AAF</span>
            </div>
          ) : profil?.photo_url ? (
            <img
              src={profil.photo_url}
              alt={profil.nom ?? "Abdoul Aziz Fall"}
              className="w-full h-full min-h-[55vw] lg:min-h-screen object-cover object-center"
            />
          ) : (
            <div className="w-full h-full flex items-center justify-center min-h-[55vw] lg:min-h-screen">
              <span className="font-bebas text-[10rem] text-foreground/[0.03] leading-none select-none">AAF</span>
            </div>
          )}
        </div>

        {/* Text */}
        <div className="flex flex-col justify-end px-8 lg:px-16 pb-16 pt-24 lg:pt-24 min-h-[60vh] lg:min-h-screen">
          <p className="font-dm-sans text-[0.6rem] uppercase tracking-[0.4em] text-primary mb-4">Dakar · Montréal</p>
          <h1 className="font-bebas text-[clamp(3.5rem,7vw,5.5rem)] uppercase leading-[0.92] tracking-wide text-foreground mb-3">
            Abdoul<br />Aziz<br />Fall
          </h1>
          {!loading && profil?.titre && (
            <p className="font-dm-sans text-[0.68rem] uppercase tracking-[0.2em] text-foreground/35 mb-5">{profil.titre}</p>
          )}
          {loading ? (
            <div className="space-y-2 mb-8 max-w-md">
              <Skeleton className="h-4 w-full" />
              <Skeleton className="h-4 w-4/5" />
              <Skeleton className="h-4 w-3/5" />
            </div>
          ) : profil?.bio ? (
            <div
              className="font-dm-serif italic text-foreground/55 text-[clamp(0.9rem,1.2vw,1.05rem)] leading-relaxed mb-8 max-w-md [&_p]:mb-2 [&_p:last-child]:mb-0 [&_strong]:text-foreground/80 [&_em]:not-italic"
              dangerouslySetInnerHTML={{ __html: profil.bio }}
            />
          ) : (
            <p className="font-dm-serif italic text-foreground/55 text-[clamp(0.9rem,1.2vw,1.05rem)] leading-relaxed mb-8 max-w-md">
              Je travaille à l'intersection du design, de la recherche et de la communication stratégique. Pas l'un après l'autre - les trois en même temps.
            </p>
          )}
          <div className="flex flex-col gap-2.5">
            {["Design graphique & identité visuelle", "Enseignement universitaire", "Communication stratégique institutionnelle"].map((axe) => (
              <div key={axe} className="flex items-center gap-3">
                <div className="w-[0.35rem] h-[0.35rem] rounded-full bg-primary shrink-0" />
                <span className="font-dm-sans text-[0.68rem] uppercase tracking-[0.2em] text-foreground/40">{axe}</span>
              </div>
            ))}
          </div>
          {!loading && profil?.cv_url && (
            <a
              href={profil.cv_url}
              target="_blank"
              rel="noopener noreferrer"
              className="mt-8 inline-block w-fit border border-foreground/15 px-5 py-2.5 font-dm-sans text-[0.6rem] uppercase tracking-widest text-foreground/40 hover:border-primary hover:text-primary transition-colors"
            >
              Télécharger le CV →
            </a>
          )}
        </div>
      </section>

      {/* ── STATS BAND ── */}
      <div className="border-t border-b border-foreground/10 grid grid-cols-2 md:grid-cols-4 bg-foreground/[0.015] gap-px">
        {STATS.map((s) => (
          <div key={s.l} className="bg-background py-8 px-6 text-center">
            <div className="font-bebas text-[2.5rem] text-primary leading-none">{s.n}</div>
            <div className="font-dm-sans text-[0.6rem] uppercase tracking-[0.2em] text-foreground/40 mt-1">{s.l}</div>
          </div>
        ))}
      </div>

      {/* ── RÉCIT ── */}
      <section className="border-b border-foreground/10 py-20 px-6">
        <div className="max-w-5xl mx-auto grid grid-cols-1 md:grid-cols-2 gap-12 items-start">
          <p className="font-dm-serif italic text-[clamp(1.2rem,2vw,1.6rem)] leading-relaxed text-foreground">
            « Je ne suis pas passé par les cases dans l'ordre. Je les ai traversées à ma façon. »
          </p>
          <div className="space-y-4">
            <p className="font-dm-sans text-sm text-foreground/45 leading-relaxed">
              Formé à <strong className="text-foreground/70">Saint-Louis du Sénégal</strong>, passé par <strong className="text-foreground/70">la France</strong> pendant le Covid, puis installé à <strong className="text-foreground/70">Montréal</strong> pour une formation en photographie commerciale - interrompue quand on est venu me chercher pour diriger la communication d'une <strong className="text-foreground/70">campagne présidentielle</strong>.
            </p>
            <p className="font-dm-sans text-sm text-foreground/45 leading-relaxed">
              Depuis 2018, j'enseigne dans trois universités. Pas pour transmettre des recettes - pour ouvrir des façons de voir. En parallèle, je construis des systèmes de communication pour des institutions, des candidats, des ministères, des conférences onusiennes.
            </p>
            <p className="font-dm-sans text-sm text-foreground/70 leading-relaxed font-medium">
              Le fil conducteur : faire que les choses aient l'air de ce qu'elles sont vraiment.
            </p>
          </div>
        </div>
      </section>

      {/* ── FORMATION ── */}
      <section className="border-b border-foreground/10 py-20 px-6">
        <div className="max-w-5xl mx-auto">
          <SectionLabel tag="Parcours" title="Formation" />
          <div className="grid grid-cols-1 md:grid-cols-2 gap-px bg-foreground/10 border border-foreground/10">
            {FORMATIONS.map((f) => (
              <div
                key={f.annee + f.etab}
                className={`bg-background p-7 relative overflow-hidden hover:bg-foreground/[0.025] transition-colors ${f.full ? "md:col-span-2" : ""}`}
              >
                <div className="text-xl mb-3">{f.flag}</div>
                <h3 className="font-dm-sans text-sm font-semibold text-foreground leading-snug">{f.titre}</h3>
                <p className="font-dm-sans text-[0.68rem] text-primary mt-0.5">{f.etab}</p>
                <p className="font-dm-sans text-[0.72rem] text-foreground/40 mt-2 leading-relaxed">{f.note}</p>
                {f.badge && (
                  <span className={`inline-block mt-2.5 font-dm-sans text-[0.55rem] uppercase tracking-[0.15em] px-2 py-0.5 border ${f.badge === "En cours" ? "border-primary text-primary" : "border-foreground/20 text-foreground/40"}`}>
                    {f.badge}
                  </span>
                )}
                <span className="absolute bottom-2 right-3 font-bebas text-[3.5rem] text-foreground/[0.03] leading-none select-none pointer-events-none">
                  {f.annee}
                </span>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── ENSEIGNEMENT ── */}
      <section className="border-b border-foreground/10 py-20 px-6">
        <div className="max-w-5xl mx-auto">
          <SectionLabel tag="Pédagogie" title="J'enseigne depuis 2018" />
          <p className="font-dm-serif italic text-foreground/40 text-base leading-relaxed mb-10 max-w-xl -mt-6">
            Dans des salles où les étudiants ne savent pas encore ce qu'ils veulent faire. C'est là que c'est intéressant.
          </p>
          <div className="divide-y divide-foreground/10 border-t border-foreground/10">
            {ENSEIGNEMENTS.map((e) => (
              <div key={e.num} className="grid grid-cols-[2.5rem_1fr] gap-6 py-6 items-start">
                <span className="font-bebas text-[1.4rem] text-foreground/10 leading-none mt-0.5">{e.num}</span>
                <div>
                  <h3 className="font-dm-sans text-sm font-semibold text-foreground">{e.etab}</h3>
                  <p className="font-dm-sans text-[0.65rem] text-primary uppercase tracking-[0.15em] mt-0.5">{e.periode}</p>
                  <p className="font-dm-sans text-[0.72rem] text-foreground/40 mt-1.5 leading-relaxed">{e.cours}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── RECHERCHE ── */}
      <section className="border-b border-foreground/10 py-20 px-6">
        <div className="max-w-5xl mx-auto">
          <SectionLabel tag="Mémoire de Master · 2025" title="Ce que je cherche" />
          <div className="grid grid-cols-1 md:grid-cols-2 gap-12 items-start">
            <div>
              <h3 className="font-bebas text-[1.6rem] uppercase tracking-wide leading-tight text-foreground">
                Less is More,<br />More is More
              </h3>
              <p className="font-dm-sans text-[0.68rem] text-foreground/35 uppercase tracking-[0.1em] mt-1">
                Minimalisme & Maximalisme - Casamançaise Le Jus
              </p>
              <p className="font-dm-serif italic text-foreground/55 text-sm leading-relaxed mt-5">
                « Comment le choix esthétique d'une marque sénégalaise construit-il son identité, sa crédibilité et l'ancrage territorial qu'elle revendique ? »
              </p>
            </div>
            <div className="divide-y divide-foreground/10 border-t border-foreground/10">
              {HYPOTHESES.map((h, i) => (
                <div key={i} className="py-4">
                  <p className="font-dm-sans text-[0.6rem] uppercase tracking-[0.2em] text-primary mb-1">Hypothèse {i + 1}</p>
                  <p className="font-dm-sans text-[0.78rem] text-foreground/40 leading-relaxed">{h}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* ── MERCI & PAGE DE GARDE ── */}
      {!loading && (merci?.image1_url || merci?.image2_url || merci?.remerciements) && (
        <MerciCarousel merci={merci!} />
      )}

      {/* ── GALERIE (si photos ajoutées depuis le dashboard) ── */}
      {photos.length > 0 && (
        <section className="border-b border-foreground/10 py-20 px-6">
          <div className="max-w-5xl mx-auto">
            <SectionLabel tag="En images" title="Instants" />
            <div className="columns-2 md:columns-3 gap-3">
              {photos.map((p) => (
                <div key={p.id} className="break-inside-avoid mb-3">
                  <img src={p.url} alt={p.caption ?? ""} className="w-full object-cover" loading="lazy" />
                  {p.caption && (
                    <p className="font-dm-sans text-[0.65rem] text-foreground/35 mt-1">{p.caption}</p>
                  )}
                </div>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* ── MISSIONS MARQUANTES ── */}
      <section className="border-b border-foreground/10 py-20 px-6">
        <div className="max-w-5xl mx-auto">
          <SectionLabel tag="Au-delà du studio" title="Missions marquantes" />
          <div className="grid grid-cols-1 md:grid-cols-3 gap-px bg-foreground/10 border border-foreground/10">
            {MISSIONS.map((m, i) => (
              <div key={i} className="bg-background p-6 relative overflow-hidden hover:bg-foreground/[0.025] transition-colors">
                <p className="font-bebas text-sm text-primary tracking-[0.1em]">{m.year}</p>
                <h3 className="font-dm-sans text-sm font-semibold text-foreground mt-1 leading-snug">{m.title}</h3>
                <p className="font-dm-sans text-[0.72rem] text-foreground/40 mt-2 leading-relaxed">{m.desc}</p>
                <span className="absolute bottom-1 right-2 font-bebas text-[4rem] text-foreground/[0.025] leading-none select-none pointer-events-none whitespace-nowrap">
                  {m.bg}
                </span>
              </div>
            ))}
          </div>
          <div className="mt-8 text-center">
            <a
              href="/consultance"
              className="inline-flex items-center gap-2 bg-primary px-8 py-3 font-dm-sans text-[0.65rem] uppercase tracking-[0.25em] text-white hover:opacity-90 transition-opacity"
            >
              Voir toutes les missions →
            </a>
          </div>
        </div>
      </section>

      {/* ── COLLABORATEURS ── */}
      {collabs.length > 0 && (
        <section className="py-20 px-6 border-t border-foreground/10">
          <div className="max-w-5xl mx-auto">
            <SectionLabel tag="Réseau" title="Collaborateurs" />
            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-6">
              {collabs.map((c) => (
                <div key={c.id} className="group flex flex-col items-center text-center gap-3">
                  {c.photo ? (
                    <img src={c.photo} alt={c.nom} className="h-20 w-20 rounded-full object-cover border border-foreground/10 group-hover:border-primary/40 transition-colors" />
                  ) : (
                    <div className="h-20 w-20 rounded-full bg-foreground/5 border border-foreground/10 flex items-center justify-center group-hover:border-primary/40 transition-colors">
                      <span className="font-bebas text-2xl text-foreground/25 leading-none">{c.nom[0]}</span>
                    </div>
                  )}
                  <div>
                    <p className="font-dm-sans text-sm font-semibold text-foreground leading-tight">{c.nom}</p>
                    {c.role && <p className={`font-dm-sans text-[11px] mt-0.5 ${ROLE_COLORS[c.role] ?? "text-foreground/40"}`}>{c.role}</p>}
                    {c.institution && <p className="font-dm-sans text-[10px] text-foreground/35 mt-0.5">{c.institution}</p>}
                    {c.lien && (
                      <a href={c.lien} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 mt-1.5 font-dm-sans text-[10px] text-primary/60 hover:text-primary transition-colors">
                        <ExternalLink className="h-2.5 w-2.5" /> Profil
                      </a>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>
      )}
    </div>
  );
}
