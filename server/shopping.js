export function registerShoppingRoutes({
  db, all, get, run, fail, route,
  owned, readBody, field, quantity
}) {
  db.exec(`
    CREATE TABLE IF NOT EXISTS shopping_lists (
      id INTEGER PRIMARY KEY,
      owner_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      name TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS shopping_items (
      id INTEGER PRIMARY KEY,
      list_id INTEGER NOT NULL REFERENCES shopping_lists(id) ON DELETE CASCADE,
      name TEXT NOT NULL,
      quantity REAL NOT NULL CHECK(quantity > 0),
      unit TEXT NOT NULL,
      checked INTEGER NOT NULL DEFAULT 0 CHECK(checked IN (0,1))
    );
  `);

  function listView(row) {
    const items = all(
      'SELECT id,name,quantity,unit,checked FROM shopping_items WHERE list_id=? ORDER BY id',
      row.id
    );

    return {
      ...row,
      items: items.map(item => ({
        ...item,
        checked: Boolean(item.checked)
      }))
    };
  }

  route('GET', /^\/api\/lists$/, ({user}) => {
    const lists = all(
      'SELECT * FROM shopping_lists WHERE owner_id=? ORDER BY id DESC',
      user.id
    );

    return [200, lists.map(listView)];
  });

  route('GET', /^\/api\/lists\/(\d+)$/, ({user,id}) => {
    return [200, listView(owned('shopping_lists', id, user))];
  });

  route('POST', /^\/api\/lists$/, async ({req,user}) => {
    const body = await readBody(req);
    const name = field(body.name, 'Nom');

    const id = Number(run(
      'INSERT INTO shopping_lists(owner_id,name) VALUES (?,?)',
      user.id, name
    ).lastInsertRowid);

    return [201, listView(get(
      'SELECT * FROM shopping_lists WHERE id=?', id
    ))];
  });

  route('PUT', /^\/api\/lists\/(\d+)$/, async ({req,user,id}) => {
    const body = await readBody(req);
    owned('shopping_lists', id, user);

    run(
      'UPDATE shopping_lists SET name=? WHERE id=?',
      field(body.name, 'Nom'), id
    );

    return [200, listView(get(
      'SELECT * FROM shopping_lists WHERE id=?', id
    ))];
  });

  route('DELETE', /^\/api\/lists\/(\d+)$/, ({user,id}) => {
    owned('shopping_lists', id, user);
    run('DELETE FROM shopping_lists WHERE id=?', id);
    return [204];
  });
}
