// config.js — Configuration unifiée Supabase & Stripe pour Léoparle
// Partage le MÊME projet Supabase et le MÊME abonnement « Pass Éducatif Pro »
// que CaméléMots (Lecture par syllabes) et Calculosore.
(function (global) {
  'use strict';

  const CONFIG = {
    SUPABASE_URL: 'https://mpolvlyenxmxazkjrhlu.supabase.co',
    SUPABASE_ANON_KEY: 'sb_publishable_6eNww4iNxFAnjYL2hXmzFg_c4NISJL0',

    // Nom de l'abonnement partagé entre toutes vos applications éducatives
    SUITE_NAME: 'Pass Éducatif Pro',

    // URL publique de Léoparle Web (utilisée pour le retour Stripe Checkout / Portail Client sur mobile)
    APP_PUBLIC_URL: 'https://leoparle.faunedamental.fr/',

    // Schéma de redirection OAuth2 (Google / Magic Link) sur mobile Capacitor
    OAUTH_REDIRECTS: {
      mobile: 'fr.faunedamental.leoparle://auth-callback'
    },

    // Libellés tarifaires affichés (les vrais tarifs sont configurés dans Stripe)
    PRICING: {
      monthlyLabel: '2,95 € / mois',
      yearlyLabel: '29,95 € / an',
      yearlySavings: 'Économisez 15 %'
    },

    // Durée de grâce hors-ligne (en jours) pour les abonnés Pro sans connexion en classe
    OFFLINE_GRACE_DAYS: 7,

    isConfigured() {
      return (
        Boolean(this.SUPABASE_URL) &&
        Boolean(this.SUPABASE_ANON_KEY) &&
        !this.SUPABASE_URL.includes('VOTRE-PROJET') &&
        !this.SUPABASE_ANON_KEY.includes('VOTRE_CLE')
      );
    }
  };

  global.Leoparle = global.Leoparle || {};
  global.Leoparle.config = CONFIG;
})(window);
