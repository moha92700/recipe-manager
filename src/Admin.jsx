import React, { useEffect, useState } from 'react';

export default function Admin({ api, run, DataTable }) {
  const [data, setData] = useState(null);

  async function load() {
    setData(await api('/admin/overview'));
  }

  useEffect(() => {
    run(load);
  }, []);

  async function remove(path, id) {
    if (!confirm('Supprimer definitivement cet element ?')) {
      return;
    }

    await run(async () => {
      await api(path + '/' + id, 'DELETE');
      await load();
    });
  }

  if (!data) {
    return (
      <section>
        <h2>Administration</h2>
        <p>En attente des donnees.</p>
        <button onClick={() => run(load)}>Actualiser</button>
      </section>
    );
  }

  const userColumns = [
    { key: 'id', label: 'ID' },
    { key: 'email', label: 'Email' },
    { key: 'role', label: 'Role' }
  ];

  const recipeColumns = [
    { key: 'title', label: 'Recette' },
    { key: 'description', label: 'Description' },
    { key: 'owner_id', label: 'Proprietaire' }
  ];

  const ingredientColumns = [
    { key: 'name', label: 'Ingredient' },
    { key: 'unit', label: 'Unite' },
    { key: 'owner_id', label: 'Proprietaire' }
  ];

  const listColumns = [
    { key: 'name', label: 'Liste' },
    { key: 'owner_id', label: 'Proprietaire' }
  ];

  return (
    <section>
      <h2>Administration</h2>

      <div className="panel">
        <h3>Statistiques du site</h3>

        <div className="stats">
          <div>Utilisateurs : <strong>{data.users.length}</strong></div>
          <div>Recettes : <strong>{data.recipes.length}</strong></div>
          <div>Ingredients : <strong>{data.ingredients.length}</strong></div>
          <div>Listes : <strong>{data.lists.length}</strong></div>
        </div>

        <button onClick={() => run(load)}>Actualiser</button>
      </div>

      <h3>Utilisateurs</h3>
      <DataTable rows={data.users} columns={userColumns} />

      <h3>Recettes</h3>
      <DataTable
        rows={data.recipes}
        columns={recipeColumns}
        actions={row => (
          <button className="danger"
            onClick={() => remove('/recipes', row.id)}>
            Supprimer
          </button>
        )}
      />

      <h3>Ingredients</h3>
      <DataTable
        rows={data.ingredients}
        columns={ingredientColumns}
        actions={row => (
          <button className="danger"
            onClick={() => remove('/ingredients', row.id)}>
            Supprimer
          </button>
        )}
      />

      <h3>Listes de courses</h3>
      <DataTable
        rows={data.lists}
        columns={listColumns}
        actions={row => (
          <button className="danger"
            onClick={() => remove('/lists', row.id)}>
            Supprimer
          </button>
        )}
      />
    </section>
  );
}
