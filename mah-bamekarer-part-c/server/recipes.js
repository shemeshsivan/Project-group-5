/* =========================================================
   recipes.js – מרכיבים, חיפוש מתכונים ופרטי מתכון
   השירות המרכזי: searchRecipes
   אחוז התאמה = (מרכיבי המתכון שיש למשתמש ÷ כל מרכיבי המתכון) × 100
   ========================================================= */
const sql = require('./db.js');
const check = require('./validation.js');
const { databaseError } = require('./responses.js');

const MATCH_THRESHOLD = 70;     // סף ההתאמה לתוצאות הראשיות
const MIN_MAIN_RESULTS = 3;     // מתחת למספר הזה מוצגות גם הצעות קרובות
const MAX_NEAR_RESULTS = 3;

/* תנאי SQL לכל העדפה תזונתית. MAX(is_meat) = 0 פירושו: באף מרכיב של המתכון אין בשר.
   הטקסטים קבועים בקוד. הקלט של המשתמש רק בוחר מביניהם, ולא נכנס לשאילתה. */
const DIET_CONDITIONS = {
  'vegetarian': 'MAX(i.is_meat) = 0',
  'vegan': `MAX(i.is_meat) = 0 AND MAX(i.is_fish) = 0 AND MAX(i.is_dairy) = 0
            AND MAX(i.is_egg) = 0 AND MAX(i.is_honey) = 0`,
  'gluten-free': 'MAX(i.is_gluten) = 0',
  'dairy-free': 'MAX(i.is_dairy) = 0',
  'kosher': 'NOT (MAX(i.is_meat) = 1 AND MAX(i.is_dairy) = 1)'
};

// הדירוג הממוצע ומספר המדרגים של כל מתכון – משותף לכמה שאילתות
const RATING_COLUMNS = `
  (SELECT ROUND(AVG(rating), 1) FROM reviews WHERE recipe_id = r.id) AS ratingAverage,
  (SELECT COUNT(*) FROM reviews WHERE recipe_id = r.id) AS ratingCount`;

// GET /api/ingredients – קטלוג המרכיבים להשלמה האוטומטית ולכפתורים
function getIngredients(req, res) {
  sql.query('SELECT * FROM ingredients ORDER BY id', (err, rows) => {
    if (err) return databaseError(res, err);
    const ingredients = [];
    for (const row of rows) {
      ingredients.push({
        name: row.name, emoji: row.emoji, common: row.is_common === 1,
        meat: row.is_meat === 1, fish: row.is_fish === 1, dairy: row.is_dairy === 1,
        egg: row.is_egg === 1, gluten: row.is_gluten === 1, honey: row.is_honey === 1
      });
    }
    res.json(ingredients);
  });
}

// "א,ב,ב" ← ["א", "ב"]: מפריד לפי פסיקים, מוריד רווחים, ריקים וכפילויות
function parseList(text) {
  const list = [];
  for (const part of text.split(',')) {
    const value = part.trim();
    if (value !== '' && !list.includes(value)) {
      list.push(value);
    }
  }
  return list;
}

/* GET /api/recipes?ingredients=ביצים,בצל&meal=any&style=any&diets=kosher
   שלבים: בדיקת הקלט ← בדיקה שהמרכיבים מוכרים ← חיפוש וחישוב התאמה
   ← מה יש ומה חסר בכל מתכון ← חלוקה לתוצאות ראשיות והצעות קרובות */
function searchRecipes(req, res) {
  const { ingredients = '', meal = 'any', style = 'any', diets = '' } = req.query;
  if (typeof ingredients !== 'string' || typeof diets !== 'string') {
    return res.status(400).json({ error: 'פרטי החיפוש אינם תקינים' });
  }
  const userIngredients = parseList(ingredients);
  const dietList = parseList(diets);

  if (userIngredients.length === 0) {
    return res.status(400).json({ error: 'יש לבחור לפחות מרכיב אחד' });
  }
  const error = check.firstError([
    check.checkMeal(meal), check.checkStyle(style), check.checkDiets(dietList)
  ]);
  if (error !== '') {
    return res.status(400).json({ error });
  }

  // IN (?) עם מערך: mysql2 מחליף את ה-? ברשימת הערכים, בצורה בטוחה
  sql.query('SELECT name FROM ingredients WHERE name IN (?)', [userIngredients], (err, knownRows) => {
    if (err) return databaseError(res, err);
    if (knownRows.length < userIngredients.length) {
      return res.status(400).json({ error: 'אחד המרכיבים אינו מוכר במערכת' });
    }
    findMatches(userIngredients, meal, style, dietList, (err, matches) => {
      if (err) return databaseError(res, err);
      const { main, near } = splitResults(matches);
      addIngredientsToResults(main.concat(near), userIngredients, (err) => {
        if (err) return databaseError(res, err);
        res.json({ main, near });
      });
    });
  });
}

/* השאילתה המרכזית: JOIN בין המתכונים למרכיבים שלהם.
   GROUP BY r.id  – שורה אחת לכל מתכון
   COUNT(*)       – כמה מרכיבים יש במתכון
   SUM(... IN ...) – כמה מהם יש למשתמש (כל התאמה נספרת כ-1)
   HAVING         – סינון אחרי הקיבוץ: לפחות מרכיב אחד, והעדפות התזונה */
function findMatches(userIngredients, meal, style, dietList, callback) {
  let dietSql = '';
  for (const diet of dietList) {
    dietSql += ' AND ' + DIET_CONDITIONS[diet];
  }
  const query = `
    SELECT r.id, r.name, r.image, r.emoji, r.meals, r.style, r.difficulty, r.time, r.servings,
           COUNT(*) AS totalCount,
           SUM(i.name IN (?)) AS haveCount,
           ROUND(SUM(i.name IN (?)) / COUNT(*) * 100) AS percent,
           ${RATING_COLUMNS}
    FROM recipes r
    JOIN recipe_ingredients ri ON ri.recipe_id = r.id
    JOIN ingredients i ON i.id = ri.ingredient_id
    WHERE (? = 'any' OR FIND_IN_SET(?, r.meals) > 0)
      AND (? = 'any' OR r.style = ?)
    GROUP BY r.id
    HAVING haveCount > 0 ${dietSql}
    ORDER BY percent DESC, r.id`;
  sql.query(query, [userIngredients, userIngredients, meal, meal, style, style], callback);
}

// ראשיות: 70% ומעלה. אם יש פחות מ-3 – מוסיפים עד 3 הצעות קרובות
function splitResults(matches) {
  const main = [];
  const near = [];
  for (const recipe of matches) {
    recipe.meals = recipe.meals.split(',');
    if (recipe.percent >= MATCH_THRESHOLD) {
      main.push(recipe);
    }
  }
  if (main.length < MIN_MAIN_RESULTS) {
    for (const recipe of matches) {
      if (recipe.percent < MATCH_THRESHOLD && near.length < MAX_NEAR_RESULTS) {
        near.push(recipe);
      }
    }
  }
  return { main, near };
}

// מוסיפה לכל תוצאה את רשימות have (יש למשתמש) ו-missing (חסר)
function addIngredientsToResults(results, userIngredients, callback) {
  if (results.length === 0) {
    return callback(null);
  }
  const ids = [];
  for (const recipe of results) {
    ids.push(recipe.id);
    recipe.have = [];
    recipe.missing = [];
  }
  const query = `
    SELECT ri.recipe_id AS recipeId, i.name, i.emoji
    FROM recipe_ingredients ri
    JOIN ingredients i ON i.id = ri.ingredient_id
    WHERE ri.recipe_id IN (?)
    ORDER BY ri.recipe_id, ri.position`;
  sql.query(query, [ids], (err, rows) => {
    if (err) return callback(err);
    for (const row of rows) {
      const recipe = results.find((item) => item.id === row.recipeId);
      const ingredient = { name: row.name, emoji: row.emoji };
      if (userIngredients.includes(row.name)) {
        recipe.have.push(ingredient);
      } else {
        recipe.missing.push(ingredient);
      }
    }
    callback(null);
  });
}

// GET /api/recipes/:id – מתכון מלא: פרטים, מצרכים ושלבי הכנה
function getRecipe(req, res) {
  const id = check.parseId(req.params.id);
  if (id === null) {
    return res.status(400).json({ error: 'מזהה המתכון אינו תקין' });
  }
  const recipeQuery = `SELECT r.*, ${RATING_COLUMNS} FROM recipes r WHERE r.id = ?`;
  sql.execute(recipeQuery, [id], (err, recipeRows) => {
    if (err) return databaseError(res, err);
    if (recipeRows.length === 0) {
      return res.status(404).json({ error: 'המתכון לא נמצא' });
    }
    const recipe = recipeRows[0];
    recipe.meals = recipe.meals.split(',');
    recipe.basics = recipe.basics.split('\n');     // כל מרכיב יסוד נשמר בשורה נפרדת

    const ingredientsQuery = `
      SELECT i.name, i.emoji, ri.amount,
             i.is_meat AS meat, i.is_fish AS fish, i.is_dairy AS dairy,
             i.is_egg AS egg, i.is_gluten AS gluten, i.is_honey AS honey
      FROM recipe_ingredients ri
      JOIN ingredients i ON i.id = ri.ingredient_id
      WHERE ri.recipe_id = ?
      ORDER BY ri.position`;
    sql.execute(ingredientsQuery, [id], (err, ingredientRows) => {
      if (err) return databaseError(res, err);
      recipe.ingredients = ingredientRows;

      const stepsQuery = 'SELECT instruction FROM recipe_steps WHERE recipe_id = ? ORDER BY step_number';
      sql.execute(stepsQuery, [id], (err, stepRows) => {
        if (err) return databaseError(res, err);
        recipe.steps = stepRows.map((row) => row.instruction);
        res.json(recipe);
      });
    });
  });
}

module.exports = { getIngredients, searchRecipes, getRecipe, RATING_COLUMNS };
