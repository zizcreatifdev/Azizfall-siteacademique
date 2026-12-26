-- ============================================================
-- AAF — Schéma initial complet
-- À exécuter dans le Supabase SQL Editor
-- ============================================================

-- Profil enseignant
CREATE TABLE IF NOT EXISTS public.profil (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  created_at TIMESTAMPTZ DEFAULT now(),
  nom TEXT,
  titre TEXT,
  institution TEXT,
  bio TEXT,
  email TEXT,
  photo_url TEXT,
  cv_url TEXT
);

-- Images hero (accueil)
CREATE TABLE IF NOT EXISTS public.hero_images (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  created_at TIMESTAMPTZ DEFAULT now(),
  url TEXT NOT NULL,
  alt TEXT,
  ordre INT DEFAULT 0
);

-- Cours
CREATE TABLE IF NOT EXISTS public.cours (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  created_at TIMESTAMPTZ DEFAULT now(),
  titre TEXT NOT NULL,
  description TEXT,
  niveau TEXT,
  duree TEXT,
  image_url TEXT,
  ordre INT DEFAULT 0
);

-- Ressources liées aux cours
CREATE TABLE IF NOT EXISTS public.ressources (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  created_at TIMESTAMPTZ DEFAULT now(),
  cours_id UUID REFERENCES public.cours(id) ON DELETE CASCADE,
  titre TEXT NOT NULL,
  type TEXT,
  url TEXT,
  fichier_url TEXT,
  niveau_acces TEXT DEFAULT 'libre'
);

-- Publications académiques
CREATE TABLE IF NOT EXISTS public.publications (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  created_at TIMESTAMPTZ DEFAULT now(),
  titre TEXT NOT NULL,
  auteurs TEXT,
  revue TEXT,
  annee INT,
  doi TEXT,
  resume TEXT,
  pdf_url TEXT,
  image_url TEXT,
  type TEXT DEFAULT 'article'
);

-- Projets de recherche en cours
CREATE TABLE IF NOT EXISTS public.projets_recherche (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  created_at TIMESTAMPTZ DEFAULT now(),
  titre TEXT NOT NULL,
  description TEXT,
  statut TEXT DEFAULT 'en_cours',
  date_debut DATE,
  date_fin DATE
);

-- Articles (blog/notes)
CREATE TABLE IF NOT EXISTS public.articles (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  created_at TIMESTAMPTZ DEFAULT now(),
  titre TEXT NOT NULL,
  contenu TEXT,
  extrait TEXT,
  image_url TEXT,
  statut TEXT DEFAULT 'brouillon',
  pdf_url TEXT
);

-- Portfolio
CREATE TABLE IF NOT EXISTS public.portfolio (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  created_at TIMESTAMPTZ DEFAULT now(),
  titre TEXT NOT NULL,
  description TEXT,
  type TEXT,
  categorie TEXT,
  image_url TEXT,
  lien TEXT,
  ordre INT DEFAULT 0
);

-- Messages de contact
CREATE TABLE IF NOT EXISTS public.messages (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  created_at TIMESTAMPTZ DEFAULT now(),
  nom TEXT NOT NULL,
  email TEXT NOT NULL,
  sujet TEXT,
  message TEXT NOT NULL,
  lu BOOLEAN DEFAULT false,
  archive BOOLEAN DEFAULT false
);

-- Rendez-vous
CREATE TABLE IF NOT EXISTS public.rendez_vous (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  created_at TIMESTAMPTZ DEFAULT now(),
  nom TEXT NOT NULL,
  email TEXT NOT NULL,
  motif TEXT,
  date DATE,
  heure TEXT,
  statut TEXT DEFAULT 'en_attente',
  notes TEXT
);

-- Agenda
CREATE TABLE IF NOT EXISTS public.agenda_events (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  created_at TIMESTAMPTZ DEFAULT now(),
  titre TEXT NOT NULL,
  description TEXT,
  date DATE NOT NULL,
  heure_debut TEXT,
  heure_fin TEXT,
  type TEXT DEFAULT 'evenement',
  recurrent BOOLEAN DEFAULT false
);

-- Tâches
CREATE TABLE IF NOT EXISTS public.taches (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  created_at TIMESTAMPTZ DEFAULT now(),
  titre TEXT NOT NULL,
  description TEXT,
  statut TEXT DEFAULT 'a_faire',
  priorite TEXT DEFAULT 'normale',
  date_echeance DATE
);

-- CRM Contacts
CREATE TABLE IF NOT EXISTS public.crm_contacts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  created_at TIMESTAMPTZ DEFAULT now(),
  nom TEXT NOT NULL,
  email TEXT,
  telephone TEXT,
  organisation TEXT,
  tags TEXT[],
  statut TEXT DEFAULT 'actif',
  notes TEXT
);

-- Demandes d'accès ressources
CREATE TABLE IF NOT EXISTS public.demandes_acces (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  created_at TIMESTAMPTZ DEFAULT now(),
  nom TEXT NOT NULL,
  email TEXT NOT NULL,
  cours_interesse TEXT,
  message TEXT,
  statut TEXT DEFAULT 'en_attente'
);

-- Tokens d'accès ressources
CREATE TABLE IF NOT EXISTS public.acces_tokens (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  created_at TIMESTAMPTZ DEFAULT now(),
  email TEXT NOT NULL,
  token TEXT NOT NULL UNIQUE,
  cohorte TEXT,
  niveau TEXT,
  expires_at TIMESTAMPTZ,
  revoked BOOLEAN DEFAULT false
);

-- ============================================================
-- Module Recrutement & Collaborateurs
-- ============================================================

CREATE TABLE IF NOT EXISTS public.postes (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  created_at TIMESTAMPTZ DEFAULT now(),
  titre TEXT NOT NULL,
  description TEXT,
  missions TEXT,
  competences TEXT,
  duree TEXT,
  remuneration NUMERIC,
  devise TEXT DEFAULT 'FCFA',
  date_debut DATE,
  date_fin DATE,
  statut TEXT DEFAULT 'ouvert'
);

CREATE TABLE IF NOT EXISTS public.candidatures (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  created_at TIMESTAMPTZ DEFAULT now(),
  poste_id UUID REFERENCES public.postes(id) ON DELETE SET NULL,
  nom TEXT NOT NULL,
  email TEXT NOT NULL,
  message TEXT,
  statut TEXT NOT NULL DEFAULT 'recu',
  notes TEXT
);

CREATE TABLE IF NOT EXISTS public.collaborateurs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  created_at TIMESTAMPTZ DEFAULT now(),
  nom TEXT NOT NULL,
  email TEXT NOT NULL UNIQUE,
  role TEXT,
  poste_id UUID REFERENCES public.postes(id) ON DELETE SET NULL,
  date_debut DATE,
  date_fin DATE,
  statut TEXT DEFAULT 'actif'
);

CREATE TABLE IF NOT EXISTS public.contrats (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  created_at TIMESTAMPTZ DEFAULT now(),
  collaborateur_id UUID REFERENCES public.collaborateurs(id) ON DELETE SET NULL,
  poste_id UUID REFERENCES public.postes(id) ON DELETE SET NULL,
  contenu TEXT,
  statut TEXT DEFAULT 'brouillon',
  date_debut DATE,
  date_fin DATE,
  remuneration NUMERIC,
  devise TEXT DEFAULT 'FCFA',
  signature_url TEXT
);

CREATE TABLE IF NOT EXISTS public.factures (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  created_at TIMESTAMPTZ DEFAULT now(),
  collaborateur_id UUID REFERENCES public.collaborateurs(id) ON DELETE SET NULL,
  montant NUMERIC,
  devise TEXT DEFAULT 'FCFA',
  description TEXT,
  statut TEXT DEFAULT 'en_attente',
  date_emission DATE
);

CREATE TABLE IF NOT EXISTS public.frais (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  created_at TIMESTAMPTZ DEFAULT now(),
  collaborateur_id UUID REFERENCES public.collaborateurs(id) ON DELETE SET NULL,
  montant NUMERIC NOT NULL,
  devise TEXT DEFAULT 'FCFA',
  description TEXT,
  categorie TEXT,
  justificatif_url TEXT,
  statut TEXT DEFAULT 'soumis'
);

CREATE TABLE IF NOT EXISTS public.bilan_tokens (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  created_at TIMESTAMPTZ DEFAULT now(),
  collaborateur_id UUID REFERENCES public.collaborateurs(id) ON DELETE SET NULL,
  token TEXT NOT NULL UNIQUE,
  expires_at TIMESTAMPTZ
);

-- ============================================================
-- RLS — Sécurité
-- ============================================================

ALTER TABLE public.profil ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.hero_images ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.cours ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.ressources ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.publications ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.projets_recherche ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.articles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.portfolio ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.messages ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.rendez_vous ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.agenda_events ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.taches ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.crm_contacts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.demandes_acces ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.acces_tokens ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.postes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.candidatures ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.collaborateurs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.contrats ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.factures ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.frais ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.bilan_tokens ENABLE ROW LEVEL SECURITY;

-- Lecture publique (anon)
CREATE POLICY "Public read profil" ON public.profil FOR SELECT TO anon USING (true);
CREATE POLICY "Public read hero" ON public.hero_images FOR SELECT TO anon USING (true);
CREATE POLICY "Public read cours" ON public.cours FOR SELECT TO anon USING (true);
CREATE POLICY "Public read publications" ON public.publications FOR SELECT TO anon USING (true);
CREATE POLICY "Public read articles" ON public.articles FOR SELECT TO anon USING (statut = 'publié');
CREATE POLICY "Public read portfolio" ON public.portfolio FOR SELECT TO anon USING (true);
CREATE POLICY "Public read postes" ON public.postes FOR SELECT TO anon USING (statut = 'ouvert');

-- Insertion publique (formulaires)
CREATE POLICY "Public insert messages" ON public.messages FOR INSERT TO anon WITH CHECK (true);
CREATE POLICY "Public insert rdv" ON public.rendez_vous FOR INSERT TO anon WITH CHECK (true);
CREATE POLICY "Public insert demandes" ON public.demandes_acces FOR INSERT TO anon WITH CHECK (true);
CREATE POLICY "Public insert candidatures" ON public.candidatures FOR INSERT TO anon WITH CHECK (true);

-- Admin : accès complet
CREATE POLICY "Auth full profil" ON public.profil FOR ALL TO authenticated USING (true) WITH CHECK (true);
CREATE POLICY "Auth full hero" ON public.hero_images FOR ALL TO authenticated USING (true) WITH CHECK (true);
CREATE POLICY "Auth full cours" ON public.cours FOR ALL TO authenticated USING (true) WITH CHECK (true);
CREATE POLICY "Auth full ressources" ON public.ressources FOR ALL TO authenticated USING (true) WITH CHECK (true);
CREATE POLICY "Auth full publications" ON public.publications FOR ALL TO authenticated USING (true) WITH CHECK (true);
CREATE POLICY "Auth full projets" ON public.projets_recherche FOR ALL TO authenticated USING (true) WITH CHECK (true);
CREATE POLICY "Auth full articles" ON public.articles FOR ALL TO authenticated USING (true) WITH CHECK (true);
CREATE POLICY "Auth full portfolio" ON public.portfolio FOR ALL TO authenticated USING (true) WITH CHECK (true);
CREATE POLICY "Auth full messages" ON public.messages FOR ALL TO authenticated USING (true) WITH CHECK (true);
CREATE POLICY "Auth full rdv" ON public.rendez_vous FOR ALL TO authenticated USING (true) WITH CHECK (true);
CREATE POLICY "Auth full agenda" ON public.agenda_events FOR ALL TO authenticated USING (true) WITH CHECK (true);
CREATE POLICY "Auth full taches" ON public.taches FOR ALL TO authenticated USING (true) WITH CHECK (true);
CREATE POLICY "Auth full crm" ON public.crm_contacts FOR ALL TO authenticated USING (true) WITH CHECK (true);
CREATE POLICY "Auth full demandes" ON public.demandes_acces FOR ALL TO authenticated USING (true) WITH CHECK (true);
CREATE POLICY "Auth full acces_tokens" ON public.acces_tokens FOR ALL TO authenticated USING (true) WITH CHECK (true);
CREATE POLICY "Auth full postes" ON public.postes FOR ALL TO authenticated USING (true) WITH CHECK (true);
CREATE POLICY "Auth full candidatures" ON public.candidatures FOR ALL TO authenticated USING (true) WITH CHECK (true);
CREATE POLICY "Auth full collaborateurs" ON public.collaborateurs FOR ALL TO authenticated USING (true) WITH CHECK (true);
CREATE POLICY "Auth full contrats" ON public.contrats FOR ALL TO authenticated USING (true) WITH CHECK (true);
CREATE POLICY "Auth full factures" ON public.factures FOR ALL TO authenticated USING (true) WITH CHECK (true);
CREATE POLICY "Auth full frais" ON public.frais FOR ALL TO authenticated USING (true) WITH CHECK (true);
CREATE POLICY "Auth full bilan_tokens" ON public.bilan_tokens FOR ALL TO authenticated USING (true) WITH CHECK (true);
