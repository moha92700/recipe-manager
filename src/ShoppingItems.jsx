
import React, { useEffect, useState } from 'react';

export default function ShoppingItems({
  list, api, run, refreshDetail, DataTable, user
}) {
  const [name, setName] = useState('');
  const [quantity, setQuantity] = useState('1');
  const [unit, setUnit] = useState('g');
  const [editing, setEditing] = useState(null);
  const [recipes, setRecipes] = useState([]);
  const [recipeId, setRecipeId] = useState('');

  const path = '/lists/' + list.id;

  useEffect(() => {
    run(async () => {
      const data = await api('/recipes');
      setRecipes(data.filter(r => r.owner_id === user.id));
    });
  }, []);

  function reset() {
    setName('');
    setQuantity('1');
    setUnit('g');
    setEditing(null);
  }

  function edit(item) {
    setEditing(item.id);
    setName(item.name);
    setQuantity(String(item.quantity));
    setUnit(item.unit);
  }

  async function submit(e) {
    e.preventDefault();

    await run(async () => {
      if (!name.trim() || !unit.trim()) {
        throw new Error('Le nom et l’unité sont obligatoires.');
      }

      if (!Number.isFinite(Number(quantity)) || Number(quantity) <= 0) {
        throw new Error('La quantité doit être positive.');
      }

      await api(
        editing ? path + '/items/' + editing : path + '/items',
        editing ? 'PUT' : 'POST',
        {
          name: name.trim(),
          quantity: Number(quantity),
          unit: unit.trim()
        }
      );

      reset();
      await refreshDetail(list.id);
    });
  }

  async function toggle(item) {
    await run(async () => {
      await api(path + '/items/' + item.id, 'PUT', {
        checked: !item.checked
      });

      await refreshDetail(list.id);
    });
  }

  async function remove(item) {
    if (!confirm('Supprimer cet article ?')) return;

    await run(async () => {
      await api(path + '/items/' + item.id, 'DELETE');

      if (editing === item.id) reset();

      await refreshDetail(list.id);
    });
  }

  async function importRecipe(e) {
    e.preventDefault();

    await run(async () => {
      if (!recipeId) {
        throw new Error('Sélectionnez une recette.');
      }

      await api(path + '/import-recipe', 'POST', {
        recipe_id: Number(recipeId)
      });

      setRecipeId('');
      await refreshDetail(list.id);
    });
  }

  return (
    <div>
      <h3>Articles de la liste</h3>

      <form onSubmit={submit}>
        <label>
          Nom de l'article
          <input
            required
            maxLength={120}
            value={name}
            onChange={e => setName(e.target.value)}
          />
        </label>

        <label>
          Quantité
          <input
            type="number"
            min="0.001"
            step="any"
            required
            value={quantity}
            onChange={e => setQuantity(e.target.value)}
          />
        </label>

        <label>
          Unité
          <input
            required
            maxLength={30}
            value={unit}
            onChange={e => setUnit(e.target.value)}
          />
        </label>

        <div className="actions">
          <button>
            {editing ? 'Enregistrer' : 'Ajouter un article'}
          </button>

          {editing && (
            <button
              type="button"
              className="secondary"
              onClick={reset}
            >
              Annuler
            </button>
          )}
        </div>
      </form>

      <p>
        Articles achetés : {list.items.filter(i => i.checked).length}
        {' / '}{list.items.length}
      </p>

      <DataTable
        rows={list.items}
        columns={[
          { key: 'name', label: 'Article' },
          { key: 'quantity', label: 'Quantité' },
          { key: 'unit', label: 'Unité' },
          {
            key: 'checked',
            label: 'Acheté',
            render: item => (
              <input
                type="checkbox"
                aria-label={'Article acheté : ' + item.name}
                checked={item.checked}
                onChange={() => toggle(item)}
              />
            )
          }
        ]}
        actions={item => (
          <>
            <button onClick={() => edit(item)}>
              Modifier
            </button>

            <button
              className="danger"
              onClick={() => remove(item)}
            >
              Supprimer
            </button>
          </>
        )}
      />

      <h3>Importer une recette</h3>

      <form onSubmit={importRecipe}>
        <label>
          Recette
          <select
            required
            value={recipeId}
            onChange={e => setRecipeId(e.target.value)}
          >
            <option value="">Choisir une recette</option>

            {recipes.map(recipe => (
              <option key={recipe.id} value={recipe.id}>
                {recipe.title}
              </option>
            ))}
          </select>
        </label>

        <button>Importer les ingrédients</button>
      </form>
    </div>
  );
}
