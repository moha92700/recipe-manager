import { test } from 'node:test';
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';

const url = 'http://127.0.0.1:3002/api';

test('Gestion des ingredients', async (t) => {
  async function createAccount() {
    const account = {
      email: `test-${randomUUID()}@example.test`,
      password: 'TestIngredient123'
    };

    const headers = {
      'Content-Type': 'application/json'
    };

    const register = await fetch(url + '/auth/register', {
      method: 'POST',
      headers,
      body: JSON.stringify(account)
    });

    assert.equal(register.status, 201);

    const login = await fetch(url + '/auth/login', {
      method: 'POST',
      headers,
      body: JSON.stringify(account)
    });

    assert.equal(login.status, 200);

    const data = await login.json();
    headers.Authorization = 'Bearer ' + data.token;

    return headers;
  }

  const headers = await createAccount();
  const otherHeaders = await createAccount();

  async function request(path, method = 'GET', body, auth = headers) {
    return fetch(url + path, {
      method,
      headers: auth,
      body: body === undefined ? undefined : JSON.stringify(body)
    });
  }

  let ingredientId;
  let recipeId;

  await t.test('Creation ingredient', async () => {
    const response = await request('/ingredients', 'POST', {
      name: 'Farine',
      unit: 'g'
    });

    assert.equal(response.status, 201);
    const data = await response.json();
    ingredientId = data.id;
    assert.equal(data.name, 'Farine');
  });

  await t.test('Affichage ingredients', async () => {
    const response = await request('/ingredients');
    assert.equal(response.status, 200);

    const rows = await response.json();
    assert.ok(rows.some(row => row.id === ingredientId));
  });

  await t.test('Ingredient invalide', async () => {
    const response = await request('/ingredients', 'POST', {
      name: '   ',
      unit: 'g'
    });

    assert.equal(response.status, 400);
  });

  await t.test('Modification ingredient', async () => {
    const response = await request(
      '/ingredients/' + ingredientId,
      'PUT',
      { name: 'Farine de ble', unit: 'g' }
    );

    assert.equal(response.status, 200);
    const data = await response.json();
    assert.equal(data.name, 'Farine de ble');
  });

  await t.test('Creation recette', async () => {
    const response = await request('/recipes', 'POST', {
      title: 'Gateau',
      description: 'Recette de test'
    });

    assert.equal(response.status, 201);
    const data = await response.json();
    recipeId = data.id;
  });

  const association = () =>
    '/recipes/' + recipeId + '/ingredients/' + ingredientId;

  await t.test('Association ingredient', async () => {
    const response = await request(
      association(), 'PUT', { quantity: 250 }
    );

    assert.equal(response.status, 204);
  });

  await t.test('Consultation recette', async () => {
    const response = await request('/recipes/' + recipeId);
    assert.equal(response.status, 200);

    const data = await response.json();
    const item = data.ingredients.find(
      row => row.ingredient_id === ingredientId
    );

    assert.ok(item);
    assert.equal(item.quantity, 250);
  });

  await t.test('Quantite invalide', async () => {
    const response = await request(
      association(), 'PUT', { quantity: -5 }
    );

    assert.equal(response.status, 400);
  });

  await t.test('Permissions utilisateurs', async () => {
    const list = await request(
      '/ingredients', 'GET', undefined, otherHeaders
    );

    assert.equal(list.status, 200);
    assert.equal((await list.json()).length, 0);

    const update = await request(
      '/ingredients/' + ingredientId,
      'PUT',
      { name: 'Test', unit: 'g' },
      otherHeaders
    );

    assert.equal(update.status, 404);

    const link = await request(
      association(), 'PUT', { quantity: 10 }, otherHeaders
    );

    assert.equal(link.status, 404);
  });

  await t.test('Retrait ingredient de la recette', async () => {
    const response = await request(association(), 'DELETE');
    assert.equal(response.status, 204);

    const detail = await request('/recipes/' + recipeId);
    const data = await detail.json();
    assert.equal(data.ingredients.length, 0);
  });

  await t.test('Suppression ingredient', async () => {
    const response = await request(
      '/ingredients/' + ingredientId, 'DELETE'
    );

    assert.equal(response.status, 204);

    const list = await request('/ingredients');
    const rows = await list.json();
    assert.ok(!rows.some(row => row.id === ingredientId));
  });
});