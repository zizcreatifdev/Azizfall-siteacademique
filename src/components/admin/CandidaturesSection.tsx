import { useState, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Skeleton } from "@/components/ui/skeleton";
import { Trash2 } from "lucide-react";
import { toast } from "sonner";

type Candidature = { id: string; nom: string; email: string; message: string | null; statut: string; notes: string | null; created_at: string; poste_id: string | null };
type Poste = { id: string; titre: string };

const statusColors: Record<string, string> = {
  recu: "bg-blue-500/15 text-blue-400",
  en_traitement: "bg-yellow-500/15 text-yellow-400",
  entretien: "bg-purple-500/15 text-purple-400",
  retenu: "bg-green-500/15 text-green-400",
  refusé: "bg-red-500/15 text-red-400",
};

const inputCls = "rounded-sm border border-foreground/10 bg-background px-3 py-2 font-dm-sans text-sm text-foreground placeholder:text-foreground/25 outline-none focus:border-primary transition-colors w-full";

export function CandidaturesSection() {
  const [candidatures, setCandidatures] = useState<Candidature[]>([]);
  const [postes, setPostes] = useState<Poste[]>([]);
  const [loading, setLoading] = useState(true);
  const [selected, setSelected] = useState<Candidature | null>(null);
  const [notes, setNotes] = useState("");
  const [savingNotes, setSavingNotes] = useState(false);
  const [filterPoste, setFilterPoste] = useState("tous");
  const [filterStatut, setFilterStatut] = useState("tous");

  async function fetchAll() {
    const [c, p] = await Promise.all([
      supabase.from("candidatures").select("*").order("created_at", { ascending: false }),
      supabase.from("postes").select("id, titre"),
    ]);
    if (c.data) setCandidatures(c.data as Candidature[]);
    if (p.data) setPostes(p.data as Poste[]);
    setLoading(false);
  }
  useEffect(() => { fetchAll(); }, []);

  async function updateStatut(id: string, statut: string) {
    await supabase.from("candidatures").update({ statut }).eq("id", id);
    setCandidatures((p) => p.map((x) => x.id === id ? { ...x, statut } : x));
    if (selected?.id === id) setSelected((s) => s ? { ...s, statut } : s);
  }

  async function saveNotes(id: string) {
    setSavingNotes(true);
    await supabase.from("candidatures").update({ notes }).eq("id", id);
    setCandidatures((p) => p.map((x) => x.id === id ? { ...x, notes } : x));
    toast.success("Notes sauvegardées");
    setSavingNotes(false);
  }

  async function del(id: string) {
    if (!window.confirm("Supprimer cette candidature ?")) return;
    await supabase.from("candidatures").delete().eq("id", id);
    setCandidatures((p) => p.filter((x) => x.id !== id));
    if (selected?.id === id) setSelected(null);
    toast.success("Supprimé");
  }

  const statuts = ["tous", "recu", "en_traitement", "entretien", "retenu", "refusé"];
  const filtered = candidatures.filter((c) => {
    if (filterPoste !== "tous" && c.poste_id !== filterPoste) return false;
    if (filterStatut !== "tous" && c.statut !== filterStatut) return false;
    return true;
  });

  return (
    <div className="flex flex-col lg:flex-row gap-6 h-full">
      {/* Liste */}
      <div className="lg:w-80 flex flex-col gap-3 shrink-0">
        <select className={inputCls} value={filterPoste} onChange={(e) => setFilterPoste(e.target.value)}>
          <option value="tous">Tous les postes</option>
          {postes.map((p) => <option key={p.id} value={p.id}>{p.titre}</option>)}
        </select>
        <div className="flex gap-1 flex-wrap">
          {statuts.map((s) => (
            <button key={s} onClick={() => setFilterStatut(s)} className={`rounded-sm px-2 py-1 font-dm-sans text-[10px] uppercase tracking-wider transition-colors ${filterStatut === s ? "bg-primary text-primary-foreground" : "border border-foreground/10 text-foreground/40 hover:text-foreground"}`}>
              {s === "tous" ? "Tous" : s.replace("_", " ")}
            </button>
          ))}
        </div>
        <p className="font-dm-sans text-[10px] text-foreground/30">{filtered.length} candidature{filtered.length !== 1 ? "s" : ""}</p>

        {loading ? [1, 2, 3].map((i) => <Skeleton key={i} className="h-14 rounded-sm" />) : (
          <div className="flex flex-col gap-1 overflow-y-auto">
            {filtered.map((c) => {
              const poste = postes.find((p) => p.id === c.poste_id);
              return (
                <button key={c.id} onClick={() => { setSelected(c); setNotes(c.notes ?? ""); }} className={`w-full text-left rounded-sm border p-3 transition-colors ${selected?.id === c.id ? "border-primary bg-primary/5" : "border-foreground/10 hover:border-foreground/20"}`}>
                  <div className="flex items-center justify-between gap-2 mb-0.5">
                    <span className="font-dm-sans text-xs font-semibold text-foreground">{c.nom}</span>
                    <span className={`rounded-sm px-1.5 py-0.5 font-dm-sans text-[9px] uppercase tracking-wider ${statusColors[c.statut] ?? "bg-foreground/10 text-foreground/40"}`}>{c.statut}</span>
                  </div>
                  <p className="font-dm-sans text-[10px] text-foreground/40 truncate">{poste?.titre ?? "Poste inconnu"}</p>
                </button>
              );
            })}
            {filtered.length === 0 && <p className="py-8 text-center font-dm-sans text-xs text-foreground/30">Aucune candidature</p>}
          </div>
        )}
      </div>

      {/* Détail */}
      <div className="flex-1 rounded-sm border border-foreground/10">
        {!selected ? (
          <div className="flex h-48 items-center justify-center font-dm-sans text-sm text-foreground/20">Sélectionnez une candidature</div>
        ) : (
          <div className="p-6">
            <div className="flex items-start justify-between gap-4 mb-6">
              <div>
                <h3 className="font-dm-serif text-xl text-foreground">{selected.nom}</h3>
                <p className="font-dm-sans text-sm text-foreground/50">{selected.email}</p>
                <p className="font-dm-sans text-xs text-foreground/30 mt-0.5">{new Date(selected.created_at).toLocaleDateString("fr-FR")}</p>
              </div>
              <button onClick={() => del(selected.id)} className="rounded-sm p-1.5 text-foreground/40 hover:text-primary transition-colors">
                <Trash2 className="h-4 w-4" />
              </button>
            </div>

            {selected.message && (
              <div className="mb-6 rounded-sm bg-foreground/3 p-4">
                <p className="font-dm-sans text-sm text-foreground/70 whitespace-pre-wrap">{selected.message}</p>
              </div>
            )}

            <div className="mb-4">
              <label className="block mb-2 font-dm-sans text-xs text-foreground/50 uppercase tracking-widest">Statut</label>
              <div className="flex gap-2 flex-wrap">
                {["recu", "en_traitement", "entretien", "retenu", "refusé"].map((s) => (
                  <button key={s} onClick={() => updateStatut(selected.id, s)} className={`rounded-sm px-3 py-1.5 font-dm-sans text-[10px] uppercase tracking-wider transition-colors ${selected.statut === s ? statusColors[s] ?? "bg-primary/15 text-primary" : "border border-foreground/10 text-foreground/40 hover:text-foreground"}`}>
                    {s.replace("_", " ")}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="block mb-2 font-dm-sans text-xs text-foreground/50 uppercase tracking-widest">Notes internes</label>
              <textarea className={inputCls} rows={5} value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="Vos notes…" />
              <button onClick={() => saveNotes(selected.id)} disabled={savingNotes} className="mt-2 rounded-sm bg-primary px-4 py-2 font-dm-sans text-xs font-semibold text-primary-foreground hover:bg-accent hover:text-accent-foreground disabled:opacity-50 transition-colors">
                {savingNotes ? "Sauvegarde…" : "Sauvegarder les notes"}
              </button>
            </div>

            <a href={`mailto:${selected.email}`} className="mt-4 inline-flex items-center gap-2 rounded-sm border border-foreground/15 px-4 py-2 font-dm-sans text-xs text-foreground/50 hover:text-foreground hover:border-foreground/30 transition-colors">
              Écrire à {selected.nom} →
            </a>
          </div>
        )}
      </div>
    </div>
  );
}
