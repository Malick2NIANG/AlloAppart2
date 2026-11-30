import type { NextConfig } from 'next';
import createNextIntlPlugin from 'next-intl/plugin';
import { buildServerActionsExperimentalConfig } from './src/lib/serverActionsConfig';

const withNextIntl = createNextIntlPlugin('./src/i18n/request.ts');

const nextConfig: NextConfig = {
  devIndicators: false,
  // Build autonome (server.js minimal + deps nécessaires uniquement) —
  // requis pour une image Docker de prod légère, voir Frontend/Dockerfile.
  output: 'standalone',
  images: {
    remotePatterns: [
      { protocol: 'https', hostname: 'images.unsplash.com' },
      { protocol: 'https', hostname: 'res.cloudinary.com' },
      { protocol: 'https', hostname: 'img.clerk.com' },
      { protocol: 'https', hostname: '**.clerk.com' },
      // Manquait alors que BookingCard.tsx (et désormais AdminListingCard dans
      // espace/listings/page.tsx) l'utilisent déjà comme image de repli quand
      // une annonce n'a aucune photo — sans cette entrée, next/image rejette
      // cette URL au runtime (hostname non autorisé) dès qu'une annonce sans
      // photo apparaît, plantant le rendu de la carte.
      { protocol: 'https', hostname: 'via.placeholder.com' },
    ],
  },
};

// Mode tunnel de développement (VS Code Dev Tunnels) — uniquement en
// développement (jamais en production, où `allowedDevOrigins` est de toute
// façon ignoré par Next.js, mais on reste explicite). Permet au serveur de
// dev d'accepter les requêtes venant de https://<id>-3000.<région>.devtunnels.ms
// sans rien ajouter de permanent au tableau ci-dessus.
if (process.env.NODE_ENV === 'development') {
  nextConfig.allowedDevOrigins = [
    ...(nextConfig.allowedDevOrigins ?? []),
    '*.devtunnels.ms',
  ];
}

// Tunnel en PRODUCTION (build de recette testé via un lien devtunnels.ms) :
// `allowedDevOrigins` ci-dessus n'a aucun effet en production — Next.js
// l'ignore totalement hors développement. Les Server Actions (déconnexion
// Clerk, changement de langue...) ont leur propre garde Origin/Host,
// configurable uniquement via `experimental.serverActions.allowedOrigins`
// (détail et constat empirique du `localhost:3000` à allowlister dans
// src/lib/serverActionsConfig.ts). Actif UNIQUEMENT quand
// `ALLOW_DEV_TUNNELS=true` au moment du build — outil de recette, jamais en
// vraie production.
const serverActionsExperimental = buildServerActionsExperimentalConfig(process.env);
if (serverActionsExperimental) {
  nextConfig.experimental = serverActionsExperimental;
}

export default withNextIntl(nextConfig);
