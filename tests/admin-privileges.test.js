import { test } from 'node:test';
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';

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

test('Privileges administrateur', async (t) => {
  const account = {
    email: randomUUID() + '@example.test',
    password: 'TestAdmin12345'
  };

  const registered = await request(
    '/auth/register', 'POST', null, account
  );
  assert.equal(registered.status, 201);

  const login = await request(
    '/auth/login', 'POST', null, account
  );
  assert.equal(login.status, 200);
  const userToken = (await login.json()).token;

  assert.ok(process.env.ADMIN_EMAIL);
  assert.ok(process.env.ADMIN_PASSWORD);

  const adminLogin = await request('/auth/login', 'POST', null, {
    email: process.env.ADMIN_EMAIL,
    password: process.env.ADMIN_PASSWORD
  });

  assert.equal(adminLogin.status, 200);
  const admin = await adminLogin.json();
  assert.equal(admin.user.role, 'admin');

  await t.test('Acces administrateur autorise', async () => {
    const res = await request('/admin/overview', 'GET', admin.token);
    assert.equal(res.status, 200);

    const data = await res.json();
    for (const key of ['users', 'recipes', 'ingredients', 'lists']) {
      assert.ok(Array.isArray(data[key]));
    }
    assert.ok(data.users.some(user => user.email === account.email));
  });

  await t.test('Aucune donnee sensible exposee', async () => {
    const res = await request('/admin/overview', 'GET', admin.token);
    assert.equal(res.status, 200);

    function checkKeys(value) {
      if (!value || typeof value !== 'object') return;

      for (const [key, child] of Object.entries(value)) {
        assert.doesNotMatch(key, /password|token|secret|hash|salt/i);
        checkKeys(child);
      }
    }

    checkKeys(await res.json());
  });

  await t.test('Elevation de privileges interdite', async () => {
    const fakeAdmin = {
      email: randomUUID() + '@example.test',
      password: 'TestAdmin12345',
      role: 'admin'
    };

    const res = await request(
      '/auth/register', 'POST', null, fakeAdmin
    );

    if ([400, 403, 422].includes(res.status)) return;

    assert.equal(res.status, 201);

    const login = await request(
      '/auth/login', 'POST', null, fakeAdmin
    );
    assert.equal(login.status, 200);

    const data = await login.json();
    assert.equal(data.user.role, 'user');

    const overview = await request(
      '/admin/overview', 'GET', data.token
    );
    assert.equal(overview.status, 403);
  });

  await t.test('Suppression recette par administrateur', async () => {
    const created = await request('/recipes', 'POST', userToken, {
      title: 'Recette de test admin',
      description: 'Test des permissions'
    });

    assert.equal(created.status, 201);
    const recipe = await created.json();

    const deleted = await request(
      '/recipes/' + recipe.id, 'DELETE', admin.token
    );
    assert.equal(deleted.status, 204);

    const verification = await request(
      '/recipes/' + recipe.id, 'GET', userToken
    );
    assert.equal(verification.status, 404);
  });

  await t.test('Suppression liste par administrateur', async () => {
    const created = await request('/lists', 'POST', userToken, {
      name: 'Liste de test admin'
    });

    assert.equal(created.status, 201);
    const list = await created.json();

    const deleted = await request(
      '/lists/' + list.id, 'DELETE', admin.token
    );
    assert.equal(deleted.status, 204);

    const verification = await request(
      '/lists/' + list.id, 'GET', userToken
    );
    assert.equal(verification.status, 404);
  });
});
