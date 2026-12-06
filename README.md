
# Recipe Manager

Application web de gestion des recettes, des ingrédients et des listes de courses.

Projet réalisé en binôme par Mohamed et Naïm.

## Technologies utilisées

- React
- Vite
- JavaScript
- Node.js
- SQLite
- API REST
- Git et GitHub

## Fonctionnalités

### Authentification

- Inscription et connexion.
- Déconnexion.
- Gestion des sessions.
- Hachage des mots de passe.
- Rôles utilisateur et administrateur.

### Gestion des recettes

- Création de recettes.
- Consultation des recettes.
- Modification et suppression.
- Validation des titres et des descriptions.
- Recherche insensible à la casse.

### Partage des recettes

- Possibilité de rendre une recette publique ou privée.
- Consultation des recettes publiques des autres utilisateurs connectés.
- Consultation des ingrédients des recettes publiques.
- Modification réservée au propriétaire.
- Suppression réservée au propriétaire ou à un administrateur.

### Administration

- API du tableau de bord administrateur.
- Consultation des utilisateurs, recettes, ingrédients et listes.
- Suppression des recettes, ingrédients et listes par un administrateur.
- Accès à l'administration réservé au rôle admin.

### Gestion des ingrédients

- Création, modification et suppression des ingrédients.
- Gestion des unités et des quantités.
- Association des ingrédients aux recettes.

### Gestion des listes de courses

- Création, modification et suppression des listes.
- Ajout, modification et suppression des articles.
- Gestion des quantités et des unités.
- Possibilité de cocher les articles achetés.
- Compteur des articles achetés.
- Importation des ingrédients depuis une recette.

## Installation

Prérequis :

- Node.js 22.13 ou supérieur.
- npm.
- Git.

Installer les dépendances :

```bash
npm install
```

Créer un fichier `.env` à partir de `.env.example`.

Sur Windows :

```powershell
Copy-Item .env.example .env
```

Sur Mac ou Linux :

```bash
cp .env.example .env
```

Configurer les identifiants administrateur dans `.env`.
Ne jamais publier ce fichier sur GitHub.

## Lancement de l'application

Dans un premier terminal :

```bash
npm run server
```

Dans un deuxième terminal :

```bash
npm run dev
```

Sous Windows, utiliser `npm.cmd` si PowerShell bloque npm.

Application : http://localhost:5173

API : http://127.0.0.1:3001

## Structure du projet

```text
recipe-manager/
├── src/
│   ├── main.jsx
│   ├── Admin.jsx
│   ├── Ingredients.jsx
│   ├── RecipeIngredients.jsx
│   ├── ShoppingLists.jsx
│   ├── ShoppingItems.jsx
│   └── style.css
├── server/
│   ├── index.js
│   ├── shopping.js
│   └── admin.js
├── tests/
│   ├── recipes.test.js
│   ├── ingredients.test.js
│   ├── shopping.test.js
│   ├── admin.test.js
│   └── admin-privileges.test.js
├── README.md
└── package.json
```

## Tests automatisés

Démarrer un serveur de test avec une base SQLite en mémoire.

Le serveur de test utilise le port 3002 et une base
SQLite temporaire en mémoire afin de ne pas modifier
les données de l'application principale.

Pour tester les fonctionnalités administrateur,
configurer ADMIN_EMAIL et ADMIN_PASSWORD dans le
fichier .env ou dans les variables d'environnement.

Utiliser uniquement des identifiants de test.
Ne jamais publier les mots de passe sur GitHub..env

Sur Windows PowerShell :

```powershell
$env:PORT = "3002"
$env:DB_PATH = ":memory:"
npm.cmd run server
```

Sur Mac ou Linux :

```bash
PORT=3002 DB_PATH=:memory: npm run server
```

Dans un autre terminal :

```bash
node --test tests/recipes.test.js tests/ingredients.test.js tests/shopping.test.js tests/admin.test.js tests/admin-privileges.test.js
```

Derniers résultats obtenus :

- 49 tests exécutés.
- 49 tests réussis.
- 0 test échoué.

## Build de production

```bash
npm run build
```

Les fichiers générés se trouvent dans le dossier `dist`.

## Sécurité

- Mots de passe hachés.
- Authentification par token.
- Vérification des permissions côté serveur.
- Protection des données privées.
- Validation des données envoyées à l'API.
- Base de données et fichier `.env` exclus de Git.

## Répartition du travail

### Mohamed

- Validation backend des recettes.
- Frontend des ingrédients.
- Backend des listes de courses.
- Importation des recettes.
- Tests de sécurité des listes de courses.
- Frontend du tableau de bord administrateur.
- Frontend du partage public et privé des recettes.

### Naïm

- Recherche insensible à la casse.
- Validation frontend des recettes.
- Backend des ingrédients.
- Tests automatisés des ingrédients.
- Frontend des listes de courses.
- Backend du tableau de bord administrateur.
- Backend du partage public et privé des recettes.
- Gestion des permissions administrateur.
- Tests automatisés de l'administration et du partage.
- Documentation du projet.

## Organisation Git

- `main` : branche principale.
- `mohamed` : branche de développement de Mohamed.
- `naim` : branche de développement de Naïm.

Les fonctionnalités sont intégrées dans main à l'aide de Pull Requests.

## Exercices de débogage

Voir le fichier EXERCICE.md.

## Bilan final du projet

- Fonctionnalités principales terminées.
- 49 tests automatisés réussis.
- Aucun test échoué.
- Build de production réussi.
- Interface administrateur vérifiée.
- Partage public et privé des recettes vérifié.
