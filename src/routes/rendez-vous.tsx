import { createFileRoute } from "@tanstack/react-router";
import { useState, useEffect, useRef } from "react";
import { supabase } from "@/integrations/supabase/client";

export const Route = createFileRoute("/rendez-vous")({
  head: () => ({
    meta: [
      { title: "Rendez-vous — AAF" },
      { name: "description", content: "Prendre un rendez-vous avec Abdoul Aziz Fall." },
    ],
  }),
  component: RendezVous,
});

function RendezVous() {
  const [calUrl, setCalUrl] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const embedRef = useRef<HTMLDivElement>(null);
  const scriptLoaded = useRef(false);

  useEffect(() => {
    supabase.from("profil").select("calcom_url").single().then(({ data }) => {
      setCalUrl(data?.calcom_url ?? null);
      setLoading(false);
    });
  }, []);

  // Injecter l'embed Cal.com une fois l'URL connue
  useEffect(() => {
    if (!calUrl || scriptLoaded.current || !embedRef.current) return;
    scriptLoaded.current = true;

    // Extraire le slug (ex: "abdoul-aziz-fall/consultation")
    const slug = calUrl.replace(/^https?:\/\/cal\.com\//, "").replace(/\/$/, "");

    const script = document.createElement("script");
    script.src = "https://app.cal.com/embed/embed.js";
    script.async = true;
    script.onload = () => {
      // @ts-expect-error Cal embed global
      if (window.Cal) {
        // @ts-expect-error
        window.Cal("init", { origin: "https://cal.com" });
        // @ts-expect-error
        window.Cal("inline", { elementOrSelector: "#cal-embed", calLink: slug });
      }
    };
    document.head.appendChild(script);
  }, [calUrl]);

  return (
    <div className="min-h-screen bg-background pt-24">
      <div className="mx-auto max-w-4xl px-4 sm:px-8 py-10">
        <span className="font-dm-sans text-xs uppercase tracking-[0.2em] text-primary">Contact</span>
        <h1 className="mt-2 font-bebas text-[clamp(2.5rem,6vw,4rem)] uppercase leading-tight tracking-wider text-foreground">
          Prendre un rendez-vous
        </h1>
        <p className="mt-3 font-dm-serif text-lg italic text-foreground/50">
          Choisissez un créneau disponible directement dans mon agenda.
        </p>

        <div className="mt-10">
          {loading ? (
            <div className="h-[600px] rounded-sm bg-foreground/5 animate-pulse" />
          ) : calUrl ? (
            <div ref={embedRef}>
              <div id="cal-embed" style={{ width: "100%", height: "700px", overflow: "scroll" }} />
            </div>
          ) : (
            <div className="rounded-sm border border-dashed border-foreground/15 py-20 text-center">
              <p className="font-dm-sans text-sm text-foreground/40">La prise de rendez-vous n'est pas encore configurée.</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
