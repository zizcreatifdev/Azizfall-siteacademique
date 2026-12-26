import { createFileRoute } from "@tanstack/react-router";
import { useState, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Skeleton } from "@/components/ui/skeleton";

export const Route = createFileRoute("/a-propos")({
  head: () => ({
    meta: [
      { title: "À propos — AAF" },
      { name: "description", content: "Profil académique d'Abdoul Aziz Fall, enseignant-chercheur en design graphique." },
    ],
  }),
  component: APropos,
});

type Profil = { nom: string | null; titre: string | null; institution: string | null; bio: string | null; email: string | null; photo_url: string | null; cv_url: string | null };

function APropos() {
  const [profil, setProfil] = useState<Profil | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    supabase.from("profil").select("*").single().then(({ data }) => {
      if (data) setProfil(data as Profil);
      setLoading(false);
    });
  }, []);

  return (
    <div className="min-h-screen bg-background pt-24">
      <div className="mx-auto max-w-4xl px-4 sm:px-8 py-10 sm:py-16">
        <span className="font-dm-sans text-xs uppercase tracking-[0.2em] text-primary">À propos</span>
        <h1 className="mt-2 font-bebas text-[clamp(2.5rem,6vw,4.5rem)] uppercase leading-tight tracking-wider text-foreground">
          Profil académique
        </h1>

        {loading ? (
          <div className="mt-10 space-y-4">
            <Skeleton className="h-32 w-32 rounded-full" />
            <Skeleton className="h-6 w-64" />
            <Skeleton className="h-4 w-48" />
            <Skeleton className="h-24 w-full" />
          </div>
        ) : (
          <div className="mt-10 grid grid-cols-1 md:grid-cols-3 gap-10">
            <div className="flex flex-col items-center md:items-start gap-4">
              {profil?.photo_url ? (
                <img src={profil.photo_url} alt={profil.nom ?? "Photo"} className="h-32 w-32 rounded-full object-cover border-2 border-foreground/10" />
              ) : (
                <div className="h-32 w-32 rounded-full bg-foreground/5 border border-foreground/10 flex items-center justify-center">
                  <span className="font-bebas text-4xl text-foreground/20">AAF</span>
                </div>
              )}
              {profil?.cv_url && (
                <a href={profil.cv_url} target="_blank" rel="noopener noreferrer" className="rounded-sm border border-foreground/20 px-4 py-2 font-dm-sans text-xs uppercase tracking-widest text-foreground/60 hover:border-primary hover:text-primary transition-colors">
                  Télécharger le CV →
                </a>
              )}
            </div>
            <div className="md:col-span-2">
              <h2 className="font-dm-serif text-3xl text-foreground">{profil?.nom ?? "Abdoul Aziz Fall"}</h2>
              {profil?.titre && <p className="mt-1 font-dm-sans text-sm text-primary">{profil.titre}</p>}
              {profil?.institution && <p className="font-dm-sans text-sm text-foreground/50">{profil.institution}</p>}
              {profil?.bio && (
                <p className="mt-6 font-dm-serif text-lg leading-relaxed text-foreground/70 italic">{profil.bio}</p>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
