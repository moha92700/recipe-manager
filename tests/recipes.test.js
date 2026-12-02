import { test } from 'node:test';
import assert from 'node:assert/strict';

const url = 'http://127.0.0.1:3002/api';

test('Validation des recettes', async (t) => {
  const account = {
    email: `test${Date.now()}@example.test`,
    password: 'TestRecette123'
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

  async function createRecipe(title, description = '') {
    return fetch(url + '/recipes', {
      method: 'POST',
      headers,
      body: JSON.stringify({ title, description })
    });
  }

  await t.test('Titre vide', async () => {
    const response = await createRecipe('');
    assert.equal(response.status, 400);
  });

  await t.test('Titre avec des espaces', async () => {
    const response = await createRecipe('   ');
    assert.equal(response.status, 400);
  });

  await t.test('Titre trop long', async () => {
    const response = await createRecipe('a'.repeat(121));
    assert.equal(response.status, 400);
  });

  await t.test('Recette valide', async () => {
    const response = await createRecipe('Pizza maison');
    assert.equal(response.status, 201);
  });
});
