import { createFileRoute } from "@tanstack/react-router";
import { useState, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Skeleton } from "@/components/ui/skeleton";
import { Search, ExternalLink, FileText } from "lucide-react";
import { sanitizeHtml } from "@/lib/utils";

export const Route = createFileRoute("/recherche")({
  head: () => ({
    meta: [
      { title: "Recherche - AAF" },
      { name: "description", content: "Publications, articles et projets de recherche en design graphique." },
    ],
  }),
  component: Recherche,
});

type Publication = { id: string; titre: string; auteurs: string | null; revue: string | null; annee: number | null; doi: string | null; resume: string | null; pdf_url: string | null; image_url: string | null; type: string | null };
type Article = { id: string; titre: string; extrait: string | null; image_url: string | null; pdf_url: string | null; created_at: string };

function Recherche() {
  const [tab, setTab] = useState<"publications" | "articles">("publications");
  const [publications, setPublications] = useState<Publication[]>([]);
  const [articles, setArticles] = useState<Article[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedPub, setSelectedPub] = useState<Publication | null>(null);
  const [selectedArticle, setSelectedArticle] = useState<Article | null>(null);

  useEffect(() => {
    Promise.all([
      supabase.from("publications").select("*").order("annee", { ascending: false }),
      supabase.from("articles").select("id,titre,extrait,image_url,pdf_url,created_at").eq("statut", "publié"),
    ]).then(([pubRes, artRes]) => {
      if (pubRes.data) setPublications(pubRes.data as Publication[]);
      if (artRes.data) setArticles(artRes.data as Article[]);
      setLoading(false);
    });
  }, []);

  const q = searchQuery.toLowerCase();
  const filteredPubs = publications.filter((p) =>
    !q || p.titre.toLowerCase().includes(q) || (p.auteurs ?? "").toLowerCase().includes(q) || (p.revue ?? "").toLowerCase().includes(q) || (p.resume ?? "").toLowerCase().includes(q)
  );
  const filteredArticles = articles.filter((a) =>
    !q || a.titre.toLowerCase().includes(q) || (a.extrait ?? "").toLowerCase().includes(q)
  );

  return (
    <div className="min-h-screen bg-background pt-24">
      <div className="mx-auto max-w-4xl px-4 sm:px-8 py-10 sm:py-16">
        <span className="font-dm-sans text-xs uppercase tracking-[0.2em] text-primary">Recherche</span>
        <h1 className="mt-2 font-bebas text-[clamp(2.5rem,6vw,4.5rem)] uppercase leading-tight tracking-wider text-foreground">
          Publications & Articles
        </h1>

        {/* Search */}
        <div className="mt-6 relative max-w-lg">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-foreground/30" />
          <input
            className="w-full rounded-sm border border-foreground/10 bg-background py-2 pl-9 pr-4 font-dm-sans text-sm text-foreground placeholder:text-foreground/25 outline-none focus:border-primary transition-colors"
            placeholder="Rechercher…"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
          />
        </div>

        {/* Tabs */}
        <div className="mt-6 flex gap-1 border-b border-foreground/10">
          {(["publications", "articles"] as const).map((t) => (
            <button
              key={t}
              onClick={() => setTab(t)}
              className={`pb-3 px-4 font-dm-sans text-xs uppercase tracking-widest transition-colors ${tab === t ? "border-b-2 border-primary text-primary" : "text-foreground/40 hover:text-foreground"}`}
            >
              {t === "publications" ? "Publications" : "Articles"}
            </button>
          ))}
        </div>

        <div className="mt-6">
          {loading ? (
            <div className="flex flex-col gap-4">
              {[1, 2, 3].map((i) => (
                <div key={i} className="rounded-sm border border-foreground/10 p-6">
                  <Skeleton className="h-5 w-2/3 mb-3" />
                  <Skeleton className="h-4 w-1/2" />
                </div>
              ))}
            </div>
          ) : tab === "publications" ? (
            <div className="flex flex-col gap-4">
              {filteredPubs.length === 0 ? (
                <p className="py-12 text-center font-dm-serif text-xl italic text-foreground/30">Aucune publication trouvée.</p>
              ) : filteredPubs.map((p) => (
                <div key={p.id} className="rounded-sm border border-foreground/10 overflow-hidden hover:border-foreground/20 transition-colors cursor-pointer" onClick={() => setSelectedPub(p)}>
                  {p.image_url && <img src={p.image_url} alt={p.titre} className="h-32 w-full object-cover" />}
                  <div className="p-6">
                    <h2 className="font-dm-serif text-lg text-foreground leading-snug">{p.titre}</h2>
                    <p className="mt-1 font-dm-sans text-xs text-foreground/50">{[p.auteurs, p.revue, p.annee].filter(Boolean).join(" · ")}</p>
                    {p.resume && <p className="mt-3 font-dm-sans text-sm text-foreground/50 line-clamp-2">{p.resume}</p>}
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="flex flex-col gap-4">
              {filteredArticles.length === 0 ? (
                <p className="py-12 text-center font-dm-serif text-xl italic text-foreground/30">Aucun article trouvé.</p>
              ) : filteredArticles.map((a) => (
                <div key={a.id} className="rounded-sm border border-foreground/10 p-6 hover:border-foreground/20 transition-colors cursor-pointer" onClick={() => setSelectedArticle(a)}>
                  <h2 className="font-dm-serif text-lg text-foreground">{a.titre}</h2>
                  {a.extrait && <p className="mt-2 font-dm-sans text-sm text-foreground/50 line-clamp-2">{a.extrait}</p>}
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Publication modal */}
      {selectedPub && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4" onClick={() => setSelectedPub(null)}>
          <div className="w-full max-w-2xl rounded-sm bg-card border border-border p-8 shadow-xl max-h-[80vh] overflow-y-auto" onClick={(e) => e.stopPropagation()}>
            <h2 className="font-dm-serif text-2xl text-foreground mb-2">{selectedPub.titre}</h2>
            <p className="font-dm-sans text-sm text-primary mb-4">{[selectedPub.auteurs, selectedPub.revue, selectedPub.annee].filter(Boolean).join(" · ")}</p>
            {selectedPub.resume && <div className="font-dm-sans text-sm text-foreground/70 leading-relaxed mb-4" dangerouslySetInnerHTML={{ __html: sanitizeHtml(selectedPub.resume) }} />}
            <div className="flex gap-3 mt-6">
              {selectedPub.doi && <a href={`https://doi.org/${selectedPub.doi}`} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-2 rounded-sm border border-foreground/10 px-4 py-2 font-dm-sans text-xs text-foreground/60 hover:border-primary hover:text-primary transition-colors"><ExternalLink className="h-3.5 w-3.5" /> DOI</a>}
              {selectedPub.pdf_url && <a href={selectedPub.pdf_url} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-2 rounded-sm bg-primary px-4 py-2 font-dm-sans text-xs font-semibold text-primary-foreground hover:bg-accent hover:text-accent-foreground transition-colors"><FileText className="h-3.5 w-3.5" /> PDF</a>}
              <button onClick={() => setSelectedPub(null)} className="ml-auto font-dm-sans text-xs text-foreground/30 hover:text-foreground transition-colors">Fermer</button>
            </div>
          </div>
        </div>
      )}

      {/* Article modal */}
      {selectedArticle && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4" onClick={() => setSelectedArticle(null)}>
          <div className="w-full max-w-2xl rounded-sm bg-card border border-border p-8 shadow-xl max-h-[80vh] overflow-y-auto" onClick={(e) => e.stopPropagation()}>
            <h2 className="font-dm-serif text-2xl text-foreground mb-4">{selectedArticle.titre}</h2>
            {selectedArticle.extrait && <p className="font-dm-sans text-sm text-foreground/70 leading-relaxed">{selectedArticle.extrait}</p>}
            <div className="flex gap-3 mt-6">
              {selectedArticle.pdf_url && <a href={selectedArticle.pdf_url} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-2 rounded-sm bg-primary px-4 py-2 font-dm-sans text-xs font-semibold text-primary-foreground hover:bg-accent hover:text-accent-foreground transition-colors"><FileText className="h-3.5 w-3.5" /> Lire le PDF</a>}
              <button onClick={() => setSelectedArticle(null)} className="ml-auto font-dm-sans text-xs text-foreground/30 hover:text-foreground transition-colors">Fermer</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
