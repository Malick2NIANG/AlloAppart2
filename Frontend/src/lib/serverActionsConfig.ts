/**
 * Autorise les Server Actions (ex. déconnexion Clerk, changement de langue)
 * appelées via un lien VS Code Dev Tunnels. Next.js compare l'en-tête
 * `Origin` au `Host`/`X-Forwarded-Host` pour chaque Server Action, et
 * n'accepte un écart QUE si `Origin` figure dans `allowedOrigins` — jamais
 * `X-Forwarded-Host` (vérifié dans node_modules/next/dist/server/app-render/
 * action-handler.js : `isCsrfOriginAllowed(originHost, allowedOrigins)`).
 *
 * Constat (log serveur + repro curl) : le relais local de VS Code Dev
 * Tunnels renvoie `Origin: http://localhost:3000` (jamais le domaine
 * `devtunnels.ms`) alors que `X-Forwarded-Host` porte bien le domaine
 * public du tunnel — c'est donc `localhost:3000` qu'il faut allowlister ici,
 * pas `*.devtunnels.ms` (gardé en secours si ce comportement change).
 * `allowedDevOrigins` (next.config.ts) ne suffit pas : aucun effet sur ce
 * garde précis, ni en développement ni en production.
 *
 * Actif UNIQUEMENT quand `ALLOW_DEV_TUNNELS === 'true'` au moment du build
 * — jamais en vraie production, où la clé doit rester totalement absente.
 */
export function buildServerActionsExperimentalConfig(
  env: Record<string, string | undefined>,
): { serverActions: { allowedOrigins: string[] } } | undefined {
  if (env.ALLOW_DEV_TUNNELS !== 'true') return undefined;
  return { serverActions: { allowedOrigins: ['localhost:3000', '*.devtunnels.ms'] } };
}
