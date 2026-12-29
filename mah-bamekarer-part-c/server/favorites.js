/* =========================================================
   favorites.js – המתכונים השמורים של המשתמש המחובר
   המועדפים נשמרים לפי user_id, ולכן לכל משתמש רשימה משלו.
   ========================================================= */
const sql = require('./db.js');
const check = require('./validation.js');
const { RATING_COLUMNS } = require('./recipes.js');
const { databaseError } = require('./responses.js');

// GET /api/favorites
function getFavorites(req, res) {
  const query = `
    SELECT r.id, r.name, r.image, r.emoji, r.meals, r.style, r.difficulty, r.time, r.servings,
           ${RATING_COLUMNS}
    FROM favorites f
    JOIN recipes r ON r.id = f.recipe_id
    WHERE f.user_id = ?
    ORDER BY f.created_at, r.id`;
  sql.execute(query, [req.user.id], (err, rows) => {
    if (err) return databaseError(res, err);
    for (const recipe of rows) {
      recipe.meals = recipe.meals.split(',');
    }
    res.json(rows);
  });
}

// POST /api/favorites – body: { recipeId }
function addFavorite(req, res) {
  const recipeId = check.parseId((req.body || {}).recipeId);
  if (recipeId === null) {
    return res.status(400).json({ error: 'מזהה המתכון אינו תקין' });
  }
  sql.execute('INSERT INTO favorites (user_id, recipe_id) VALUES (?, ?)', [req.user.id, recipeId], (err) => {
    // ה-FOREIGN KEY דוחה מתכון שלא קיים, וה-PRIMARY KEY דוחה שמירה כפולה
    if (err && err.code === 'ER_NO_REFERENCED_ROW_2') {
      return res.status(404).json({ error: 'המתכון לא נמצא' });
    }
    if (err && err.code === 'ER_DUP_ENTRY') {
      return res.status(409).json({ error: 'המתכון כבר שמור במועדפים' });
    }
    if (err) return databaseError(res, err);
    res.status(201).json({ message: 'המתכון נשמר במועדפים', recipeId });
  });
}

// DELETE /api/favorites/:recipeId
function removeFavorite(req, res) {
  const recipeId = check.parseId(req.params.recipeId);
  if (recipeId === null) {
    return res.status(400).json({ error: 'מזהה המתכון אינו תקין' });
  }
  sql.execute('DELETE FROM favorites WHERE user_id = ? AND recipe_id = ?', [req.user.id, recipeId], (err, result) => {
    if (err) return databaseError(res, err);
    if (result.affectedRows === 0) {
      return res.status(404).json({ error: 'המתכון לא נמצא במועדפים שלך' });
    }
    res.json({ message: 'המתכון הוסר מהמועדפים', recipeId });
  });
}

module.exports = { getFavorites, addFavorite, removeFavorite };
