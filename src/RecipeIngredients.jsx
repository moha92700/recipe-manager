import React, { useEffect, useState } from 'react';

export default function RecipeIngredients({ recipe, api, run, refreshDetail }) {
  const [ingredients, setIngredients] = useState([]);
  const [ingredientId, setIngredientId] = useState('');
  const [quantity, setQuantity] = useState('1');

  useEffect(() => {
    run(async () => {
      setIngredients(await api('/ingredients'));
    });
  }, []);

  async function submit(e) {
    e.preventDefault();

    await run(async () => {
      if (!ingredientId) {
        throw new Error('Choisissez un ingredient');
      }

      const amount = Number(quantity);

      if (!Number.isFinite(amount) || amount <= 0 || amount > 100000) {
        throw new Error('Quantite invalide');
      }

      await api(
        '/recipes/' + recipe.id + '/ingredients/' + ingredientId,
        'PUT',
        { quantity: amount }
      );

      setIngredientId('');
      setQuantity('1');
      await refreshDetail(recipe.id);
    });
  }

  async function remove(id) {
    await run(async () => {
      await api(
        '/recipes/' + recipe.id + '/ingredients/' + id,
        'DELETE'
      );

      await refreshDetail(recipe.id);
    });
  }

  return (
    <div>
      <h3>Ingrédients de la recette</h3>

      <form onSubmit={submit}>
        <label>
          Ingrédient
          <select
            required
            value={ingredientId}
            onChange={e => setIngredientId(e.target.value)}
          >
            <option value="">Choisir un ingrédient</option>

            {ingredients.map(item => (
              <option key={item.id} value={item.id}>
                {item.name} ({item.unit})
              </option>
            ))}
          </select>
        </label>

        <label>
          Quantité
          <input
            type="number"
            min="0.001"
            max="100000"
            step="any"
            required
            value={quantity}
            onChange={e => setQuantity(e.target.value)}
          />
        </label>

        <button>Ajouter à la recette</button>
      </form>

      <ul>
        {(recipe.ingredients || []).map(item => (
          <li key={item.ingredient_id}>
            {item.name} - {item.quantity} {item.unit}

            <button
              className="danger"
              onClick={() => remove(item.ingredient_id)}
            >
              Retirer
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}
