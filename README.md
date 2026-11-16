# 40K Team Pairing Assistant

Application web qui remplace le classeur Excel utilisé par l'équipe pour préparer ses
estimés et assister le coach pendant le pairing d'un tournoi Warhammer 40 000 par équipes.

**C'est un assistant, pas un moteur d'optimisation.** L'outil restitue les données saisies
et les conséquences mécaniques de chaque choix. Il ne recommande jamais un pairing, un
défenseur, un attaquant ni un refus. Le coach reste seul responsable des décisions.

- Cahier des charges : [cahier_des_charges_pairing_40k.md](cahier_des_charges_pairing_40k.md)
- Plan d'implémentation : [PLAN.md](PLAN.md)
- Protocole de pairing : [docs/protocole-pairing.md](docs/protocole-pairing.md)

## Stack

Next.js 16 (App Router) · TypeScript · React 19 · Bootstrap 5 · Supabase (PostgreSQL, Auth,
Realtime) · Vitest · Playwright · déploiement Vercel.

## Installation

```bash
npm install
cp .env.example .env.local   # puis renseigner les valeurs
npm run dev
```

L'application démarre sur http://localhost:3000.

> Node 22 est requis (voir `.nvmrc`). `@supabase/supabase-js` déprécie les versions
> antérieures, et son client Realtime a besoin du `WebSocket` global apparu en Node 22.

## Variables d'environnement

| Variable | Rôle |
|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` | URL du projet Supabase |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Clé publique, exposée au navigateur |
| `SUPABASE_SERVICE_ROLE_KEY` | Clé serveur, jamais exposée. Migrations et seed uniquement. |

`.env` et `.env.local` ne doivent jamais être commités. Voir [.env.example](.env.example).

## Supabase

Un projet Supabase hébergé est nécessaire : le CLI local repose sur Docker, exclu par le
cahier des charges. Le plan gratuit suffit pour une équipe.

> Sur le plan gratuit, un projet est mis en pause après environ une semaine sans activité.
> Penser à le réveiller depuis le dashboard la veille d'un tournoi.

### Appliquer les migrations

Les migrations SQL vivent dans `supabase/migrations/`, numérotées et à appliquer dans
l'ordre. Le plus simple, sans installer d'outil : dashboard Supabase → **SQL Editor** →
coller le contenu du fichier → **Run**.

### Créer un compte

Les comptes ne s'auto-créent pas : c'est l'administrateur qui les ouvre, depuis le
dashboard Supabase → **Authentication** → **Add user**. Tout compte créé reçoit
automatiquement le rôle `PLAYER`.

### Attribuer un rôle

```bash
node scripts/set-role.mjs morgan@example.com COACH
```

Le script utilise `SUPABASE_SECRET_KEY` et contourne la RLS : c'est un outil
d'administration, jamais un chemin applicatif.

### Jeu de démonstration

```bash
npm run seed
```

Crée un tournoi complet et fictif (§53) : deux équipes de 6, listes adverses, règles
d'armée et de détachement, notes du coach, une ronde et une matrice d'estimés remplie. Le
script est rejouable — il remplace le tournoi portant le même nom et ne touche à rien
d'autre.

Pour recetter la saisie côté joueur, il faut un compte rattaché à une fiche : sans ce
lien, un joueur connecté ne voit rien du tournoi.

```bash
node scripts/seed.mjs --name "Recette joueur" --player joueur@example.com
```

Le compte est rattaché à la première fiche de l'équipe et **ses estimés sont laissés
vides** — c'est lui qui va les saisir. Ceux des autres joueurs sont remplis, la matrice du
coach reste donc réaliste.

| Option | Rôle |
|---|---|
| `--coach <email>` | Propriétaire du tournoi (par défaut : le premier COACH trouvé) |
| `--player <email>` | Compte rattaché à une fiche joueur |
| `--name "<nom>"` | Nom du tournoi (par défaut : `Tournoi de démonstration`) |

### Import du classeur Excel

```bash
npm run import:xlsx -- "Retour L3 - 40k.xlsx"
```

Charge le classeur de l'équipe : joueurs, équipes adverses rencontrées, listes, rondes
matrice d'estimés, et le déroulé du pairing pour les rondes dont la
feuille est complète.

Le script est rejouable : il remplace le tournoi portant le même nom (`Retour L3` par
défaut, modifiable via `IMPORT_TOURNAMENT_NAME`) et ne touche à rien d'autre.

Il **transcrit** le classeur, il ne déduit rien : les matchs sont lus tels qu'ils sont
inscrits dans le bloc « Résumé Ronde », et une feuille incomplète voit son pairing ignoré
plutôt que reconstitué. Le lecteur XLSX est écrit à la main dans `scripts/lib/xlsx.mjs`,
sans dépendance.

### Jeu de bêta-test

```bash
npm run beta:dataset            # affiche ce qui serait supprimé, ne modifie rien
npm run beta:dataset -- --yes   # remplace toutes les données
```

Construit trois tournois **uniquement à partir du classeur**, un par moment du cycle de vie,
pour qu'un coach et un joueur puissent tout tester :

| Tournoi | Contenu | État |
|---|---|---|
| Retour L3 | rondes 1, 2 et 5 : estimés, pairing et matchs du classeur | verrouillé, consultation seule |
| Bêta — pairing en cours | ronde 4 : estimés complets | pairing à jouer par le coach |
| Bêta — saisie initiale | rondes 1 et 2 ; la troisième équipe reste à saisir | estimés ouverts |

Le compte joueur est rattaché au même joueur dans les trois tournois. Dans le tournoi en
saisie, sa liste et ses estimés sont vides ; ceux de ses coéquipiers sont remplis.

**Destructif** : avec `--yes`, le script efface *tous* les tournois et le référentiel de
règles d'armée. Les comptes sont conservés. Comptes et joueur visés se changent via
`BETA_COACH_EMAIL`, `BETA_PLAYER_EMAIL` et `BETA_PLAYER_NAME`.

### Dispositions des listes V10

```bash
npm run dispositions:random            # affiche le tirage, ne modifie rien
npm run dispositions:random -- --yes   # enregistre le tirage
```

Les listes du classeur datent de la V10 et n'ont pas de disposition : aucune mission
primaire ne s'affiche sans elle. Le script en tire une au hasard pour chaque liste qui n'en
a pas, de sorte que chaque équipe — la nôtre comme les adverses — aligne au moins une
liste de chaque disposition (une équipe de 6 a donc un doublon). Une disposition déjà
saisie est conservée. `npm run beta:dataset` applique le même tirage à la création.

### Liens Wahapedia

```bash
npm run wahapedia:sync              # 11e édition (wh40k11ed)
npm run wahapedia:sync -- wh40k12ed # autre édition
```

Les fiches de liste proposent des liens vers [Wahapedia](https://wahapedia.ru) : page de
la faction, détachement, et chaque ligne de liste reconnue comme une unité. Le script
télécharge les exports CSV publiés par le site (page « Data Export ») et en garde les noms
et adresses dans `lib/wahapedia/index.json`, versionné. Le bloc « Mission primaire » de la
saisie des estimés renvoie à la carte de chaque mission et aux trois layouts de table
(A, B, C) de la paire de dispositions, relevés dans la page du pack Warhammer Teams
(`lib/wahapedia/layouts.json`). Aucun texte de règle n'est copié
et l'application n'appelle jamais Wahapedia à l'exécution. À relancer à chaque sortie de
codex ou de nouvelle édition.

## Commandes

```bash
npm run dev       # serveur de développement
npm run lint      # ESLint, dont la règle qui interdit toute recommandation stratégique
npm test          # tests unitaires Vitest
npm run test:e2e  # parcours de bout en bout Playwright
npm run build     # build de production
npm run seed      # jeu de données de démonstration
npm run import:xlsx -- <fichier.xlsx>   # import du classeur de l'équipe
npm run beta:dataset -- --yes           # jeu de bêta-test (destructif)
npm run wahapedia:sync                  # index des liens Wahapedia
```

### Tests de bout en bout

Ils tournent contre le projet Supabase réel, sur le jeu de données du seed : le cahier des
charges exclut Docker, donc pas de base jetable locale.

> **Ne pas les lancer contre une base ouverte à des bêta-testeurs.** Ils écrivent dans la
> base qu'ils visent et supposent le tournoi de démonstration du seed. Il faut un projet
> Supabase dédié — voir *Environnements Supabase*.

```bash
npm run seed
npm run test:e2e
```

Les identifiants des comptes de recette se renseignent dans `.env.local`
(`E2E_COACH_EMAIL`, `E2E_COACH_PASSWORD`, `E2E_PLAYER_EMAIL`, `E2E_PLAYER_PASSWORD`).

Playwright pilote par défaut le **Chrome installé sur la machine** plutôt que son propre
binaire : `playwright install` passe par `cdn.playwright.dev`, que certains réseaux
d'entreprise bloquent. Pour revenir au navigateur embarqué :

```bash
npx playwright install chromium
E2E_BROWSER_CHANNEL= npm run test:e2e
```

## Structure

```
app/          routes App Router
components/   composants React, dont le design system minimal
lib/          métier — pairing, estimés, rondes, validation, accès Supabase
types/        types du domaine
tests/        tests unitaires Vitest
e2e/          parcours Playwright
scripts/      outils d'administration (rôles, seed)
supabase/     migrations SQL
docs/         protocole de pairing et décisions
```

Le moteur de pairing (`lib/pairing/`) est volontairement indépendant de React et de
Supabase : il prend un état et une action, et retourne un nouvel état. Une règle ESLint
dédiée interdit dans ce module et dans l'UI de pairing tout identifiant évoquant une
recommandation (`best`, `recommend`, `optimal`, `suggest`, `ranking`…).

## Déploiement

Cible imposée par le cahier des charges : **GitHub → Vercel → Next.js → Supabase**.

L'application est entièrement dynamique — Server Actions, `proxy.ts`, sessions Supabase —
donc aucune des routes n'est statique. Un hébergement de fichiers statiques
(GitHub Pages, GitLab Pages, un bucket S3) ne peut pas la servir : il faut un
hébergeur qui exécute Node.

### Mise en place sur Vercel

1. *Add New… → Project*, importer le dépôt. Vercel détecte Next.js seul : ni commande de
   build ni répertoire de sortie à renseigner.
2. Renseigner dans *Settings → Environment Variables* les deux seules variables dont
   l'application déployée a besoin :

   | Variable | |
   |---|---|
   | `NEXT_PUBLIC_SUPABASE_URL` | URL du projet Supabase |
   | `NEXT_PUBLIC_SUPABASE_ANON_KEY` | clé publiable |

   `SUPABASE_SECRET_KEY` **n'a pas sa place sur l'hébergeur** : aucune page ni Server
   Action ne l'utilise. Seuls les scripts d'administration lancés depuis un poste la
   lisent, dans `.env.local`. Ne l'ajouter que si un futur besoin serveur l'exige.
3. La branche de production est `main`. Chaque push y déclenche un déploiement, chaque
   Pull Request obtient sa *preview*.

Node 22 est repris de `engines.node` dans `package.json` ; il n'y a rien à configurer.

> **Aucune clé secrète ne doit être préfixée `NEXT_PUBLIC_`.** Next remplace les
> `process.env.NEXT_PUBLIC_*` à la compilation : la valeur se retrouverait dans le bundle
> servi au navigateur — et, pour la clé secrète, avec elle le droit de tout lire et tout
> écrire, RLS contournée.

Le déploiement vise le même projet Supabase que le développement tant qu'un second projet
n'a pas été créé. Voir *Environnements Supabase* ci-dessous.

### Environnements Supabase

Un projet Supabase = une base ; il n'existe pas de bascule d'environnement interne. Séparer
développement et production demande **deux projets** — le plan gratuit en autorise deux
actifs. À prévoir le jour où l'équipe s'en sert en tournoi, avec deux conséquences :

- les comptes sont propres à chaque projet : il faut recréer les utilisateurs et rejouer
  `set-role` sur le projet de production ;
- un projet gratuit est **mis en pause après une semaine sans activité**, et se réveille à
  la main depuis le tableau de bord Supabase. Pour un outil utilisé quelques week-ends par
  an, c'est l'argument principal en faveur d'un plan payant sur la production.

### Intégration continue

La CI (`.github/workflows/ci.yml`) exécute `lint`, `test` et `build` sur chaque Pull
Request, avec des valeurs Supabase factices : le build ne doit dépendre d'aucun projet réel.
Les tests Playwright ne tournent pas à chaque PR — ils exigent un projet Supabase et
coûtent bien plus cher.
