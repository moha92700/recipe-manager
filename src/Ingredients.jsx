import React, { useEffect, useState } from 'react';

export default function Ingredients({ api, run, DataTable }) {
  const [rows, setRows] = useState([]);
  const [name, setName] = useState('');
  const [unit, setUnit] = useState('g');
  const [editing, setEditing] = useState(null);

  const columns = [
    { key: 'name', label: 'Ingrédient' },
    { key: 'unit', label: 'Unité' }
  ];

  async function load() {
    setRows(await api('/ingredients'));
  }

  useEffect(() => {
    run(load);
  }, []);

  function reset() {
    setName('');
    setUnit('g');
    setEditing(null);
  }

  function edit(row) {
    setEditing(row.id);
    setName(row.name);
    setUnit(row.unit);
  }

  async function submit(e) {
    e.preventDefault();

    await run(async () => {
      if (!name.trim() || !unit.trim()) {
        throw new Error('Tous les champs sont obligatoires');
      }

      const path = editing
        ? '/ingredients/' + editing
        : '/ingredients';

      await api(path, editing ? 'PUT' : 'POST', {
        name: name.trim(),
        unit: unit.trim()
      });

      reset();
      await load();
    });
  }

  async function remove(row) {
    if (!confirm('Supprimer cet ingredient ?')) {
      return;
    }

    await run(async () => {
      await api('/ingredients/' + row.id, 'DELETE');

      if (editing === row.id) {
        reset();
      }

      await load();
    });
  }

  return (
    <section>
      <h2>Ingrédients</h2>

      <div className="panel">
        <h3>
          {editing ? 'Modifier un ingrédient' : 'Nouvel ingrédient'}
        </h3>

        <form onSubmit={submit}>
          <label>
            Nom
            <input
              required
              maxLength={120}
              value={name}
              onChange={e => setName(e.target.value)}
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
        rows={rows}
        columns={columns}
        actions={row => (
          <>
            <button onClick={() => edit(row)}>
              Modifier
            </button>

            <button
              className="danger"
              onClick={() => remove(row)}
            >
              Supprimer
            </button>
          </>
        )}
      />
    </section>
  );
}
