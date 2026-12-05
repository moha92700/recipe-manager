# Jour 1 - Recherche insensible à la casse

Auteur : Naïm Abdou

## Objectif

Comprendre et tester la recherche dans le composant DataTable.

## Reproduction du bug

Dans le fichier src/main.jsx, j'ai remplacé temporairement `.includes(search.toLowerCase())` par `.includes(search)`.

La recherche PIZZA ne retrouvait plus la recette pizza.

## Correction

J'ai rétabli `.includes(search.toLowerCase())` pour convertir la recherche en minuscules avant la comparaison.

## Tests réalisés

- Recherche pizza : recette trouvée.
- Recherche PIZZA : recette trouvée après correction.
- Recherche burger : aucun résultat.

## Conclusion

La méthode toLowerCase() permet de rendre la recherche insensible à la casse. La méthode includes() permet de vérifier si une chaîne de caractères contient le texte recherché.

Le code initial a été restauré après les tests.