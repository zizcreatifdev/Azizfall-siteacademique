import { createFileRoute } from "@tanstack/react-router";
import { useState, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Skeleton } from "@/components/ui/skeleton";

export const Route = createFileRoute("/merci")({
  head: () => ({
    meta: [
      { title: "Merci - Abdoul Aziz Fall" },
      { name: "description", content: "Remerciements - Abdoul Aziz Fall" },
    ],
  }),
  component: Merci,
});

type MerciConfig = {
  remerciements: string | null;
  image1_url: string | null;
  image1_label: string | null;
  image2_url: string | null;
  image2_label: string | null;
};

function Merci() {
  const [config, setConfig] = useState<MerciConfig | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    supabase
      .from("merci_config")
      .select("remerciements,image1_url,image1_label,image2_url,image2_label")
      .single()
      .then(({ data }) => {
        if (data) setConfig(data as MerciConfig);
        setLoading(false);
      });
  }, []);

  const hasImages = config?.image1_url || config?.image2_url;
  const bothImages = config?.image1_url && config?.image2_url;

  return (
    <div className="min-h-screen bg-background pt-24">

      {/* Hero */}
      <section className="px-6 py-24 text-center border-b border-foreground/10">
        <p className="font-dm-sans text-[0.6rem] uppercase tracking-[0.4em] text-primary mb-6">
          Remerciements
        </p>
        <h1 className="font-bebas text-[clamp(5rem,14vw,11rem)] uppercase leading-none tracking-wide text-foreground">
          Merci
        </h1>
      </section>

      {/* Texte */}
      <section className="px-6 py-24 border-b border-foreground/10">
        <div className="max-w-2xl mx-auto">
          {loading ? (
            <div className="space-y-3">
              <Skeleton className="h-5 w-full" />
              <Skeleton className="h-5 w-4/5" />
              <Skeleton className="h-5 w-3/5" />
            </div>
          ) : config?.remerciements ? (
            <div
              className="font-dm-serif italic text-foreground/70 text-[clamp(1rem,1.5vw,1.2rem)] leading-relaxed [&_p]:mb-4 [&_p:last-child]:mb-0 [&_strong]:text-foreground [&_strong]:not-italic"
              dangerouslySetInnerHTML={{ __html: config.remerciements }}
            />
          ) : (
            <p className="font-dm-serif italic text-foreground/70 text-[clamp(1rem,1.5vw,1.2rem)] leading-relaxed">
              Un remerciement sincere a{" "}
              <strong className="text-foreground not-italic">Olivier Lopez</strong>,
              sans qui ce travail n'aurait pas ete possible.
            </p>
          )}
        </div>
      </section>

      {/* Images soutenance */}
      {!loading && hasImages && (
        <section className="px-6 py-24">
          <div className="max-w-4xl mx-auto">
            <p className="font-dm-sans text-[0.6rem] uppercase tracking-[0.4em] text-primary mb-12 text-center">
              Soutenance
            </p>
            <div className={`grid gap-10 ${bothImages ? "grid-cols-1 md:grid-cols-2" : "max-w-xl mx-auto"}`}>
              {config?.image1_url && (
                <div className="flex flex-col items-center gap-3">
                  <img
                    src={config.image1_url}
                    alt={config.image1_label ?? ""}
                    className="w-full object-contain border border-foreground/10"
                  />
                  {config.image1_label && (
                    <p className="font-dm-sans text-[0.65rem] text-foreground/35 text-center">{config.image1_label}</p>
                  )}
                </div>
              )}
              {config?.image2_url && (
                <div className="flex flex-col items-center gap-3">
                  <img
                    src={config.image2_url}
                    alt={config.image2_label ?? ""}
                    className="w-full object-contain border border-foreground/10"
                  />
                  {config.image2_label && (
                    <p className="font-dm-sans text-[0.65rem] text-foreground/35 text-center">{config.image2_label}</p>
                  )}
                </div>
              )}
            </div>
          </div>
        </section>
      )}

    </div>
  );
}
