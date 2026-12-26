-- Migration 002 : correction des politiques RLS
-- Adapté au vrai schéma (portfolio_items, contacts, evenements, frais_mission)
-- À exécuter dans Supabase SQL Editor

-- ============================================================
-- Suppression des anciennes politiques
-- ============================================================
DROP POLICY IF EXISTS "Public read profil" ON public.profil;
DROP POLICY IF EXISTS "Public read hero" ON public.hero_images;
DROP POLICY IF EXISTS "Public read cours" ON public.cours;
DROP POLICY IF EXISTS "Public read publications" ON public.publications;
DROP POLICY IF EXISTS "Public read articles" ON public.articles;
DROP POLICY IF EXISTS "Public read portfolio" ON public.portfolio_items;
DROP POLICY IF EXISTS "Public read postes" ON public.postes;
DROP POLICY IF EXISTS "Public insert messages" ON public.messages;
DROP POLICY IF EXISTS "Public insert rdv" ON public.rendez_vous;
DROP POLICY IF EXISTS "Public insert demandes" ON public.demandes_acces;
DROP POLICY IF EXISTS "Public insert candidatures" ON public.candidatures;
DROP POLICY IF EXISTS "Auth full profil" ON public.profil;
DROP POLICY IF EXISTS "Auth full hero" ON public.hero_images;
DROP POLICY IF EXISTS "Auth full cours" ON public.cours;
DROP POLICY IF EXISTS "Auth full ressources" ON public.ressources;
DROP POLICY IF EXISTS "Auth full publications" ON public.publications;
DROP POLICY IF EXISTS "Auth full projets" ON public.projets_recherche;
DROP POLICY IF EXISTS "Auth full articles" ON public.articles;
DROP POLICY IF EXISTS "Auth full portfolio" ON public.portfolio_items;
DROP POLICY IF EXISTS "Auth full messages" ON public.messages;
DROP POLICY IF EXISTS "Auth full rdv" ON public.rendez_vous;
DROP POLICY IF EXISTS "Auth full evenements" ON public.evenements;
DROP POLICY IF EXISTS "Auth full taches" ON public.taches;
DROP POLICY IF EXISTS "Auth full contacts" ON public.contacts;
DROP POLICY IF EXISTS "Auth full demandes" ON public.demandes_acces;
DROP POLICY IF EXISTS "Auth full acces_tokens" ON public.acces_tokens;
DROP POLICY IF EXISTS "Auth full postes" ON public.postes;
DROP POLICY IF EXISTS "Auth full candidatures" ON public.candidatures;
DROP POLICY IF EXISTS "Auth full collaborateurs" ON public.collaborateurs;
DROP POLICY IF EXISTS "Auth full contrats" ON public.contrats;
DROP POLICY IF EXISTS "Auth full factures" ON public.factures;
DROP POLICY IF EXISTS "Auth full frais" ON public.frais_mission;
DROP POLICY IF EXISTS "Auth full bilan_tokens" ON public.bilan_tokens;

-- ============================================================
-- Lecture publique (anon)
-- ============================================================
CREATE POLICY "Public read profil" ON public.profil FOR SELECT TO anon USING (true);
CREATE POLICY "Public read hero" ON public.hero_images FOR SELECT TO anon USING (true);
CREATE POLICY "Public read cours" ON public.cours FOR SELECT TO anon USING (true);
CREATE POLICY "Public read publications" ON public.publications FOR SELECT TO anon USING (true);
CREATE POLICY "Public read articles" ON public.articles FOR SELECT TO anon USING (statut = 'publié');
CREATE POLICY "Public read portfolio" ON public.portfolio_items FOR SELECT TO anon USING (true);
CREATE POLICY "Public read postes" ON public.postes FOR SELECT TO anon USING (statut = 'ouvert');

-- ============================================================
-- Insertion publique (formulaires de contact)
-- ============================================================
CREATE POLICY "Public insert messages" ON public.messages FOR INSERT TO anon WITH CHECK (true);
CREATE POLICY "Public insert rdv" ON public.rendez_vous FOR INSERT TO anon WITH CHECK (true);
CREATE POLICY "Public insert demandes" ON public.demandes_acces FOR INSERT TO anon WITH CHECK (true);
CREATE POLICY "Public insert candidatures" ON public.candidatures FOR INSERT TO anon WITH CHECK (true);

-- ============================================================
-- Admin : accès complet (authenticated)
-- ============================================================
CREATE POLICY "Auth full profil" ON public.profil FOR ALL TO authenticated USING (true) WITH CHECK (true);
CREATE POLICY "Auth full hero" ON public.hero_images FOR ALL TO authenticated USING (true) WITH CHECK (true);
CREATE POLICY "Auth full cours" ON public.cours FOR ALL TO authenticated USING (true) WITH CHECK (true);
CREATE POLICY "Auth full ressources" ON public.ressources FOR ALL TO authenticated USING (true) WITH CHECK (true);
CREATE POLICY "Auth full publications" ON public.publications FOR ALL TO authenticated USING (true) WITH CHECK (true);
CREATE POLICY "Auth full projets" ON public.projets_recherche FOR ALL TO authenticated USING (true) WITH CHECK (true);
CREATE POLICY "Auth full articles" ON public.articles FOR ALL TO authenticated USING (true) WITH CHECK (true);
CREATE POLICY "Auth full portfolio" ON public.portfolio_items FOR ALL TO authenticated USING (true) WITH CHECK (true);
CREATE POLICY "Auth full messages" ON public.messages FOR ALL TO authenticated USING (true) WITH CHECK (true);
CREATE POLICY "Auth full rdv" ON public.rendez_vous FOR ALL TO authenticated USING (true) WITH CHECK (true);
CREATE POLICY "Auth full evenements" ON public.evenements FOR ALL TO authenticated USING (true) WITH CHECK (true);
CREATE POLICY "Auth full taches" ON public.taches FOR ALL TO authenticated USING (true) WITH CHECK (true);
CREATE POLICY "Auth full contacts" ON public.contacts FOR ALL TO authenticated USING (true) WITH CHECK (true);
CREATE POLICY "Auth full demandes" ON public.demandes_acces FOR ALL TO authenticated USING (true) WITH CHECK (true);
CREATE POLICY "Auth full acces_tokens" ON public.acces_tokens FOR ALL TO authenticated USING (true) WITH CHECK (true);
CREATE POLICY "Auth full postes" ON public.postes FOR ALL TO authenticated USING (true) WITH CHECK (true);
CREATE POLICY "Auth full candidatures" ON public.candidatures FOR ALL TO authenticated USING (true) WITH CHECK (true);
CREATE POLICY "Auth full collaborateurs" ON public.collaborateurs FOR ALL TO authenticated USING (true) WITH CHECK (true);
CREATE POLICY "Auth full contrats" ON public.contrats FOR ALL TO authenticated USING (true) WITH CHECK (true);
CREATE POLICY "Auth full factures" ON public.factures FOR ALL TO authenticated USING (true) WITH CHECK (true);
CREATE POLICY "Auth full frais" ON public.frais_mission FOR ALL TO authenticated USING (true) WITH CHECK (true);
CREATE POLICY "Auth full bilan_tokens" ON public.bilan_tokens FOR ALL TO authenticated USING (true) WITH CHECK (true);
