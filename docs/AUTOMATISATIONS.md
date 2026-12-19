# Plan d'automatisation KriL (Phase 6)

Contrainte : 100 % gratuit (Firebase Spark = pas de Cloud Functions). Les scénarios sont donc
prototypés dans l'application (panneau **Admin → Indicateurs → Automatisations**) et documentés
avec leur déploiement gratuit (n8n / Make / GitHub Actions).

| # | Automatisation | Déclencheur | Action / gain | État |
|---|---|---|---|---|
| 1 | Alerte stock faible | Annonce dont `availableUnits` ≤ 1 | Liste d'alerte pour réapprovisionner / contacter le propriétaire. Code : `detectLowStock` (`src/lib/automations.ts`) | Prototype dans l'app |
| 2 | Confirmation client | Nouvelle réservation / changement de statut | E-mail récapitulatif (référence, montant, dates) via Resend, `api/notify.ts` (`booking_created`, `booking_status`) | En production |
| 3 | Détection d'anomalie | Montant ≥ 5000 MAD, réservation de nuit, 3 demandes en 24 h, demande en attente > 24 h | Candidats « À vérifier » + alerte admin. Code : `detectAnomalies` | Prototype dans l'app |
| 4 | Rédaction d'annonce par IA | Le propriétaire décrit son matériel à l'assistant | Titre, description et specs FR + Darija + prix conseillé (médiane du marché) : outil `draft_listing` | En production (assistant) |
| 5 | Rapport hebdomadaire | Chaque lundi 8 h | Synthèse (réservations, panier moyen, top 3 matériels, alertes). Code : `buildWeeklyReport` | Prototype (bouton « Copier ») |

## Planifier gratuitement (sans Cloud Functions)
- **n8n (auto-hébergé) ou Make (plan gratuit)** : déclencheur *Schedule* (lundi 8 h) → lecture Firestore via
  l'API REST avec un compte de service en lecture seule → même calcul que `buildWeeklyReport` → nœud
  *Gmail / Resend*.
- **GitHub Actions** : workflow `on: schedule: cron: '0 7 * * 1'` qui exécute un script Node (même fonctions) ;
  les secrets restent dans *Settings → Secrets*.
- **Firebase Cloud Functions** : possible uniquement avec le plan Blaze (carte bancaire), donc non retenu.

## Limites et recul critique sur l'IA (pour la soutenance)
- L'IA génère vite une base solide, mais le code doit être relu : règles de sécurité Firestore, cas limites de
  dates, concurrence entre écritures (bug d'inscription trouvé en test) ne sont pas fiables sans tests.
- Gemini gratuit : quota limité, données potentiellement utilisées pour améliorer les produits → aucune donnée
  personnelle (téléphone, CIN, e-mail) n'est envoyée au modèle.
- Les réponses de l'assistant peuvent être fausses : les prix et disponibilités viennent d'outils déterministes
  côté serveur, pas du modèle ; l'ajout au panier demande une confirmation de l'utilisateur.
- SEO : l'application est une SPA (JSON-LD et balises injectés côté client). Google exécute le JavaScript, mais un
  pré-rendu serait plus fiable à grande échelle.
- Paiement : simulation (carte de démonstration) ; un vrai paiement exigerait un prestataire agréé.
