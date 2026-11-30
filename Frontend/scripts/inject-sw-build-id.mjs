// Exécuté automatiquement après `next build` (postbuild, package.json).
// Lit le BUILD_ID que Next.js vient d'écrire dans .next/BUILD_ID et produit
// une copie de public/sw.js avec ce BUILD_ID injecté dans CACHE_VERSION,
// écrite dans .next/sw-build/sw.js — jamais dans public/sw.js lui-même (qui
// reste intact et suivi par Git). C'est ce qui fait varier le nom du cache
// (STATIC_CACHE) à chaque build : sans ça, le nettoyage fait par le service
// worker à l'activation (cf. public/sw.js) ne se déclenche jamais, et les
// chunks /_next/static/* d'anciens builds restent en cache indéfiniment.
//
// Mode production locale (LANCEMENT_LOCAL.md, section 5) : copier le
// résultat (.next/sw-build/sw.js) par-dessus .next/standalone/public/sw.js
// après avoir copié public/ dans le standalone.
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const CACHE_VERSION_RE = /const CACHE_VERSION = '[^']*';/;

/**
 * Fonction pure, testable sans accès au système de fichiers.
 * @param {string} swSource contenu de public/sw.js
 * @param {string} buildId .next/BUILD_ID (déjà « trim »)
 * @returns {string} contenu avec CACHE_VERSION remplacé
 */
export function injectBuildId(swSource, buildId) {
  return swSource.replace(CACHE_VERSION_RE, `const CACHE_VERSION = 'alloappart-${buildId}';`);
}

function run() {
  const __dirname = dirname(fileURLToPath(import.meta.url));
  const root = join(__dirname, '..');
  const buildIdPath = join(root, '.next', 'BUILD_ID');
  const swPath = join(root, 'public', 'sw.js');
  const outDir = join(root, '.next', 'sw-build');

  if (!existsSync(buildIdPath) || !existsSync(swPath)) {
    // `next build` incomplet/absent (ex. appelé hors contexte) — ne bloque
    // pas le build pour autant, ce script n'est qu'un à-côté.
    return;
  }

  const buildId = readFileSync(buildIdPath, 'utf8').trim();
  const swSource = readFileSync(swPath, 'utf8');
  const updated = injectBuildId(swSource, buildId);

  if (updated === swSource) {
    console.warn('[inject-sw-build-id] CACHE_VERSION introuvable dans public/sw.js — rien injecté.');
    return;
  }

  mkdirSync(outDir, { recursive: true });
  writeFileSync(join(outDir, 'sw.js'), updated);
  console.log(`[inject-sw-build-id] .next/sw-build/sw.js généré (build ${buildId}).`);
}

run();
