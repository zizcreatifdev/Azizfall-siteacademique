import { createFileRoute, Link } from "@tanstack/react-router";
import { useState, useEffect, useCallback } from "react";
import { supabase } from "@/integrations/supabase/client";
import { ArrowRight, X, ChevronLeft, ChevronRight } from "lucide-react";

export const Route = createFileRoute("/consultance")({
  head: () => ({
    meta: [
      { title: "Consultance - Abdoul Aziz Fall" },
      { name: "description", content: "Missions de communication stratégique, conseil et événements institutionnels." },
    ],
  }),
  component: ConsultancePage,
});

type Consultance = {
  id: string;
  titre: string;
  description: string | null;
  photo_url: string | null;
  video_url: string | null;
};

function youtubeEmbedUrl(url: string): string | null {
  try {
    const u = new URL(url);
    let id: string | null = null;
    if (u.hostname.includes("youtu.be")) id = u.pathname.slice(1);
    else if (u.hostname.includes("youtube.com")) id = u.searchParams.get("v");
    return id ? `https://www.youtube.com/embed/${id}?rel=0&modestbranding=1` : null;
  } catch {
    return null;
  }
}

function isDirectVideo(url: string): boolean {
  return !url.includes("youtube") && !url.includes("youtu.be");
}

function Modal({ items, index, onClose, onPrev, onNext }: {
  items: Consultance[];
  index: number;
  onClose: () => void;
  onPrev: () => void;
  onNext: () => void;
}) {
  const c = items[index];

  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
      if (e.key === "ArrowLeft") onPrev();
      if (e.key === "ArrowRight") onNext();
    };
    window.addEventListener("keydown", handler);
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", handler);
      document.body.style.overflow = "";
    };
  }, [onClose, onPrev, onNext]);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
      onClick={onClose}
    >
      {/* Backdrop */}
      <div className="absolute inset-0 bg-black/85 backdrop-blur-sm" />

      {/* Panel */}
      <div
        className="relative z-10 w-full max-w-2xl max-h-[90vh] overflow-y-auto rounded-sm bg-background border border-foreground/10 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Video directe (teaser autoplay) ou image */}
        {c.video_url && isDirectVideo(c.video_url) ? (
          <div className="relative overflow-hidden bg-black">
            <video
              src={c.video_url}
              autoPlay
              loop
              muted
              playsInline
              className="w-full max-h-80 object-cover"
            />
            {c.photo_url && (
              <div className="absolute inset-0 bg-gradient-to-t from-black/50 to-transparent" />
            )}
          </div>
        ) : c.photo_url ? (
          <div className="relative h-72 sm:h-80 overflow-hidden bg-black">
            <img src={c.photo_url} alt={c.titre} className="h-full w-full object-cover" />
            <div className="absolute inset-0 bg-gradient-to-t from-black/60 to-transparent" />
          </div>
        ) : (
          <div className="h-32 bg-foreground/[0.03] flex items-center justify-center border-b border-foreground/10">
            <span className="font-bebas text-5xl tracking-widest text-foreground/10">AAF</span>
          </div>
        )}

        {/* Close */}
        <button
          onClick={onClose}
          className="absolute top-4 right-4 rounded-full bg-black/50 p-2 text-white hover:bg-black/70 transition-colors"
        >
          <X className="h-4 w-4" />
        </button>

        {/* YouTube embed */}
        {c.video_url && !isDirectVideo(c.video_url) && youtubeEmbedUrl(c.video_url) && (
          <div className="relative w-full" style={{ paddingBottom: "56.25%" }}>
            <iframe
              src={youtubeEmbedUrl(c.video_url)!}
              className="absolute inset-0 h-full w-full"
              allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
              allowFullScreen
              title={c.titre}
            />
          </div>
        )}

        {/* Content */}
        <div className="p-7">
          <span className="font-dm-sans text-[10px] uppercase tracking-[0.3em] text-primary">
            Mission {index + 1} / {items.length}
          </span>
          <h2 className="mt-2 font-dm-serif text-2xl text-foreground leading-snug">{c.titre}</h2>
          {c.description && (
            <p className="mt-4 font-dm-sans text-sm text-foreground/60 leading-relaxed whitespace-pre-line">
              {c.description}
            </p>
          )}
        </div>

        {/* Navigation */}
        {items.length > 1 && (
          <div className="flex border-t border-foreground/10">
            <button
              onClick={onPrev}
              disabled={index === 0}
              className="flex-1 flex items-center justify-center gap-2 py-4 font-dm-sans text-xs font-semibold uppercase tracking-widest text-foreground/40 hover:text-foreground hover:bg-foreground/[0.03] disabled:opacity-20 disabled:cursor-not-allowed transition-colors"
            >
              <ChevronLeft className="h-4 w-4" /> Précédent
            </button>
            <div className="w-px bg-foreground/10" />
            <button
              onClick={onNext}
              disabled={index === items.length - 1}
              className="flex-1 flex items-center justify-center gap-2 py-4 font-dm-sans text-xs font-semibold uppercase tracking-widest text-foreground/40 hover:text-foreground hover:bg-foreground/[0.03] disabled:opacity-20 disabled:cursor-not-allowed transition-colors"
            >
              Suivant <ChevronRight className="h-4 w-4" />
            </button>
          </div>
        )}
      </div>
    </div>
  );
}

function ConsultancePage() {
  const [items, setItems] = useState<Consultance[]>([]);
  const [loading, setLoading] = useState(true);
  const [modalIndex, setModalIndex] = useState<number | null>(null);

  useEffect(() => {
    supabase
      .from("consultances")
      .select("id,titre,description,photo_url,video_url")
      .eq("visible", true)
      .order("ordre", { ascending: true })
      .then(({ data }) => {
        if (data) setItems(data as Consultance[]);
        setLoading(false);
      });
  }, []);

  const closeModal = useCallback(() => setModalIndex(null), []);
  const prevModal = useCallback(() => setModalIndex((i) => (i !== null && i > 0 ? i - 1 : i)), []);
  const nextModal = useCallback(() => setModalIndex((i) => (i !== null && i < items.length - 1 ? i + 1 : i)), [items.length]);

  return (
    <div className="min-h-screen bg-background pt-16">

      {/* Header */}
      <section className="border-b border-foreground/10 py-20 px-4">
        <div className="mx-auto max-w-4xl">
          <span className="font-dm-sans text-xs uppercase tracking-[0.2em] text-primary">
            Conseil
          </span>
          <h1
            className="mt-1 font-bebas uppercase tracking-wider text-foreground leading-tight"
            style={{ fontSize: "clamp(3rem,8vw,5.5rem)" }}
          >
            Communication stratégique
          </h1>
          <p className="mt-4 font-dm-serif text-base italic text-foreground/45 max-w-xl leading-relaxed">
            Conseil, coordination et organisation d'événements à l'échelle internationale.
            Accompagnement des institutions dans leurs stratégies de communication.
          </p>
        </div>
      </section>

      {/* Missions */}
      <section className="py-20 px-4">
        <div className="mx-auto max-w-4xl">
          {loading ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
              {[1, 2, 3, 4].map((i) => (
                <div key={i} className="rounded-sm border border-foreground/10 overflow-hidden">
                  <div className="h-52 bg-foreground/5 animate-pulse" />
                  <div className="p-5 flex flex-col gap-2">
                    <div className="h-4 bg-foreground/10 rounded animate-pulse w-3/4" />
                    <div className="h-3 bg-foreground/5 rounded animate-pulse w-full" />
                  </div>
                </div>
              ))}
            </div>
          ) : items.length === 0 ? (
            <div className="rounded-sm border border-dashed border-foreground/15 p-16 text-center">
              <p className="font-dm-serif text-2xl text-foreground/40">Missions à venir</p>
              <p className="font-dm-sans text-sm text-foreground/25 mt-3">
                Les missions de consultance seront ajoutées prochainement.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
              {items.map((c, i) => (
                <button
                  key={c.id}
                  onClick={() => setModalIndex(i)}
                  className="group text-left rounded-sm border border-foreground/10 overflow-hidden hover:border-primary/40 transition-colors cursor-pointer"
                >
                  {c.photo_url ? (
                    <div className="relative h-52 overflow-hidden bg-black">
                      <img
                        src={c.photo_url}
                        alt={c.titre}
                        className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                      />
                      <div className="absolute inset-0 bg-gradient-to-t from-black/60 to-transparent" />
                      <span className="absolute bottom-3 right-3 font-dm-sans text-[10px] uppercase tracking-widest text-white/60 bg-black/40 px-2 py-1 rounded-sm">
                        Voir la mission
                      </span>
                    </div>
                  ) : (
                    <div className="h-52 bg-foreground/[0.03] flex items-center justify-center border-b border-foreground/10">
                      <span className="font-bebas text-5xl tracking-widest text-foreground/10">AAF</span>
                    </div>
                  )}
                  <div className="p-5">
                    <h2 className="font-dm-serif text-lg text-foreground leading-snug group-hover:text-primary transition-colors">{c.titre}</h2>
                    {c.description && (
                      <p className="mt-2 font-dm-sans text-sm text-foreground/50 leading-relaxed line-clamp-2">
                        {c.description}
                      </p>
                    )}
                  </div>
                </button>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* CTA */}
      <section className="border-t border-foreground/10 py-16 px-4 bg-foreground/[0.015]">
        <div className="mx-auto max-w-4xl flex flex-col sm:flex-row items-center justify-between gap-6">
          <div>
            <p className="font-bebas text-3xl uppercase tracking-wider text-foreground">
              Un projet de communication ?
            </p>
            <p className="font-dm-serif text-base italic text-foreground/45 mt-1">
              Disponible pour des missions d'envergure nationale ou internationale.
            </p>
          </div>
          <Link
            to="/contact"
            className="inline-flex items-center gap-2 rounded-sm bg-primary px-7 py-3 font-dm-sans text-xs font-semibold uppercase tracking-widest text-white hover:bg-primary/85 transition-colors shrink-0"
          >
            Discuter d'une mission <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>
      </section>

      {/* Modal */}
      {modalIndex !== null && (
        <Modal
          items={items}
          index={modalIndex}
          onClose={closeModal}
          onPrev={prevModal}
          onNext={nextModal}
        />
      )}

    </div>
  );
}
