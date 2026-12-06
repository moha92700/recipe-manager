
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';

const url = 'http://127.0.0.1:3002/api';

async function request(path, method = 'GET', token, body) {
  const response = await fetch(url + path, {
    method,
    headers: {
      ...(token ? { Authorization: 'Bearer ' + token } : {}),
      ...(body !== undefined ? { 'Content-Type': 'application/json' } : {})
    },
    ...(body !== undefined ? { body: JSON.stringify(body) } : {})
  });

  return {
    status: response.status,
    data: response.status === 204 ? null : await response.json()
  };
}

test('Administration et partage des recettes', async (t) => {
  const password = 'TestPassword123!';
  const emailA = `test-a-${randomUUID()}@example.com`;
  const emailB = `test-b-${randomUUID()}@example.com`;

  const registerA = await request('/auth/register', 'POST', null, {
    email: emailA, password, role: 'admin'
  });

  assert.equal(registerA.status, 201);
  assert.equal(registerA.data.role, 'user');

  const registerB = await request('/auth/register', 'POST', null, {
    email: emailB, password
  });

  assert.equal(registerB.status, 201);

  const loginA = await request('/auth/login', 'POST', null, {
    email: emailA, password
  });

  const loginB = await request('/auth/login', 'POST', null, {
    email: emailB, password
  });

  assert.equal(loginA.status, 200);
  assert.equal(loginB.status, 200);

  const tokenA = loginA.data.token;
  const tokenB = loginB.data.token;

  let publicId;
  let privateId;

  await t.test('Administration sans connexion', async () => {
    const result = await request('/admin/overview');
    assert.equal(result.status, 401);
  });

  await t.test('Administration interdite aux utilisateurs', async () => {
    const result = await request('/admin/overview', 'GET', tokenA);
    assert.equal(result.status, 403);
  });

  await t.test('Creation recette publique', async () => {
    const result = await request('/recipes', 'POST', tokenA, {
      title: 'Recette publique',
      description: 'Test partage',
      is_public: true
    });

    assert.equal(result.status, 201);
    assert.equal(result.data.is_public, true);
    publicId = result.data.id;
  });

  await t.test('Creation recette privee', async () => {
    const result = await request('/recipes', 'POST', tokenA, {
      title: 'Recette privee',
      description: 'Test prive',
      is_public: false
    });

    assert.equal(result.status, 201);
    assert.equal(result.data.is_public, false);
    privateId = result.data.id;
  });

  await t.test('Affichage des recettes publiques uniquement', async () => {
    const result = await request('/recipes', 'GET', tokenB);

    assert.equal(result.status, 200);
    assert.ok(result.data.some(r => r.id === publicId));
    assert.ok(!result.data.some(r => r.id === privateId));
  });

  await t.test('Lecture recette publique', async () => {
    const result = await request('/recipes/' + publicId, 'GET', tokenB);
    assert.equal(result.status, 200);
  });

  await t.test('Lecture recette privee interdite', async () => {
    const result = await request('/recipes/' + privateId, 'GET', tokenB);
    assert.equal(result.status, 404);
  });

  await t.test('Modification recette publique interdite', async () => {
    const result = await request('/recipes/' + publicId, 'PUT', tokenB, {
      title: 'Modification interdite',
      is_public: true
    });

    assert.equal(result.status, 404);
  });

  await t.test('Suppression recette publique interdite', async () => {
    const result = await request('/recipes/' + publicId, 'DELETE', tokenB);
    assert.equal(result.status, 404);
  });

  await t.test('Visibilite invalide refusee', async () => {
    const result = await request('/recipes', 'POST', tokenA, {
      title: 'Test invalide',
      is_public: 'oui'
    });

    assert.equal(result.status, 400);
  });

  await t.test('Passage de public a prive', async () => {
    const result = await request('/recipes/' + publicId, 'PUT', tokenA, {
      title: 'Recette devenue privee',
      is_public: false
    });

    assert.equal(result.status, 200);
    assert.equal(result.data.is_public, false);

    const other = await request('/recipes/' + publicId, 'GET', tokenB);
    assert.equal(other.status, 404);
  });
});
