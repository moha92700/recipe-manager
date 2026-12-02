import React, { useEffect, useState } from 'react';

export default function Ingredients({ api, run, DataTable }) {
  const [rows, setRows] = useState([]);
  const [name, setName] = useState('');
  const [unit, setUnit] = useState('g');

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

  async function submit(e) {
    e.preventDefault();

    await run(async () => {
      await api('/ingredients', 'POST', {
        name: name.trim(),
        unit: unit.trim()
      });

      setName('');
      setUnit('g');
      await load();
    });
  }

  return (
    <section>
      <h2>Ingrédients</h2>

      <div className="panel">
        <h3>Nouvel ingrédient</h3>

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

          <button>Ajouter</button>
        </form>
      </div>

      <DataTable rows={rows} columns={columns} />
    </section>
  );
}
