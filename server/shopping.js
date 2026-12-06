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
    if (user.role !== 'admin') {
      owned('shopping_lists', id, user);
    }

    const result = run(
      'DELETE FROM shopping_lists WHERE id=?',
      id
    );

    if (result.changes === 0) {
      fail(404, 'Liste introuvable');
    }

    return [204];
  });

  function findItem(listId, itemId, user) {
    owned('shopping_lists', listId, user);

    const item = get(
      'SELECT * FROM shopping_items WHERE id=? AND list_id=?',
      itemId, listId
    );

    if (!item) fail(404, 'Article introuvable');

    return item;
  }

  route('POST', /^\/api\/lists\/(\d+)\/items$/, async ({req,user,id}) => {
    const body = await readBody(req);

    owned('shopping_lists', id, user);

    const name = field(body.name, 'Nom', 120);
    const amount = quantity(body.quantity);
    const unit = field(body.unit, 'Unite', 30);

    const itemId = Number(run(
      'INSERT INTO shopping_items(list_id,name,quantity,unit) VALUES (?,?,?,?)',
      id, name, amount, unit
    ).lastInsertRowid);

    const item = get(
      'SELECT * FROM shopping_items WHERE id=?',
      itemId
    );

    return [201, { ...item, checked: Boolean(item.checked) }];
  });

  route('PUT', /^\/api\/lists\/(\d+)\/items\/(\d+)$/, async ({req,user,id,subId}) => {
    const body = await readBody(req);
    const item = findItem(id, subId, user);

    const name = field(body.name ?? item.name, 'Nom', 120);
    const amount = quantity(body.quantity ?? item.quantity);
    const unit = field(body.unit ?? item.unit, 'Unite', 30);

    const checked = body.checked ?? Boolean(item.checked);

    if (typeof checked !== 'boolean') {
      fail(400, 'Valeur checked invalide');
    }

    run(
      'UPDATE shopping_items SET name=?,quantity=?,unit=?,checked=? WHERE id=? AND list_id=?',
      name, amount, unit, Number(checked), subId, id
    );

    const updated = get(
      'SELECT * FROM shopping_items WHERE id=?',
      subId
    );

    return [200, { ...updated, checked: Boolean(updated.checked) }];
  });

  route('DELETE', /^\/api\/lists\/(\d+)\/items\/(\d+)$/, ({user,id,subId}) => {
    findItem(id, subId, user);

    run(
      'DELETE FROM shopping_items WHERE id=? AND list_id=?',
      subId, id
    );

    return [204];
  });

  route('POST', /^\/api\/lists\/(\d+)\/import-recipe$/, async ({req,user,id}) => {
    const body = await readBody(req);
    const recipeId = body.recipe_id;

    if (!Number.isSafeInteger(recipeId) || recipeId < 1) {
      fail(400, 'Identifiant de recette invalide');
    }

    owned('shopping_lists', id, user);
    owned('recipes', recipeId, user);

    const ingredients = all(
      `SELECT i.name, i.unit, ri.quantity
       FROM recipe_ingredients ri
       JOIN ingredients i ON i.id = ri.ingredient_id
       WHERE ri.recipe_id=? AND i.owner_id=?`,
      recipeId, user.id
    );

    if (!ingredients.length) {
      fail(400, 'Cette recette ne contient aucun ingredient');
    }

    db.exec('BEGIN');

    try {
      for (const ingredient of ingredients) {
        run(
          'INSERT INTO shopping_items(list_id,name,quantity,unit) VALUES (?,?,?,?)',
          id, ingredient.name, ingredient.quantity, ingredient.unit
        );
      }

      db.exec('COMMIT');
    } catch (error) {
      db.exec('ROLLBACK');
      throw error;
    }

    return [200, listView(get(
      'SELECT * FROM shopping_lists WHERE id=?', id
    ))];
  });
}
