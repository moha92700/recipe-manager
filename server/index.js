import { registerShoppingRoutes } from './shopping.js';
import { registerAdminRoutes } from './admin.js';
import http from 'node:http';
import { DatabaseSync } from 'node:sqlite';
import { randomBytes, scryptSync, timingSafeEqual, createHash } from 'node:crypto';
import { mkdirSync } from 'node:fs';
import { dirname } from 'node:path';

const databasePath = process.env.DB_PATH || './data/recipes.sqlite';
if (databasePath !== ':memory:') mkdirSync(dirname(databasePath), { recursive: true });
const db = new DatabaseSync(databasePath);
db.exec(`PRAGMA foreign_keys = ON;
CREATE TABLE IF NOT EXISTS users (id INTEGER PRIMARY KEY, email TEXT UNIQUE NOT NULL, password TEXT NOT NULL, role TEXT NOT NULL CHECK(role IN ('user','admin')));
CREATE TABLE IF NOT EXISTS sessions (token TEXT PRIMARY KEY, user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE, expires INTEGER NOT NULL);
CREATE TABLE IF NOT EXISTS recipes (id INTEGER PRIMARY KEY, owner_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE, title TEXT NOT NULL, description TEXT NOT NULL DEFAULT '', is_public INTEGER NOT NULL DEFAULT 0 CHECK(is_public IN (0,1)));
CREATE TABLE IF NOT EXISTS ingredients (
  id INTEGER PRIMARY KEY,
  owner_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  unit TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS recipe_ingredients (
  recipe_id INTEGER NOT NULL REFERENCES recipes(id) ON DELETE CASCADE,
  ingredient_id INTEGER NOT NULL REFERENCES ingredients(id) ON DELETE CASCADE,
  quantity REAL NOT NULL CHECK(quantity > 0 AND quantity <= 100000),
  PRIMARY KEY (recipe_id, ingredient_id)
);
`);
const all = (sql, ...args) => db.prepare(sql).all(...args);
const get = (sql, ...args) => db.prepare(sql).get(...args);
const run = (sql, ...args) => db.prepare(sql).run(...args);
const fail = (status, message) => { throw Object.assign(new Error(message), { status }); };
const hashToken = token => createHash('sha256').update(token).digest('hex');
function hashPassword(password) {
  const salt = randomBytes(16).toString('hex');
  return salt + ':' + scryptSync(password, salt, 64).toString('hex');
}
function verifyPassword(password, stored) {
  const [salt, hash] = stored.split(':');
  return timingSafeEqual(Buffer.from(hash, 'hex'), scryptSync(password, salt, 64));
}
function emailValue(value) {
  if (typeof value !== 'string' || value.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value.trim())) fail(400, 'Email invalide');
  return value.trim().toLowerCase();
}
function passwordValue(value) {
  if (typeof value !== 'string' || value.length < 8 || value.length > 128) fail(400, 'Mot de passe : 8 à 128 caractères');
  return value;
}
function field(value, name, max = 120, optional = false) {
  if (typeof value !== 'string' || value.trim().length > max || (!optional && !value.trim())) fail(400, name + ' invalide');
  return value.trim();
}
function positiveId(value) {
  if (!Number.isSafeInteger(value) || value < 1) fail(400, 'Identifiant invalide');
  return value;
}
function quantity(value) {
  if (typeof value !== 'number' || !Number.isFinite(value) || value <= 0 || value > 100000) fail(400, 'Quantité invalide');
  return value;
}
async function readBody(req) {
  if (!(req.headers['content-type'] || '').startsWith('application/json')) fail(415, 'JSON attendu');
  const chunks = []; let size = 0;
  for await (const chunk of req) {
    size += chunk.length;
    if (size > 32000) fail(413, 'Requête trop grande');
    chunks.push(chunk);
  }
  let body;
  try { body = JSON.parse(Buffer.concat(chunks).toString()); } catch { fail(400, 'JSON invalide'); }
  if (!body || typeof body !== 'object' || Array.isArray(body)) fail(400, 'Objet JSON attendu');
  return body;
}
function createUser(email, password, role = 'user') {
  if (get('SELECT id FROM users WHERE email = ?', email)) fail(409, 'Email déjà utilisé');
  const id = Number(run('INSERT INTO users (email,password,role) VALUES (?,?,?)', email, hashPassword(password), role).lastInsertRowid);
  return { id, email, role };
}
// L'administrateur est créé localement avec des variables d'environnement, jamais par inscription publique.
if (process.env.ADMIN_EMAIL || process.env.ADMIN_PASSWORD) {
  const email = emailValue(process.env.ADMIN_EMAIL);
  const password = passwordValue(process.env.ADMIN_PASSWORD);
  const existing = get('SELECT role FROM users WHERE email = ?', email);
  if (!existing) createUser(email, password, 'admin');
  else if (existing.role !== 'admin') throw new Error('Cet email appartient déjà à un utilisateur normal');
}
function authenticate(req) {
  const header = req.headers.authorization || '';
  if (!/^Bearer [a-f0-9]{64}$/.test(header)) fail(401, 'Connexion requise');
  const token = hashToken(header.slice(7));
  const user = get('SELECT u.id,u.email,u.role FROM sessions s JOIN users u ON u.id=s.user_id WHERE s.token=? AND s.expires>?', token, Date.now());
  if (!user) fail(401, 'Session expirée ou invalide');
  return { ...user, token };
}
function owned(table, id, user) {
  // table provient exclusivement des routes ci-dessous, pas des données HTTP.
  const row = get(`SELECT * FROM ${table} WHERE id=?`, id);
  if (!row || (row.owner_id !== user.id )) fail(404, 'Élément introuvable');
  return row;
}
function readableRecipe(id, user) {
  const row = get('SELECT * FROM recipes WHERE id=?', id);

  if (!row || (row.owner_id !== user.id && !row.is_public)) {
    fail(404, 'Recette introuvable');
  }

  return row;
}
function recipeView(row) {
  // Ne renvoie jamais email, mot de passe, session ni autres données du propriétaire.
  return { id: row.id, title: row.title, description: row.description, is_public: Boolean(row.is_public), owner_id: row.owner_id  };
}
function recipeFields(body) {
  if (typeof body.title !== 'string') {
    fail(400, 'Le titre doit être un texte');
  }

  const title = body.title.trim();

  if (title.length === 0) {
    fail(400, 'Le titre est obligatoire');
  }

  if (title.length > 120) {
    fail(400, 'Le titre ne doit pas dépasser 120 caractères');
  }

  const description = body.description ?? '';

  if (typeof description !== 'string') {
    fail(400, 'La description doit être un texte');
  }

  if (description.trim().length > 4000) {
    fail(400, 'La description est trop longue');
  }

  const isPublic = body.is_public ?? false;

  if (typeof isPublic !== 'boolean') {
    fail(400, 'Visibilite invalide');
  }

  return [title, description.trim(), Number(isPublic)];
}
const routes = [];
function route(method, pattern, handler, auth = true) { routes.push({ method, pattern, handler, auth }); }
route('POST', /^\/api\/auth\/register$/, async ({req}) => {
  const b = await readBody(req);
  // Le rôle envoyé dans la requête est ignoré.
  return [201, createUser(emailValue(b.email), passwordValue(b.password))];
}, false);
route('POST', /^\/api\/auth\/login$/, async ({req}) => {
  const b = await readBody(req);
  const email = emailValue(b.email), password = passwordValue(b.password);
  const user = get('SELECT * FROM users WHERE email=?', email);
  if (!user || !verifyPassword(password, user.password)) fail(401, 'Identifiants incorrects');
  const token = randomBytes(32).toString('hex');
  run('DELETE FROM sessions WHERE expires<=?', Date.now());
  run('INSERT INTO sessions VALUES (?,?,?)', hashToken(token), user.id, Date.now()+86400000);
  return [200, { token, user: { id:user.id, email:user.email, role:user.role } }];
}, false);
route('GET', /^\/api\/auth\/me$/, ({user}) => [200, { id:user.id,email:user.email,role:user.role }]);
route('POST', /^\/api\/auth\/logout$/, ({user}) => { run('DELETE FROM sessions WHERE token=?', user.token); return [204]; });
route('GET', /^\/api\/recipes$/, ({user}) => {
  const recipes = all(
    'SELECT * FROM recipes WHERE owner_id=? OR is_public=1 ORDER BY id DESC',
    user.id
  );

  return [200, recipes.map(recipeView)];
});

route('GET', /^\/api\/recipes\/(\d+)$/, ({user,id}) => {
  const recipe = recipeView(readableRecipe(id,user));

  const ingredients = all(
    `SELECT i.id AS ingredient_id, i.name, i.unit, ri.quantity
     FROM recipe_ingredients ri
     JOIN ingredients i ON i.id = ri.ingredient_id
     WHERE ri.recipe_id=? AND i.owner_id=?
     ORDER BY i.name`,
    id, recipe.owner_id
  );

  return [200, { ...recipe, ingredients }];
});
route('POST', /^\/api\/recipes$/, async ({req,user}) => {
  const values = recipeFields(await readBody(req));
  const id = Number(run('INSERT INTO recipes(owner_id,title,description,is_public) VALUES (?,?,?,?)', user.id,...values).lastInsertRowid);
  return [201, recipeView(get('SELECT * FROM recipes WHERE id=?', id))];
});
route('PUT', /^\/api\/recipes\/(\d+)$/, async ({req,user,id}) => {
  const values = recipeFields(await readBody(req)); owned('recipes',id,user);
  run('UPDATE recipes SET title=?,description=?,is_public=? WHERE id=?',...values,id);
  return [200, recipeView(get('SELECT * FROM recipes WHERE id=?',id))];
});
route('DELETE', /^\/api\/recipes\/(\d+)$/, ({user,id}) => {
  if (user.role !== 'admin') {
    owned('recipes', id, user);
  }

  const result = run('DELETE FROM recipes WHERE id=?', id);

  if (result.changes === 0) {
    fail(404, 'Recette introuvable');
  }

  return [204];
});
route('GET', /^\/api\/ingredients$/, ({user}) => {
  const ingredients = all(
    'SELECT * FROM ingredients WHERE owner_id=? ORDER BY name',
    user.id
  );

  return [200, ingredients];
});

route('POST', /^\/api\/ingredients$/, async ({req,user}) => {
  const body = await readBody(req);
  const name = field(body.name, 'Nom', 120);
  const unit = field(body.unit, 'Unité', 30);

  const id = Number(run(
    'INSERT INTO ingredients(owner_id,name,unit) VALUES (?,?,?)',
    user.id, name, unit
  ).lastInsertRowid);

  return [201, get('SELECT * FROM ingredients WHERE id=?', id)];
});
route('PUT', /^\/api\/ingredients\/(\d+)$/, async ({req,user,id}) => {
  const body = await readBody(req);
  const name = field(body.name, 'Nom', 120);
  const unit = field(body.unit, 'Unité', 30);

  owned('ingredients', id, user);

  run(
    'UPDATE ingredients SET name=?,unit=? WHERE id=? AND owner_id=?',
    name, unit, id, user.id
  );

  return [200, get('SELECT * FROM ingredients WHERE id=?', id)];
});

route('DELETE', /^\/api\/ingredients\/(\d+)$/, ({user,id}) => {
  if (user.role !== 'admin') {
    owned('ingredients', id, user);
  }

  const result = run(
    'DELETE FROM ingredients WHERE id=?',
    id
  );

  if (result.changes === 0) {
    fail(404, 'Ingredient introuvable');
  }

  return [204];
});
route('PUT', /^\/api\/recipes\/(\d+)\/ingredients\/(\d+)$/, async ({req,user,id,subId}) => {
  const body = await readBody(req);
  const amount = quantity(body.quantity);

  owned('recipes', id, user);
  owned('ingredients', subId, user);

  run(
    `INSERT INTO recipe_ingredients(recipe_id,ingredient_id,quantity)
     VALUES (?,?,?)
     ON CONFLICT(recipe_id,ingredient_id)
     DO UPDATE SET quantity=excluded.quantity`,
    id, subId, amount
  );

  return [204];
});

route('DELETE', /^\/api\/recipes\/(\d+)\/ingredients\/(\d+)$/, ({user,id,subId}) => {
  owned('recipes', id, user);
  owned('ingredients', subId, user);

  run(
    'DELETE FROM recipe_ingredients WHERE recipe_id=? AND ingredient_id=?',
    id, subId
  );

  return [204];
});
registerShoppingRoutes({ db, all, get, run, fail, route, owned, readBody, field, quantity });
registerAdminRoutes({ all, fail, route });

const server = http.createServer(async (req,res) => {
  const send = (status,data) => {
    res.writeHead(status, {'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store','X-Content-Type-Options':'nosniff'});
    res.end(status === 204 ? undefined : JSON.stringify(data));
  };
  try {
    const path = new URL(req.url,'http://localhost').pathname;
    if (req.method === 'GET' && path === '/api/health') return send(200,{ok:true});
    for (const r of routes) {
      const match = r.pattern.exec(path);
      if (r.method !== req.method || !match) continue;
      const user = r.auth ? authenticate(req) : null;
      const id = match[1] ? positiveId(Number(match[1])) : undefined;
      const subId = match[2] ? positiveId(Number(match[2])) : undefined;
      const [status,data] = await r.handler({req,user,id,subId});
      return send(status,data);
    }
    send(404,{error:'Route introuvable'});
  } catch (error) {
    if (!error.status) console.error(error);
    send(error.status || 500,{error:error.status ? error.message : 'Erreur interne'});
  }
});
server.listen(Number(process.env.PORT || 3001), '127.0.0.1', () => console.log('API démarrée sur le port '+(process.env.PORT || 3001)));
