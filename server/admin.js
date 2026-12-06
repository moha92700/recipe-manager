
export function registerAdminRoutes({ all, fail, route }) {

  route('GET', /^\/api\/admin\/overview$/, ({ user }) => {

    if (user.role !== 'admin') {
      fail(403, 'Acces reserve aux administrateurs');
    }

    const users = all(
      'SELECT id, email, role FROM users ORDER BY id'
    );

    const recipes = all(
      'SELECT id, title, description, owner_id, is_public FROM recipes ORDER BY id DESC'
    );

    const ingredients = all(
      'SELECT id, name, unit, owner_id FROM ingredients ORDER BY id DESC'
    );

    const lists = all(
      'SELECT id, name, owner_id FROM shopping_lists ORDER BY id DESC'
    );

    return [200, {
      users,
      recipes,
      ingredients,
      lists
    }];
  });
}
