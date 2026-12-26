export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[];

export interface Database {
  public: {
    Tables: {
      profil: {
        Row: { id: string; nom: string | null; titre: string | null; institution: string | null; bio: string | null; email: string | null; photo_url: string | null; cv_url: string | null; created_at: string };
        Insert: { id?: string; nom?: string | null; titre?: string | null; institution?: string | null; bio?: string | null; email?: string | null; photo_url?: string | null; cv_url?: string | null };
        Update: { nom?: string | null; titre?: string | null; institution?: string | null; bio?: string | null; email?: string | null; photo_url?: string | null; cv_url?: string | null };
      };
      cours: {
        Row: { id: string; titre: string; description: string | null; niveau: string | null; duree: string | null; image_url: string | null; ordre: number | null; created_at: string };
        Insert: { id?: string; titre: string; description?: string | null; niveau?: string | null; duree?: string | null; image_url?: string | null; ordre?: number | null };
        Update: { titre?: string; description?: string | null; niveau?: string | null; duree?: string | null; image_url?: string | null; ordre?: number | null };
      };
      ressources: {
        Row: { id: string; cours_id: string | null; titre: string; type: string | null; url: string | null; fichier_url: string | null; niveau_acces: string | null; created_at: string };
        Insert: { id?: string; cours_id?: string | null; titre: string; type?: string | null; url?: string | null; fichier_url?: string | null; niveau_acces?: string | null };
        Update: { cours_id?: string | null; titre?: string; type?: string | null; url?: string | null; fichier_url?: string | null; niveau_acces?: string | null };
      };
      publications: {
        Row: { id: string; titre: string; auteurs: string | null; revue: string | null; annee: number | null; doi: string | null; resume: string | null; pdf_url: string | null; image_url: string | null; type: string | null; created_at: string };
        Insert: { id?: string; titre: string; auteurs?: string | null; revue?: string | null; annee?: number | null; doi?: string | null; resume?: string | null; pdf_url?: string | null; image_url?: string | null; type?: string | null };
        Update: { titre?: string; auteurs?: string | null; revue?: string | null; annee?: number | null; doi?: string | null; resume?: string | null; pdf_url?: string | null; image_url?: string | null; type?: string | null };
      };
      projets_recherche: {
        Row: { id: string; titre: string; description: string | null; statut: string | null; date_debut: string | null; date_fin: string | null; created_at: string };
        Insert: { id?: string; titre: string; description?: string | null; statut?: string | null; date_debut?: string | null; date_fin?: string | null };
        Update: { titre?: string; description?: string | null; statut?: string | null; date_debut?: string | null; date_fin?: string | null };
      };
      portfolio: {
        Row: { id: string; titre: string; description: string | null; type: string | null; categorie: string | null; image_url: string | null; lien: string | null; ordre: number | null; created_at: string };
        Insert: { id?: string; titre: string; description?: string | null; type?: string | null; categorie?: string | null; image_url?: string | null; lien?: string | null; ordre?: number | null };
        Update: { titre?: string; description?: string | null; type?: string | null; categorie?: string | null; image_url?: string | null; lien?: string | null; ordre?: number | null };
      };
      messages: {
        Row: { id: string; nom: string; email: string; sujet: string | null; message: string; lu: boolean | null; archive: boolean | null; created_at: string };
        Insert: { id?: string; nom: string; email: string; sujet?: string | null; message: string; lu?: boolean | null; archive?: boolean | null };
        Update: { nom?: string; email?: string; sujet?: string | null; message?: string; lu?: boolean | null; archive?: boolean | null };
      };
      hero_images: {
        Row: { id: string; url: string; alt: string | null; ordre: number | null; created_at: string };
        Insert: { id?: string; url: string; alt?: string | null; ordre?: number | null };
        Update: { url?: string; alt?: string | null; ordre?: number | null };
      };
      articles: {
        Row: { id: string; titre: string; contenu: string | null; extrait: string | null; image_url: string | null; statut: string | null; pdf_url: string | null; created_at: string };
        Insert: { id?: string; titre: string; contenu?: string | null; extrait?: string | null; image_url?: string | null; statut?: string | null; pdf_url?: string | null };
        Update: { titre?: string; contenu?: string | null; extrait?: string | null; image_url?: string | null; statut?: string | null; pdf_url?: string | null };
      };
      postes: {
        Row: { id: string; titre: string; description: string | null; missions: string | null; competences: string | null; duree: string | null; remuneration: number | null; devise: string | null; date_debut: string | null; date_fin: string | null; statut: string | null; created_at: string };
        Insert: { id?: string; titre: string; description?: string | null; missions?: string | null; competences?: string | null; duree?: string | null; remuneration?: number | null; devise?: string | null; date_debut?: string | null; date_fin?: string | null; statut?: string | null };
        Update: { titre?: string; description?: string | null; missions?: string | null; competences?: string | null; duree?: string | null; remuneration?: number | null; devise?: string | null; date_debut?: string | null; date_fin?: string | null; statut?: string | null };
      };
      candidatures: {
        Row: { id: string; poste_id: string | null; nom: string; email: string; message: string | null; statut: string | null; notes: string | null; created_at: string };
        Insert: { id?: string; poste_id?: string | null; nom: string; email: string; message?: string | null; statut?: string | null; notes?: string | null };
        Update: { poste_id?: string | null; nom?: string; email?: string; message?: string | null; statut?: string | null; notes?: string | null };
      };
      collaborateurs: {
        Row: { id: string; nom: string; email: string; role: string | null; poste_id: string | null; date_debut: string | null; date_fin: string | null; statut: string | null; created_at: string };
        Insert: { id?: string; nom: string; email: string; role?: string | null; poste_id?: string | null; date_debut?: string | null; date_fin?: string | null; statut?: string | null };
        Update: { nom?: string; email?: string; role?: string | null; poste_id?: string | null; date_debut?: string | null; date_fin?: string | null; statut?: string | null };
      };
      contrats: {
        Row: { id: string; collaborateur_id: string | null; poste_id: string | null; contenu: string | null; statut: string | null; date_debut: string | null; date_fin: string | null; remuneration: number | null; devise: string | null; signature_url: string | null; created_at: string };
        Insert: { id?: string; collaborateur_id?: string | null; poste_id?: string | null; contenu?: string | null; statut?: string | null; date_debut?: string | null; date_fin?: string | null; remuneration?: number | null; devise?: string | null; signature_url?: string | null };
        Update: { collaborateur_id?: string | null; poste_id?: string | null; contenu?: string | null; statut?: string | null; date_debut?: string | null; date_fin?: string | null; remuneration?: number | null; devise?: string | null; signature_url?: string | null };
      };
      factures: {
        Row: { id: string; collaborateur_id: string | null; montant: number | null; devise: string | null; description: string | null; statut: string | null; date_emission: string | null; created_at: string };
        Insert: { id?: string; collaborateur_id?: string | null; montant?: number | null; devise?: string | null; description?: string | null; statut?: string | null; date_emission?: string | null };
        Update: { collaborateur_id?: string | null; montant?: number | null; devise?: string | null; description?: string | null; statut?: string | null; date_emission?: string | null };
      };
      frais: {
        Row: { id: string; collaborateur_id: string | null; montant: number; devise: string | null; description: string | null; categorie: string | null; justificatif_url: string | null; statut: string | null; created_at: string };
        Insert: { id?: string; collaborateur_id?: string | null; montant: number; devise?: string | null; description?: string | null; categorie?: string | null; justificatif_url?: string | null; statut?: string | null };
        Update: { collaborateur_id?: string | null; montant?: number; devise?: string | null; description?: string | null; categorie?: string | null; justificatif_url?: string | null; statut?: string | null };
      };
      rendez_vous: {
        Row: { id: string; nom: string; email: string; motif: string | null; date: string | null; heure: string | null; statut: string | null; notes: string | null; created_at: string };
        Insert: { id?: string; nom: string; email: string; motif?: string | null; date?: string | null; heure?: string | null; statut?: string | null; notes?: string | null };
        Update: { nom?: string; email?: string; motif?: string | null; date?: string | null; heure?: string | null; statut?: string | null; notes?: string | null };
      };
      crm_contacts: {
        Row: { id: string; nom: string; email: string | null; telephone: string | null; organisation: string | null; tags: string[] | null; statut: string | null; notes: string | null; created_at: string };
        Insert: { id?: string; nom: string; email?: string | null; telephone?: string | null; organisation?: string | null; tags?: string[] | null; statut?: string | null; notes?: string | null };
        Update: { nom?: string; email?: string | null; telephone?: string | null; organisation?: string | null; tags?: string[] | null; statut?: string | null; notes?: string | null };
      };
      agenda_events: {
        Row: { id: string; titre: string; description: string | null; date: string; heure_debut: string | null; heure_fin: string | null; type: string | null; recurrent: boolean | null; created_at: string };
        Insert: { id?: string; titre: string; description?: string | null; date: string; heure_debut?: string | null; heure_fin?: string | null; type?: string | null; recurrent?: boolean | null };
        Update: { titre?: string; description?: string | null; date?: string; heure_debut?: string | null; heure_fin?: string | null; type?: string | null; recurrent?: boolean | null };
      };
      taches: {
        Row: { id: string; titre: string; description: string | null; statut: string | null; priorite: string | null; date_echeance: string | null; created_at: string };
        Insert: { id?: string; titre: string; description?: string | null; statut?: string | null; priorite?: string | null; date_echeance?: string | null };
        Update: { titre?: string; description?: string | null; statut?: string | null; priorite?: string | null; date_echeance?: string | null };
      };
      demandes_acces: {
        Row: { id: string; nom: string; email: string; cours_interesse: string | null; message: string | null; statut: string | null; created_at: string };
        Insert: { id?: string; nom: string; email: string; cours_interesse?: string | null; message?: string | null; statut?: string | null };
        Update: { nom?: string; email?: string; cours_interesse?: string | null; message?: string | null; statut?: string | null };
      };
      acces_tokens: {
        Row: { id: string; email: string; token: string; cohorte: string | null; niveau: string | null; expires_at: string | null; revoked: boolean | null; created_at: string };
        Insert: { id?: string; email: string; token: string; cohorte?: string | null; niveau?: string | null; expires_at?: string | null; revoked?: boolean | null };
        Update: { email?: string; token?: string; cohorte?: string | null; niveau?: string | null; expires_at?: string | null; revoked?: boolean | null };
      };
      bilan_tokens: {
        Row: { id: string; collaborateur_id: string | null; token: string; expires_at: string | null; created_at: string };
        Insert: { id?: string; collaborateur_id?: string | null; token: string; expires_at?: string | null };
        Update: { collaborateur_id?: string | null; token?: string; expires_at?: string | null };
      };
    };
    Views: Record<string, never>;
    Functions: {
      get_bilan: {
        Args: { p_token: string };
        Returns: Json;
      };
    };
    Enums: Record<string, never>;
  };
}
