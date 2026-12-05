import { test } from 'node:test';
import assert from 'node:assert/strict';

const url = 'http://127.0.0.1:3002/api';

async function request(path, method = 'GET', token, body) {
  return fetch(url + path, {
    method,
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: 'Bearer ' + token } : {})
    },
    body: body === undefined ? undefined : JSON.stringify(body)
  });
}

async function createAccount() {
  const account = {
    email: Math.random().toString(36).slice(2) + '@example.test',
    password: 'TestCourses123'
  };

  const register = await request('/auth/register', 'POST', null, account);
  assert.equal(register.status, 201);

  const login = await request('/auth/login', 'POST', null, account);
  assert.equal(login.status, 200);

  return (await login.json()).token;
}

test('Securite des listes de courses', async (t) => {
  const userA = await createAccount();
  const userB = await createAccount();

  const response = await request('/lists', 'POST', userA, {
    name: 'Liste privee'
  });

  assert.equal(response.status, 201);
  const list = await response.json();

  const added = await request('/lists/' + list.id + '/items', 'POST', userA, {
    name: 'Farine',
    quantity: 250,
    unit: 'g'
  });

  assert.equal(added.status, 201);
  const item = await added.json();

  const path = '/lists/' + list.id;
  const itemPath = path + '/items/' + item.id;

  await t.test('Acces sans connexion', async () => {
    const res = await request('/lists');
    assert.equal(res.status, 401);
  });

  await t.test('Lecture de sa propre liste', async () => {
    const res = await request(path, 'GET', userA);
    assert.equal(res.status, 200);
  });

  await t.test('Listes privees non visibles', async () => {
    const res = await request('/lists', 'GET', userB);
    assert.equal(res.status, 200);
    assert.equal((await res.json()).length, 0);
  });

  await t.test('Lecture liste autre utilisateur', async () => {
    const res = await request(path, 'GET', userB);
    assert.equal(res.status, 404);
  });

  await t.test('Modification liste autre utilisateur', async () => {
    const res = await request(path, 'PUT', userB, {
      name: 'Modification interdite'
    });
    assert.equal(res.status, 404);
  });

  await t.test('Suppression liste autre utilisateur', async () => {
    const res = await request(path, 'DELETE', userB);
    assert.equal(res.status, 404);
  });

  await t.test('Ajout article dans une liste etrangere', async () => {
    const res = await request(path + '/items', 'POST', userB, {
      name: 'Sucre',
      quantity: 100,
      unit: 'g'
    });
    assert.equal(res.status, 404);
  });

  await t.test('Modification article autre utilisateur', async () => {
    const res = await request(itemPath, 'PUT', userB, {
      quantity: 500
    });
    assert.equal(res.status, 404);
  });

  await t.test('Suppression article autre utilisateur', async () => {
    const res = await request(itemPath, 'DELETE', userB);
    assert.equal(res.status, 404);
  });

  await t.test('Quantite negative refusee', async () => {
    const res = await request(itemPath, 'PUT', userA, {
      quantity: -10
    });
    assert.equal(res.status, 400);
  });

  await t.test('Importation dans une liste etrangere', async () => {
    const res = await request(path + '/import-recipe', 'POST', userB, {
      recipe_id: 1
    });
    assert.equal(res.status, 404);
  });

  await t.test('Importation recette autre utilisateur', async () => {
    const created = await request('/recipes', 'POST', userB, {
      title: 'Recette privee',
      description: ''
    });
    assert.equal(created.status, 201);
    const recipe = await created.json();

    const res = await request(path + '/import-recipe', 'POST', userA, {
      recipe_id: recipe.id
    });
    assert.equal(res.status, 404);
  });

  await t.test('Donnees originales intactes', async () => {
    const res = await request(path, 'GET', userA);
    assert.equal(res.status, 200);

    const data = await res.json();
    assert.equal(data.name, 'Liste privee');
    assert.equal(data.items.length, 1);
    assert.equal(data.items[0].quantity, 250);
  });
});
