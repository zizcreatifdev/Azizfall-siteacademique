import { createFileRoute } from "@tanstack/react-router";
import { useState, useEffect, useMemo } from "react";
import { supabase } from "@/integrations/supabase/client";
import { MapPin, Clock, ExternalLink, Calendar } from "lucide-react";

export const Route = createFileRoute("/agenda")({
  head: () => ({
    meta: [
      { title: "Agenda - AAF" },
      { name: "description", content: "Conférences, ateliers, expositions et événements d'Abdoul Aziz Fall." },
    ],
  }),
  component: Agenda,
});

type Event = {
  id: string;
  titre: string;
  description: string | null;
  date: string;
  heure_debut: string | null;
  heure_fin: string | null;
  type: string | null;
  lieu: string | null;
  lien: string | null;
};

const TYPE_LABELS: Record<string, string> = {
  conference: "Conférence",
  atelier: "Atelier",
  exposition: "Exposition",
  cours: "Cours ouvert",
  soutenance: "Soutenance",
  autre: "Événement",
};

const TYPE_COLORS: Record<string, string> = {
  conference: "bg-blue-500/15 text-blue-400 border-blue-500/20",
  atelier: "bg-yellow-500/15 text-yellow-400 border-yellow-500/20",
  exposition: "bg-purple-500/15 text-purple-400 border-purple-500/20",
  cours: "bg-green-500/15 text-green-400 border-green-500/20",
  soutenance: "bg-orange-500/15 text-orange-400 border-orange-500/20",
  autre: "bg-foreground/10 text-foreground/50 border-foreground/10",
};

function isPast(date: string | null | undefined) {
  if (!date) return false;
  return new Date(date) < new Date(new Date().toDateString());
}

function fmtMonth(date: string) {
  return new Date(date).toLocaleDateString("fr-FR", { month: "short" }).toUpperCase();
}

function fmtDay(date: string) {
  return new Date(date).getDate().toString().padStart(2, "0");
}

function EventCard({ event }: { event: Event }) {
  const typeColor = TYPE_COLORS[event.type ?? "autre"] ?? TYPE_COLORS.autre;
  const typeLabel = TYPE_LABELS[event.type ?? "autre"] ?? "Événement";
  const past = isPast(event.date);

  return (
    <article className={`flex gap-5 rounded-sm border p-5 transition-colors ${past ? "border-foreground/8 opacity-60" : "border-foreground/12 hover:border-primary/30"}`}>
      {/* Date block */}
      <div className="flex flex-col items-center justify-center w-14 shrink-0 text-center">
        <span className="font-dm-sans text-xs uppercase tracking-widest text-primary">{fmtMonth(event.date)}</span>
        <span className="font-bebas text-4xl leading-none text-foreground">{fmtDay(event.date)}</span>
        <span className="font-dm-sans text-xs text-foreground/30">{new Date(event.date).getFullYear()}</span>
      </div>

      <div className="w-px bg-foreground/10 self-stretch shrink-0" />

      {/* Content */}
      <div className="flex-1 min-w-0">
        <div className="flex items-start justify-between gap-3 flex-wrap">
          <div>
            <span className={`inline-block rounded-sm border px-2 py-0.5 font-dm-sans text-[10px] uppercase tracking-widest font-semibold mb-2 ${typeColor}`}>
              {typeLabel}
            </span>
            <h3 className="font-dm-serif text-lg text-foreground leading-snug">{event.titre}</h3>
          </div>
          {event.lien && (
            <a href={event.lien} target="_blank" rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 rounded-sm border border-foreground/15 px-3 py-1.5 font-dm-sans text-xs text-foreground/50 hover:border-primary/40 hover:text-primary transition-colors shrink-0">
              <ExternalLink className="h-3 w-3" /> Détails
            </a>
          )}
        </div>

        <div className="flex flex-wrap gap-4 mt-2">
          {(event.heure_debut || event.heure_fin) && (
            <span className="inline-flex items-center gap-1.5 font-dm-sans text-xs text-foreground/50">
              <Clock className="h-3 w-3 text-primary/60" />
              {event.heure_debut}{event.heure_fin ? ` – ${event.heure_fin}` : ""}
            </span>
          )}
          {event.lieu && (
            <span className="inline-flex items-center gap-1.5 font-dm-sans text-xs text-foreground/50">
              <MapPin className="h-3 w-3 text-primary/60" />
              {event.lieu}
            </span>
          )}
        </div>

        {event.description && (
          <p className="mt-2 font-dm-sans text-sm text-foreground/50 leading-relaxed">{event.description}</p>
        )}
      </div>
    </article>
  );
}

function Agenda() {
  const [events, setEvents] = useState<Event[]>([]);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState<"upcoming" | "past">("upcoming");
  const [filterType, setFilterType] = useState<string>("all");

  useEffect(() => {
    supabase
      .from("evenements")
      .select("*")
      .eq("is_public", true)
      .order("created_at", { ascending: false })
      .then(({ data }) => {
        if (data) setEvents(data as Event[]);
        setLoading(false);
      });
  }, []);

  const upcoming = useMemo(() => events.filter((e) => !isPast(e.date)).reverse(), [events]);
  const past = useMemo(() => events.filter((e) => isPast(e.date)), [events]);
  const displayed = tab === "upcoming" ? upcoming : past;

  const types = useMemo(() => {
    const s = new Set(events.map((e) => e.type ?? "autre").filter(Boolean));
    return Array.from(s);
  }, [events]);

  const filtered = filterType === "all" ? displayed : displayed.filter((e) => (e.type ?? "autre") === filterType);

  return (
    <div className="min-h-screen bg-background pt-16">
      {/* Header */}
      <section className="border-b border-foreground/10 py-16 px-4">
        <div className="mx-auto max-w-3xl">
          <span className="font-dm-sans text-xs uppercase tracking-[0.3em] text-primary">Agenda</span>
          <h1 className="mt-3 font-bebas text-[clamp(2.5rem,6vw,4rem)] uppercase tracking-wider text-foreground leading-none">
            Conférences & Événements
          </h1>
          <p className="mt-4 font-dm-serif text-lg italic text-foreground/50">
            Rencontres académiques, ateliers, expositions et interventions.
          </p>
        </div>
      </section>

      {/* Tabs + Filter */}
      <section className="border-b border-foreground/10 px-4 py-4 sticky top-16 bg-background/90 backdrop-blur-md z-10">
        <div className="mx-auto max-w-3xl flex items-center justify-between gap-4 flex-wrap">
          <div className="flex gap-1">
            {(["upcoming", "past"] as const).map((t) => (
              <button key={t} onClick={() => setTab(t)}
                className={`font-dm-sans text-xs px-4 py-1.5 rounded-sm uppercase tracking-widest transition-colors ${tab === t ? "bg-primary text-primary-foreground" : "text-foreground/40 hover:text-foreground"}`}>
                {t === "upcoming" ? `À venir (${upcoming.length})` : `Passés (${past.length})`}
              </button>
            ))}
          </div>
          {types.length > 1 && (
            <div className="flex gap-1 flex-wrap">
              <button onClick={() => setFilterType("all")}
                className={`font-dm-sans text-[10px] px-3 py-1 rounded-sm uppercase tracking-widest transition-colors ${filterType === "all" ? "text-foreground" : "text-foreground/30 hover:text-foreground/60"}`}>
                Tous
              </button>
              {types.map((t) => (
                <button key={t} onClick={() => setFilterType(t)}
                  className={`font-dm-sans text-[10px] px-3 py-1 rounded-sm uppercase tracking-widest transition-colors ${filterType === t ? "text-primary" : "text-foreground/30 hover:text-foreground/60"}`}>
                  {TYPE_LABELS[t] ?? t}
                </button>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* Events */}
      <section className="px-4 py-10">
        <div className="mx-auto max-w-3xl flex flex-col gap-4">
          {loading ? (
            Array.from({ length: 3 }).map((_, i) => (
              <div key={i} className="h-28 rounded-sm border border-foreground/10 animate-pulse bg-foreground/5" />
            ))
          ) : filtered.length === 0 ? (
            <div className="rounded-sm border border-dashed border-foreground/15 py-16 text-center">
              <Calendar className="h-8 w-8 text-foreground/20 mx-auto mb-3" />
              <p className="font-dm-sans text-sm text-foreground/35">Aucun événement {tab === "upcoming" ? "à venir" : "passé"}.</p>
            </div>
          ) : (
            filtered.map((e) => <EventCard key={e.id} event={e} />)
          )}
        </div>
      </section>
    </div>
  );
}
