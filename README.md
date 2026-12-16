# Nash Présence

Application web de gestion des présences pour un établissement scolaire : **élèves**, **personnel & enseignants** et **participants aux formations**. Elle réunit le pointage quotidien, la consultation des listes et un tableau de bord statistique dans une interface moderne, claire et responsive.

---

## Sommaire

- [Aperçu des fonctionnalités](#aperçu-des-fonctionnalités)
- [Rôles et permissions](#rôles-et-permissions)
- [Règles métier](#règles-métier)
- [Pile technique](#pile-technique)
- [Prérequis](#prérequis)
- [Installation](#installation)
- [Comptes de démonstration](#comptes-de-démonstration)
- [Scripts disponibles](#scripts-disponibles)
- [Structure du projet](#structure-du-projet)
- [API](#api)
- [Base de données](#base-de-données)
- [Mise en production](#mise-en-production)
- [Dépannage](#dépannage)
- [Sécurité](#sécurité)

---

## Aperçu des fonctionnalités

- **Authentification** par e-mail et mot de passe (session JWT de 12 h), avec déconnexion et protection des routes.
- **Tableau de bord** : taux de présence global et par population, évolution sur les 7 derniers jours ouvrés, répartition des statuts du jour (présent, retard, absent, excusé), présences par classe, suivi des formations et activité récente.
- **Pointage des présences** pour les trois populations :
  - choix de la date (navigation jour précédent / jour suivant, retour à aujourd'hui) ;
  - filtrage par classe, département ou formation, recherche par nom ou matricule ;
  - filtre « Non marqués » et action « Tout marquer présent » ;
  - statuts **Présent**, **Retard**, **Absent**, **Excusé** et note libre ;
  - enregistrement groupé des modifications en attente (barre d'action flottante), annulation possible.
- **Gestion complète (CRUD)** : élèves, personnel, participants aux formations, classes, formations et comptes utilisateurs.
- **Matricules générés automatiquement** (`ELV-AAAA-NNN`, `PRS-AAAA-NNN`, `PAR-AAAA-NNN`), saisie manuelle possible.
- **Recherche, filtres et pagination** sur les listes ; taux de présence sur 30 jours pour chaque personne.
- **Retour utilisateur** soigné : notifications (toasts), modales, états vides, confirmations avant suppression, messages d'erreur en français.
- **Design responsive** : barre latérale en tiroir sur mobile et tablette, tableaux à défilement horizontal maîtrisé, formulaires adaptés aux petits écrans.

## Rôles et permissions

| Action | Administrateur | Utilisateur |
| --- | :---: | :---: |
| Consulter le tableau de bord et les listes | Oui | Oui |
| Pointer et enregistrer les présences | Oui | Oui |
| Créer, modifier, supprimer élèves, personnel, participants, classes, formations | Oui | Non |
| Gérer les comptes utilisateurs (page « Utilisateurs ») | Oui | Non (redirigé vers le tableau de bord) |

Les contrôles sont appliqués côté interface **et** côté API (`requireAuth`, `requireAdmin`).

## Règles métier

- **Taux de présence** = (présents + retards) / personnes effectivement pointées. Les personnes non marquées sont comptées à part et n'entrent pas dans le taux.
- **Un seul enregistrement par personne et par jour** : une nouvelle saisie pour la même date met à jour l'existant.
- **Suppression d'une personne** (élève, personnel, participant) : ses présences sont supprimées dans la même transaction.
- **Suppression d'une classe ou d'une formation non vide** : refusée avec un message explicite (des élèves y sont rattachés ou des participants y sont inscrits).
- **Protection du compte connecté** : un administrateur ne peut ni supprimer son propre compte, ni le désactiver, ni modifier son propre rôle.
- **Compte désactivé** : la connexion est refusée et les jetons existants ne sont plus acceptés.
- **E-mails uniques** pour les comptes utilisateurs ; les doublons sont signalés dans le formulaire.

## Pile technique

| Couche | Technologies |
| --- | --- |
| Interface | React 18, Vite 5, React Router 6, Lucide Icons, CSS sur mesure |
| API | Node.js, Express 4, JWT (`jsonwebtoken`), `bcryptjs`, `mysql2/promise`, `cors`, `dotenv` |
| Base de données | MySQL / MariaDB (`nash_presence`) |
| Typographie | Sora et Manrope (Google Fonts, avec polices de secours système) |

## Prérequis

- **Node.js 18 ou supérieur** (testé avec Node 22) et npm.
- **MySQL 5.7+ / 8** (ou MariaDB récent), démarré et accessible. Sous Windows avec XAMPP, démarrez MySQL depuis le panneau de contrôle.
- Un utilisateur MySQL disposant des droits de création de base et de tables (par défaut `root` sans mot de passe, à adapter dans `server/.env`).

## Installation

1. **Installer les dépendances** (déjà présentes dans ce livrable ; à refaire uniquement si `node_modules` est absent) :

   ```bash
   npm run install:all
   ```

   Cette commande exécute `npm install` à la racine, dans `server/` et dans `client/`.

2. **Configurer l'environnement du serveur** : le fichier `server/.env` est fourni pour un usage local. Pour le recréer, copiez `server/.env.example` puis adaptez les valeurs :

   ```ini
   PORT=5000
   DB_HOST=127.0.0.1
   DB_PORT=3306
   DB_USER=root
   DB_PASSWORD=
   DB_NAME=nash_presence
   JWT_SECRET=change-me-in-production
   CLIENT_ORIGIN=http://localhost:5173
   ```

3. **Initialiser la base de données** (MySQL démarré) :

   ```bash
   npm run db:setup
   ```

   Le script crée la base `nash_presence`, les tables et un jeu de démonstration : 6 classes, 30 élèves, 10 membres du personnel, 5 formations, 16 participants, l'historique de présence des 7 derniers jours ouvrés et les comptes de démonstration.

   > ⚠️ **Attention** : `npm run db:setup` réinitialise entièrement les tables de l'application. Toutes les données existantes dans `nash_presence` sont effacées.

4. **Lancer l'application en développement** :

   ```bash
   npm run dev
   ```

   - Interface : <http://localhost:5173>
   - API : <http://localhost:5000> (test de santé : <http://localhost:5000/api/health>)

   Le script `scripts/dev.mjs` démarre l'API (avec rechargement automatique de Node) et le serveur Vite, puis arrête les deux si l'un s'interrompt (`Ctrl+C` pour tout stopper).

## Comptes de démonstration

| Rôle | E-mail | Mot de passe | Nom affiché |
| --- | --- | --- | --- |
| Administrateur | `admin@emit.mg` | `Admin@123` | Administrateur EMIT |
| Utilisateur | `agent@emit.mg` | `Agent@123` | Mihary Rakoto |

La page de connexion propose deux boutons « Comptes de démonstration » qui pré-remplissent les identifiants.

## Scripts disponibles

Depuis la racine du projet :

| Commande | Description |
| --- | --- |
| `npm run dev` | Démarre l'API et l'interface en mode développement (ports 5000 et 5173). |
| `npm run db:setup` | Crée/réinitialise la base et insère les données de démonstration. |
| `npm run build` | Construit l'interface de production dans `client/dist`. |
| `npm start` | Démarre l'API seule ; en présence de `client/dist`, Express sert aussi l'interface. |
| `npm run dev:server` | Démarre uniquement l'API (`node --watch`). |
| `npm run dev:client` | Démarre uniquement le serveur Vite. |
| `npm run install:all` | Installe les dépendances de la racine, du serveur et du client. |

## Structure du projet

```text
Projet Nash/
├─ package.json              # Scripts racine (dev, db:setup, build, start…)
├─ scripts/
│  └─ dev.mjs                # Lanceur simultané API + Vite (sans dépendance externe)
├─ server/
│  ├─ .env / .env.example    # Configuration du serveur
│  ├─ package.json
│  └─ src/
│     ├─ index.js            # Point d'entrée Express (API, sécurité, service du build client)
│     ├─ config/db.js        # Pool MySQL (mysql2/promise)
│     ├─ middleware/auth.js  # Vérification JWT, requireAuth, requireAdmin
│     ├─ routes/             # auth, dashboard, meta, attendance, students, staff, trainees,
│     │                      # classes, formations, users
│     ├─ utils/              # dates, erreurs SQL, réponses HTTP, matricules, validation
│     └─ db/
│        ├─ schema.sql       # Schéma des tables
│        └─ seed.js          # Création + jeu de données de démonstration
└─ client/
   ├─ index.html
   ├─ vite.config.js         # Proxy /api → http://localhost:5000
   └─ src/
      ├─ main.jsx, App.jsx   # Point d'entrée et routes (dont routes administrateur)
      ├─ index.css           # Design system et responsive
      ├─ api/client.js       # Client HTTP (jeton Bearer, gestion des erreurs)
      ├─ context/            # AuthContext, MetaContext, ToastContext
      ├─ components/         # Layout, Modal, ConfirmDialog, graphiques SVG, pagination…
      ├─ pages/              # Login, Dashboard, Attendance, Students, Staff, Trainees,
      │                      # Classes, Formations, Users, NotFound
      └─ utils/              # Formatage, pagination
```

## API

Toutes les routes sont préfixées par `/api`. Les réponses d'erreur sont au format `{ "message": "…" }` en français.

| Méthode | Route | Accès | Rôle |
| --- | --- | --- | --- |
| `GET` | `/api/health` | Public | État de l'API |
| `POST` | `/api/auth/login` | Public (limité) | Connexion, renvoie un jeton JWT |
| `GET` | `/api/auth/me` | Authentifié | Profil de l'utilisateur connecté |
| `GET` | `/api/dashboard` | Authentifié | Statistiques du tableau de bord |
| `GET` | `/api/meta` | Authentifié | Classes, formations, départements, fonctions et années scolaires |
| `GET` | `/api/attendance/roster` | Authentifié | Liste des personnes à pointer pour une date et un groupe |
| `POST` | `/api/attendance/bulk` | Authentifié | Enregistrement groupé des présences |
| `GET` | `/api/attendance/history` | Authentifié | Historique des présences |
| `GET` | `/api/{students,staff,trainees,classes,formations,users}` | Authentifié | Listes avec recherche et filtres (pagination côté interface) |
| `POST` / `PUT` / `DELETE` | `/api/{students,staff,trainees,classes,formations,users}[/:id]` | Administrateur | Création, modification, suppression |

## Base de données

Tables principales (schéma complet dans `server/src/db/schema.sql`) :

- `users` : comptes de connexion (`admin` ou `user`, actif/inactif).
- `classes` : classes de l'établissement (nom, niveau, année scolaire).
- `formations` : formations pour les participants (intitulé, formateur, dates, statut).
- `students`, `staff`, `trainees` : personnes suivies, avec matricule unique et rattachement à une classe ou une formation.
- `attendance` : une ligne par `(entity_type, entity_id, attendance_date)` avec statut `present`, `late`, `absent` ou `excusé` (`excused`), note facultative et auteur de la saisie.

Les suppressions de classes ou formations encore utilisées sont bloquées par les clés étrangères et renvoyées en HTTP 409.

## Mise en production

1. Renseigner les variables `server/.env` avec les valeurs de production (mot de passe MySQL robuste, `JWT_SECRET` long et aléatoire, `CLIENT_ORIGIN` = URL publique de l'interface).
2. Construire l'interface : `npm run build`.
3. Démarrer le serveur : `npm start`. Express sert l'API **et** le contenu de `client/dist` (routes SPA incluses) sur <http://localhost:5000>.
4. Placer éventuellement un reverse proxy HTTPS devant le serveur.

## Dépannage

| Problème | Piste |
| --- | --- |
| `Impossible de se connecter à MySQL` | Vérifiez que MySQL est démarré et que `DB_HOST`, `DB_PORT`, `DB_USER`, `DB_PASSWORD` dans `server/.env` sont corrects. |
| `db:setup` échoue à la création de la base | L'utilisateur MySQL doit pouvoir créer la base et les tables (ou créez la base `nash_presence` manuellement avec `utf8mb4`). |
| Port 5000 ou 5173 déjà utilisé | Arrêtez le processus qui occupe le port, ou changez `PORT` / `server.port` dans `vite.config.js`. |
| Polices différentes | Sora et Manrope sont chargées depuis Google Fonts ; hors connexion, les polices de secours système sont utilisées. |
| Données de démonstration à restaurer | Relancez `npm run db:setup` (réinitialise la base). |

## Sécurité

- Mots de passe hachés avec `bcryptjs`, jetons JWT signés avec `JWT_SECRET` (durée 12 h).
- Limitation des tentatives de connexion : 20 échecs par adresse IP sur 15 minutes (compteur en mémoire).
- Requêtes SQL paramétrées, validation des entrées côté serveur, en-têtes de sécurité de base (`X-Content-Type-Options`, `X-Frame-Options`, `Referrer-Policy`).
- CORS restreint aux origines de `CLIENT_ORIGIN`.

---

© 2026 Nash Présence — v1.0
