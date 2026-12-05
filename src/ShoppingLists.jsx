import ShoppingItems from './ShoppingItems.jsx';
import React, { useEffect, useState } from 'react';

export default function ShoppingLists({ api, run, DataTable, user }) {
  const [lists, setLists] = useState([]);
  const [name, setName] = useState('');
  const [editing, setEditing] = useState(null);
  const [selected, setSelected] = useState(null);

  async function load() {
    setLists(await api('/lists'));
  }

  useEffect(() => {
    run(load);
  }, []);

  function reset() {
    setName('');
    setEditing(null);
  }

  function edit(list) {
    setEditing(list.id);
    setName(list.name);
  }

  async function refreshDetail(id) {
    setSelected(await api('/lists/' + id));
  }

  async function submit(e) {
    e.preventDefault();

    await run(async () => {
      const cleanName = name.trim();

      if (!cleanName) {
        throw new Error('Le nom de la liste est obligatoire.');
      }

      await api(
        editing ? '/lists/' + editing : '/lists',
        editing ? 'PUT' : 'POST',
        { name: cleanName }
      );

      reset();
      await load();

      if (selected) {
        await refreshDetail(selected.id);
      }
    });
  }

  async function remove(list) {
    if (!confirm('Supprimer cette liste ?')) return;

    await run(async () => {
      await api('/lists/' + list.id, 'DELETE');

      if (selected?.id === list.id) {
        setSelected(null);
      }

      if (editing === list.id) {
        reset();
      }

      await load();
    });
  }

  return (
    <section>
      <h2>Listes de courses</h2>

      <div className="panel">
        <h3>
          {editing ? 'Modifier une liste' : 'Nouvelle liste'}
        </h3>

        <form onSubmit={submit}>
          <label>
            Nom de la liste
            <input
              required
              maxLength={120}
              value={name}
              onChange={e => setName(e.target.value)}
            />
          </label>

          <div className="actions">
            <button>
              {editing ? 'Enregistrer' : 'Ajouter'}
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
      </div>

      <DataTable
        rows={lists}
        columns={[
          { key: 'name', label: 'Liste de courses' }
        ]}
        actions={list => (
          <>
            <button
              className="secondary"
              onClick={() => run(() => refreshDetail(list.id))}
            >
              Voir
            </button>

            <button onClick={() => edit(list)}>
              Modifier
            </button>

            <button
              className="danger"
              onClick={() => remove(list)}
            >
              Supprimer
            </button>
          </>
        )}
      />

      {selected && (
        <div className="panel">
          <h3>{selected.name}</h3>
          <p>Nombre d'articles : {selected.items.length}</p>
          <ShoppingItems
            key={selected.id}
            list={selected}
            api={api}
            run={run}
            refreshDetail={refreshDetail}
            DataTable={DataTable}
            user={user}
            />

          <button
            className="secondary"
            onClick={() => setSelected(null)}
          >
            Fermer
          </button>
        </div>
      )}
    </section>
  );
}
