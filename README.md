# Recipe Manager — version 1

Application de gestion des recettes, des ingrédients et des listes de courses. Projet React + Node.js.

## Installation et lancement

Prérequis : Node.js 22.13 ou supérieur (22.16 testé pour le back), npm, Git. Le module SQLite intégré à Node peut afficher un avertissement expérimental : ce n'est pas une erreur.

Dans le dossier de cette version :

```bash
npm install
```

Créer un fichier `.env` à partir de `.env.example` (ex. `cp .env.example .env` sur Mac/Linux, `Copy-Item .env.example .env` sur PowerShell). Remplacer les deux valeurs d'administration par un email de test et un mot de passe personnel de 8 caractères minimum. Ne pas publier `.env`.

Terminal 1 :

```bash
npm run server
```

Terminal 2 (même dossier) :

```bash
npm run dev
```

Ouvrir http://localhost:5173. L'API écoute sur http://127.0.0.1:3001. Vite redirige `/api` vers le serveur. Créer un compte normal depuis la page de connexion. Le compte admin est créé au premier démarrage avec `.env` ; modifier le fichier ensuite ne change pas le mot de passe d'un compte existant.

```bash
npm run build
```

Le build produit `dist/`. Pour tester ce build localement, laisser le serveur API actif puis `npm run preview`. Ne jamais exposer directement cette configuration de développement sur Internet.

SQLite crée automatiquement `data/recipes.sqlite`. La base est ignorée par Git. Pour repartir de zéro, arrêter le serveur et supprimer `data/recipes.sqlite` (efface toutes les données !).

## Contenu de cette version

Inscription, connexion, déconnexion, CRUD des recettes privées. Tableau générique avec recherche. Les mots de passe sont hachés et les accès sont limités au propriétaire.

## Exercice de débogage

Voir `EXERCICE.md`. Les exercices sont séparés du code exécutable. Faire les modifications, tester, corriger et documenter ce que l'on a réellement compris.
