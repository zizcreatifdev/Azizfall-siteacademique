import { useState, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { Plus, Pencil, Trash2, X, MapPin, ExternalLink, Clock } from "lucide-react";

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

const TYPES = [
  { value: "conference", label: "Conférence" },
  { value: "atelier", label: "Atelier / Workshop" },
  { value: "exposition", label: "Exposition" },
  { value: "cours", label: "Cours ouvert" },
  { value: "soutenance", label: "Soutenance" },
  { value: "autre", label: "Autre" },
];

const TYPE_COLORS: Record<string, string> = {
  conference: "bg-blue-500/15 text-blue-400",
  atelier: "bg-yellow-500/15 text-yellow-400",
  exposition: "bg-purple-500/15 text-purple-400",
  cours: "bg-green-500/15 text-green-400",
  soutenance: "bg-orange-500/15 text-orange-400",
  autre: "bg-foreground/10 text-foreground/50",
};

const EMPTY: Omit<Event, "id"> = {
  titre: "", description: null, date: "", heure_debut: null, heure_fin: null,
  type: "conference", lieu: null, lien: null,
};

function fmt(date: string) {
  return new Date(date).toLocaleDateString("fr-FR", { weekday: "long", day: "numeric", month: "long", year: "numeric" });
}

function isPast(date: string) {
  return new Date(date) < new Date(new Date().toDateString());
}

export function AgendaSection() {
  const [events, setEvents] = useState<Event[]>([]);
  const [loading, setLoading] = useState(true);
  const [editing, setEditing] = useState<Event | null>(null);
  const [creating, setCreating] = useState(false);
  const [form, setForm] = useState<Omit<Event, "id">>(EMPTY);
  const [saving, setSaving] = useState(false);
  const [tab, setTab] = useState<"upcoming" | "past">("upcoming");

  async function load() {
    setLoading(true);
    const { data, error } = await supabase
      .from("evenements")
      .select("id,titre,description,date,heure_debut,heure_fin,type,lieu,lien")
      .order("date", { ascending: false });
    if (error) toast.error("Erreur chargement");
    else setEvents((data ?? []) as Event[]);
    setLoading(false);
  }

  useEffect(() => { load(); }, []);

  function openCreate() { setForm(EMPTY); setCreating(true); setEditing(null); }
  function openEdit(e: Event) { setForm({ titre: e.titre, description: e.description, date: e.date, heure_debut: e.heure_debut, heure_fin: e.heure_fin, type: e.type, lieu: e.lieu, lien: e.lien }); setEditing(e); setCreating(false); }
  function closeForm() { setEditing(null); setCreating(false); }

  async function save() {
    if (!form.titre.trim() || !form.date) { toast.error("Titre et date requis"); return; }
    setSaving(true);
    const payload = {
      titre: form.titre.trim(),
      description: form.description || null,
      date: form.date,
      heure_debut: form.heure_debut || null,
      heure_fin: form.heure_fin || null,
      type: form.type || "autre",
      lieu: form.lieu || null,
      lien: form.lien || null,
    };
    if (editing) {
      const { error } = await supabase.from("evenements").update(payload).eq("id", editing.id);
      if (error) toast.error("Erreur mise à jour");
      else { toast.success("Événement mis à jour"); closeForm(); load(); }
    } else {
      const { error } = await supabase.from("evenements").insert(payload);
      if (error) toast.error("Erreur création");
      else { toast.success("Événement créé"); closeForm(); load(); }
    }
    setSaving(false);
  }

  async function del(e: Event) {
    if (!confirm(`Supprimer "${e.titre}" ?`)) return;
    const { error } = await supabase.from("evenements").delete().eq("id", e.id);
    if (error) toast.error("Erreur suppression");
    else { toast.success("Supprimé"); load(); }
  }

  const upcoming = events.filter((e) => !isPast(e.date));
  const past = events.filter((e) => isPast(e.date));
  const displayed = tab === "upcoming" ? upcoming : past;

  return (
    <div className="flex flex-col gap-6">
      <div className="flex items-center justify-between">
        <div className="flex gap-1">
          {(["upcoming", "past"] as const).map((t) => (
            <button key={t} onClick={() => setTab(t)}
              className={`font-dm-sans text-xs px-4 py-1.5 rounded-sm uppercase tracking-widest transition-colors ${tab === t ? "bg-primary text-primary-foreground" : "text-foreground/40 hover:text-foreground"}`}>
              {t === "upcoming" ? `À venir (${upcoming.length})` : `Passés (${past.length})`}
            </button>
          ))}
        </div>
        <button onClick={openCreate} className="flex items-center gap-1.5 rounded-sm bg-primary px-4 py-2 font-dm-sans text-xs font-semibold uppercase tracking-widest text-primary-foreground hover:bg-accent hover:text-accent-foreground transition-colors">
          <Plus className="h-3.5 w-3.5" /> Nouvel événement
        </button>
      </div>

      {/* Form */}
      {(creating || editing) && (
        <div className="rounded-sm border border-primary/20 bg-background p-6">
          <div className="flex items-center justify-between mb-5">
            <h3 className="font-dm-sans text-sm font-semibold text-foreground">{editing ? "Modifier l'événement" : "Nouvel événement"}</h3>
            <button onClick={closeForm} className="text-foreground/40 hover:text-foreground"><X className="h-4 w-4" /></button>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="md:col-span-2">
              <label className="font-dm-sans text-xs uppercase tracking-wider text-foreground/50 mb-1 block">Titre *</label>
              <input value={form.titre} onChange={(e) => setForm((f) => ({ ...f, titre: e.target.value }))}
                className="w-full rounded-sm border border-foreground/15 bg-transparent px-3 py-2 font-dm-sans text-sm text-foreground focus:border-primary focus:outline-none" />
            </div>
            <div>
              <label className="font-dm-sans text-xs uppercase tracking-wider text-foreground/50 mb-1 block">Type</label>
              <select value={form.type ?? "autre"} onChange={(e) => setForm((f) => ({ ...f, type: e.target.value }))}
                className="w-full rounded-sm border border-foreground/15 bg-background px-3 py-2 font-dm-sans text-sm text-foreground focus:border-primary focus:outline-none">
                {TYPES.map((t) => <option key={t.value} value={t.value}>{t.label}</option>)}
              </select>
            </div>
            <div>
              <label className="font-dm-sans text-xs uppercase tracking-wider text-foreground/50 mb-1 block">Date *</label>
              <input type="date" value={form.date} onChange={(e) => setForm((f) => ({ ...f, date: e.target.value }))}
                className="w-full rounded-sm border border-foreground/15 bg-background px-3 py-2 font-dm-sans text-sm text-foreground focus:border-primary focus:outline-none" />
            </div>
            <div>
              <label className="font-dm-sans text-xs uppercase tracking-wider text-foreground/50 mb-1 block">Heure début</label>
              <input type="time" value={form.heure_debut ?? ""} onChange={(e) => setForm((f) => ({ ...f, heure_debut: e.target.value || null }))}
                className="w-full rounded-sm border border-foreground/15 bg-background px-3 py-2 font-dm-sans text-sm text-foreground focus:border-primary focus:outline-none" />
            </div>
            <div>
              <label className="font-dm-sans text-xs uppercase tracking-wider text-foreground/50 mb-1 block">Heure fin</label>
              <input type="time" value={form.heure_fin ?? ""} onChange={(e) => setForm((f) => ({ ...f, heure_fin: e.target.value || null }))}
                className="w-full rounded-sm border border-foreground/15 bg-background px-3 py-2 font-dm-sans text-sm text-foreground focus:border-primary focus:outline-none" />
            </div>
            <div>
              <label className="font-dm-sans text-xs uppercase tracking-wider text-foreground/50 mb-1 block">Lieu</label>
              <input value={form.lieu ?? ""} onChange={(e) => setForm((f) => ({ ...f, lieu: e.target.value || null }))}
                placeholder="ex. Dakar, UGB, En ligne..."
                className="w-full rounded-sm border border-foreground/15 bg-transparent px-3 py-2 font-dm-sans text-sm text-foreground focus:border-primary focus:outline-none" />
            </div>
            <div>
              <label className="font-dm-sans text-xs uppercase tracking-wider text-foreground/50 mb-1 block">Lien (URL)</label>
              <input value={form.lien ?? ""} onChange={(e) => setForm((f) => ({ ...f, lien: e.target.value || null }))}
                placeholder="https://..."
                className="w-full rounded-sm border border-foreground/15 bg-transparent px-3 py-2 font-dm-sans text-sm text-foreground focus:border-primary focus:outline-none" />
            </div>
            <div className="md:col-span-2">
              <label className="font-dm-sans text-xs uppercase tracking-wider text-foreground/50 mb-1 block">Description</label>
              <textarea rows={3} value={form.description ?? ""} onChange={(e) => setForm((f) => ({ ...f, description: e.target.value || null }))}
                className="w-full rounded-sm border border-foreground/15 bg-transparent px-3 py-2 font-dm-sans text-sm text-foreground focus:border-primary focus:outline-none resize-none" />
            </div>
          </div>
          <div className="flex gap-3 mt-5">
            <button onClick={save} disabled={saving}
              className="rounded-sm bg-primary px-5 py-2 font-dm-sans text-xs font-semibold uppercase tracking-widest text-primary-foreground hover:bg-accent hover:text-accent-foreground transition-colors disabled:opacity-50">
              {saving ? "Enregistrement…" : "Enregistrer"}
            </button>
            <button onClick={closeForm} className="rounded-sm border border-foreground/15 px-5 py-2 font-dm-sans text-xs uppercase tracking-widest text-foreground/50 hover:text-foreground transition-colors">
              Annuler
            </button>
          </div>
        </div>
      )}

      {/* List */}
      {loading ? (
        <div className="flex flex-col gap-3">
          {[1, 2, 3].map((i) => <div key={i} className="h-20 rounded-sm border border-foreground/10 animate-pulse bg-foreground/5" />)}
        </div>
      ) : displayed.length === 0 ? (
        <div className="rounded-sm border border-dashed border-foreground/15 p-10 text-center">
          <p className="font-dm-sans text-sm text-foreground/35">Aucun événement {tab === "upcoming" ? "à venir" : "passé"}.</p>
        </div>
      ) : (
        <div className="flex flex-col gap-3">
          {displayed.map((e) => (
            <div key={e.id} className="flex items-start justify-between gap-4 rounded-sm border border-foreground/10 px-5 py-4 hover:border-foreground/20 transition-colors">
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2 flex-wrap mb-1">
                  <span className={`inline-block rounded-sm px-2 py-0.5 font-dm-sans text-[10px] uppercase tracking-widest font-semibold ${TYPE_COLORS[e.type ?? "autre"] ?? TYPE_COLORS.autre}`}>
                    {TYPES.find((t) => t.value === e.type)?.label ?? e.type}
                  </span>
                  {isPast(e.date) && <span className="font-dm-sans text-[10px] text-foreground/30 uppercase tracking-widest">Passé</span>}
                </div>
                <p className="font-dm-serif text-base text-foreground">{e.titre}</p>
                <div className="flex flex-wrap gap-4 mt-1.5">
                  <span className="font-dm-sans text-xs text-foreground/50 capitalize">{fmt(e.date)}</span>
                  {(e.heure_debut || e.heure_fin) && (
                    <span className="inline-flex items-center gap-1 font-dm-sans text-xs text-foreground/50">
                      <Clock className="h-3 w-3" />{e.heure_debut}{e.heure_fin ? ` – ${e.heure_fin}` : ""}
                    </span>
                  )}
                  {e.lieu && (
                    <span className="inline-flex items-center gap-1 font-dm-sans text-xs text-foreground/50">
                      <MapPin className="h-3 w-3" />{e.lieu}
                    </span>
                  )}
                  {e.lien && (
                    <a href={e.lien} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 font-dm-sans text-xs text-primary hover:underline">
                      <ExternalLink className="h-3 w-3" />Lien
                    </a>
                  )}
                </div>
                {e.description && <p className="mt-1.5 font-dm-sans text-xs text-foreground/40 line-clamp-1">{e.description}</p>}
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <button onClick={() => openEdit(e)} className="rounded-sm p-1.5 text-foreground/40 hover:text-foreground transition-colors"><Pencil className="h-3.5 w-3.5" /></button>
                <button onClick={() => del(e)} className="rounded-sm p-1.5 text-foreground/40 hover:text-primary transition-colors"><Trash2 className="h-3.5 w-3.5" /></button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
