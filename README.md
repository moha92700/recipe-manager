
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
│   ├── Ingredients.jsx
│   ├── RecipeIngredients.jsx
│   ├── ShoppingLists.jsx
│   ├── ShoppingItems.jsx
│   └── style.css
├── server/
│   ├── index.js
│   └── shopping.js
├── tests/
│   ├── recipes.test.js
│   ├── ingredients.test.js
│   └── shopping.test.js
├── README.md
└── package.json
```

## Tests automatisés

Démarrer un serveur de test avec une base SQLite en mémoire.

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
node --test tests/recipes.test.js tests/ingredients.test.js tests/shopping.test.js
```

Derniers résultats obtenus :

- 31 tests exécutés.
- 31 tests réussis.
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

### Naïm

- Recherche insensible à la casse.
- Validation frontend des recettes.
- Backend des ingrédients.
- Tests automatisés des ingrédients.
- Frontend des listes de courses.
- Documentation du projet.

## Organisation Git

- `main` : branche principale.
- `mohamed` : branche de développement de Mohamed.
- `naim` : branche de développement de Naïm.

Les fonctionnalités sont intégrées dans main à l'aide de Pull Requests.

## Exercices de débogage

Voir le fichier EXERCICE.md.

## Fonctionnalités restant à finaliser

- Partage public et privé des recettes.
- Interface et fonctionnalités d'administration.
- Tests d'intégration finaux.
