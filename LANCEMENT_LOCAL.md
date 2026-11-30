# Lancement local d'AlloAppart (sans l'agent)

Guide pour démarrer tout le projet sur ton PC Windows, à la main. Les commandes sont pour **PowerShell**. Dossier de départ : `C:\Users\HP\Desktop\AlloAppart\AlloAppartProject\Code`.

## 0. Ce qu'il faut avoir installé

- **Docker Desktop** (lancé, icône verte)
- **Node.js** (version LTS) et **npm**
- **VS Code** (pour le tunnel, voir section 7)

## 1. Vue d'ensemble : 6 morceaux

| Morceau | Rôle | Port | Lancé par |
|---|---|---|---|
| PostgreSQL (PostGIS) | base de données | 5433 | Docker |
| Redis | cache | 6379 | Docker |
| Meilisearch | recherche d'annonces | 7700 | Docker |
| Soketi | temps réel (messages, cloche) | 6001 | Docker |
| Backend (NestJS) | API, préfixe `/api/v1` | 4000 | `npm` |
| Frontend (Next.js) | le site | 3000 | `npm` |

Ordre de démarrage : **Docker → base (migrations) → Backend → Frontend**.
Ordre d'arrêt : l'inverse.

## 2. Démarrer Docker (base, Redis, recherche, temps réel)

```powershell
cd C:\Users\HP\Desktop\AlloAppart\AlloAppartProject\Code
docker compose up -d
docker compose ps
```

Les 4 conteneurs (`allo_postgres`, `allo_redis`, `allo_meili`, `allo_soketi`) doivent être « running ». Les données restent entre deux lancements (volumes Docker).

Arrêter (les données sont gardées) : `docker compose stop`
Tout supprimer, **données comprises** : `docker compose down -v` (à éviter).

Valeurs locales par défaut (définies dans `docker-compose.yml`) :
- Postgres : utilisateur `allo`, mot de passe `allo_secret`, base `allo_appart`, **port 5433** côté PC
- Meilisearch : clé `meili_local_key`
- Soketi : app id `allo-app`, clé `allo-key`, secret `allo-secret`

## 3. Configurer le Backend (une seule fois)

Le fichier `Backend\.env` n'est **jamais** poussé sur Git. S'il n'existe pas : copier `Backend\.env.example` en `Backend\.env`, puis remplir. Les points qui comptent en local :

```
DATABASE_URL=postgresql://allo:allo_secret@localhost:5433/allo_appart
MEILISEARCH_HOST=http://localhost:7700
MEILISEARCH_MASTER_KEY=meili_local_key
SOKETI_HOST=localhost
SOKETI_PORT=6001
SOKETI_APP_ID=allo-app
SOKETI_APP_KEY=allo-key
SOKETI_APP_SECRET=allo-secret
BACKEND_URL=http://localhost:4000
FRONTEND_URL=http://localhost:3000
PORT=4000
NODE_ENV=development
```

Attention : l'exemple du dépôt indique le port `5432` ; avec notre Docker c'est **5433**.

Les autres clés (Clerk, Cloudinary, PayDunya, SMTP, Twilio, `BOOKING_VERIFICATION_SECRET`, VAPID pour les notifications push) sont à garder telles qu'elles sont dans ton `Backend\.env` actuel. Ne les affiche pas, ne les envoie à personne.

## 4. Préparer la base et lancer le Backend

```powershell
cd C:\Users\HP\Desktop\AlloAppart\AlloAppartProject\Code\Backend
npm install                      # première fois, ou après un changement de dépendances
npx prisma generate              # génère le client Prisma
npx prisma migrate deploy        # applique les migrations (à refaire après un git pull qui en ajoute)
npm run seed                     # OPTIONNEL : données de départ (à ne lancer qu'une fois sur une base vide)
npm run start:dev                # lance l'API en mode « watch » (recharge à chaque modif)
```

Quand tu vois `Nest application successfully started`, l'API répond :
`http://localhost:4000/api/v1/listings?limit=1` doit afficher du JSON.

Autres commandes utiles :
- `npm run build` puis `npm run start:prod` : mode production (`node dist/main`)
- `npm test` : tests Jest
- `npm run lint` : vérifie (et corrige) le style

Recherche vide après un redémarrage de Meilisearch ? Il faut ré-indexer les annonces : route `POST /api/v1/search/reindex` (réservée à un admin connecté).

## 5. Configurer et lancer le Frontend

Fichier `Frontend\.env.local` (jamais poussé sur Git). Variables attendues (les noms seulement ; garde tes valeurs actuelles) :

```
NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY=...
CLERK_SECRET_KEY=...
NEXT_PUBLIC_API_URL=http://localhost:4000/api/v1
NEXT_PUBLIC_APP_URL=http://localhost:3000
NEXT_PUBLIC_SOKETI_APP_KEY=allo-key
NEXT_PUBLIC_SOKETI_HOST=localhost
NEXT_PUBLIC_SOKETI_PORT=6001
REVALIDATE_SECRET=...
```

### Mode développement (le plus simple)

```powershell
cd C:\Users\HP\Desktop\AlloAppart\AlloAppartProject\Code\Frontend
npm install                      # première fois, ou après un changement de dépendances
npm run dev
```

Ouvre `http://localhost:3000`. Chaque modification de code se voit tout de suite.

### Mode production local (comme sur le tunnel de recette)

Le projet est configuré en `output: 'standalone'`. Il faut copier deux dossiers dans le build avant de lancer :

```powershell
cd C:\Users\HP\Desktop\AlloAppart\AlloAppartProject\Code\Frontend
npm run build
Copy-Item -Recurse -Force public .next\standalone\public
Copy-Item -Force .next\sw-build\sw.js .next\standalone\public\sw.js
New-Item -ItemType Directory -Force .next\standalone\.next | Out-Null
Copy-Item -Recurse -Force .next\static .next\standalone\.next\static
$env:PORT = "3000"
node .next\standalone\server.js
```

Les variables `NEXT_PUBLIC_*` sont **gravées au moment du build** : si tu les changes, refais `npm run build`.

La 2e ligne (`sw-build\sw.js`) remplace le service worker copié par une
version où le nom du cache contient l'identifiant du build (généré
automatiquement par `npm run build`, voir `scripts/inject-sw-build-id.mjs`) :
sans elle, les anciens chunks `/_next/static/*` ne sont jamais nettoyés
d'un build à l'autre.

Tests et contrôles : `npm test` (Vitest), `npm run lint`, `npx tsc --noEmit`.

## 6. Contrôle rapide : tout marche ?

1. `http://localhost:3000` : la page d'accueil s'affiche.
2. `http://localhost:3000/listings` : des annonces apparaissent.
3. `http://localhost:4000/api/v1/listings?limit=1` : du JSON.
4. Connecte-toi : la cloche et les favoris se chargent.

## 7. Tunnel (tester depuis un téléphone ou un autre appareil)

1. Dans `Backend\.env`, ajoute `ALLOW_DEV_TUNNELS=true`, puis relance le backend.
2. Dans VS Code, onglet **Ports**, transfère les ports **3000, 4000 et 6001** et mets chacun en visibilité **Public** (clic droit → Port Visibility → Public). Tous les trois doivent être dans le **même tunnel** (même identifiant `xxxxxxxx` dans `xxxxxxxx-3000…`, `xxxxxxxx-4000…`, `xxxxxxxx-6001…`).
3. Ouvre le lien du port 3000. Le front détecte tout seul qu'il est sur un tunnel et appelle `…-4000…` pour l'API et `…-6001…` pour le temps réel : **pas besoin de changer `.env.local`**.
4. À la première visite de chaque lien tunnel, Microsoft affiche un avertissement : clique « Continuer » (une fois par port).
5. Test de contrôle : `https://<id>-4000.<région>.devtunnels.ms/api/v1/listings?limit=1` doit afficher du JSON, pas une page blanche. Page blanche = le port 4000 n'est pas transféré ou pas Public.

`Frontend\next.config.ts` contient une ligne `allowedDevOrigins` pour les tunnels : **temporaire, ne jamais la pousser** sur Git.

Pour tester un **build de production** (section 5, « Mode production local ») via le tunnel, le Frontend doit en plus être buildé avec `ALLOW_DEV_TUNNELS=true` (sinon la déconnexion et le changement de langue échouent derrière le tunnel, erreur « Invalid Server Actions request ») :

```powershell
cd C:\Users\HP\Desktop\AlloAppart\AlloAppartProject\Code\Frontend
$env:ALLOW_DEV_TUNNELS="true"; npm run build
```

**Ne fais jamais ça pour un vrai déploiement** : cette variable ouvre les Server Actions à n'importe quel lien `*.devtunnels.ms`, uniquement utile pour une recette de test derrière un tunnel.

## 8. Problèmes fréquents

| Symptôme | Cause probable | Quoi faire |
|---|---|---|
| `docker compose` échoue | Docker Desktop pas lancé | Lancer Docker Desktop, attendre l'icône verte |
| Backend : « can't reach database » | Mauvais port ou Docker arrêté | `DATABASE_URL` en **5433** ; `docker compose ps` |
| Backend : erreur Prisma « client not generated » | Client pas généré | `npx prisma generate` |
| Backend : « migration pending » / table manquante | Migrations pas appliquées | `npx prisma migrate deploy` |
| Port 3000 ou 4000 déjà utilisé | Ancien processus encore actif | `netstat -ano \| findstr :3000` puis `taskkill /PID <numéro> /F` |
| Annonces absentes de la recherche | Meilisearch vide | Ré-indexer (section 4) |
| Favoris / messages « Impossible de charger » via tunnel | Port 4000 pas public | Section 7, étape 2 et 5 |
| Erreur CORS via tunnel | `ALLOW_DEV_TUNNELS` absent | Section 7, étape 1, relancer le backend |
| Messages en temps réel muets | Soketi arrêté ou port 6001 pas public | `docker compose ps` ; section 7 |
| Changement d'une variable `NEXT_PUBLIC_*` sans effet | Gravée au build | Mode prod : refaire `npm run build` ; mode dev : relancer `npm run dev` |

## 9. Règles à ne jamais oublier

- Ne jamais pousser `Backend\.env`, `Frontend\.env.local`, la ligne `allowedDevOrigins` de `next.config.ts`, les captures, rapports et scripts temporaires.
- Ne jamais afficher ni envoyer les clés (Clerk, Cloudinary, PayDunya, VAPID…).
- Avant la production : appliquer `npx prisma migrate deploy` sur la vraie base, renseigner les clés VAPID, servir en HTTPS, nettoyer les comptes et annonces de test (voir `TODO_PRODUCTION.md`).
