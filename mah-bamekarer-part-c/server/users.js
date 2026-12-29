/* =========================================================
   users.js – הרשמה, התחברות, התנתקות, פרופיל והעדפות
   ========================================================= */
const sql = require('./db.js');
const auth = require('./auth.js');
const check = require('./validation.js');
const { databaseError } = require('./responses.js');

// העמודה diets היא מסוג SET, ומגיעה מ-MySQL כטקסט: "vegan,kosher"
function dietsToArray(text) {
  return text === '' ? [] : text.split(',');
}

// פרטי המשתמש שנשלחים לדפדפן (בלי ה-hash של הסיסמה)
function publicUser(user) {
  return {
    id: user.id,
    name: user.name,
    email: user.email,
    diets: dietsToArray(user.diets),
    defaultMeal: user.default_meal
  };
}

// טבעוני הוא תמיד גם צמחוני
function completeDiets(diets) {
  if (diets.includes('vegan') && !diets.includes('vegetarian')) {
    return ['vegetarian', ...diets];
  }
  return diets;
}

// POST /api/users – הרשמה. body: { name, email, password, diets }
function register(req, res) {
  const { name, email, password, diets = [] } = req.body || {};
  const error = check.firstError([
    check.checkName(name), check.checkEmail(email),
    check.checkPassword(password), check.checkDiets(diets)
  ]);
  if (error !== '') {
    return res.status(400).json({ error });
  }

  auth.hashPassword(password, (err, hash, salt) => {
    if (err) return databaseError(res, err);

    const query = `INSERT INTO users (name, email, password_hash, password_salt, diets)
                   VALUES (?, ?, ?, ?, ?)`;
    const dietsText = completeDiets(diets).join(',');
    sql.execute(query, [name.trim(), email, hash, salt, dietsText], (err, result) => {
      // העמודה email מוגדרת UNIQUE, ולכן MySQL דוחה אימייל שכבר רשום
      if (err && err.code === 'ER_DUP_ENTRY') {
        return res.status(409).json({ error: 'כבר קיים חשבון עם האימייל הזה' });
      }
      if (err) return databaseError(res, err);

      auth.createSession(result.insertId, (err, token) => {
        if (err) return databaseError(res, err);
        const user = { id: result.insertId, name: name.trim(), email, diets: dietsText, default_meal: 'any' };
        res.status(201).json({ token, user: publicUser(user) });
      });
    });
  });
}

// POST /api/login – התחברות. body: { email, password }
function login(req, res) {
  const { email, password } = req.body || {};
  if (typeof email !== 'string' || typeof password !== 'string' || email === '' || password === '') {
    return res.status(400).json({ error: 'יש להזין אימייל וסיסמה' });
  }
  // אותה הודעה בשני המקרים, כדי לא לגלות אם האימייל רשום במערכת
  const wrongDetails = { error: 'האימייל או הסיסמה שגויים' };

  sql.execute('SELECT * FROM users WHERE email = ?', [email], (err, rows) => {
    if (err) return databaseError(res, err);
    if (rows.length === 0) {
      return res.status(401).json(wrongDetails);
    }
    const user = rows[0];
    auth.verifyPassword(password, user.password_hash, user.password_salt, (err, isCorrect) => {
      if (err) return databaseError(res, err);
      if (!isCorrect) {
        return res.status(401).json(wrongDetails);
      }
      auth.createSession(user.id, (err, token) => {
        if (err) return databaseError(res, err);
        res.json({ token, user: publicUser(user) });
      });
    });
  });
}

// POST /api/logout – מוחק את ההתחברות, וה-token מפסיק לעבוד
function logout(req, res) {
  sql.execute('DELETE FROM sessions WHERE token = ?', [req.token], (err) => {
    if (err) return databaseError(res, err);
    res.json({ message: 'התנתקת בהצלחה' });
  });
}

// GET /api/profile – פרטי המשתמש המחובר (requireLogin כבר שלף אותם)
function getProfile(req, res) {
  res.json(publicUser(req.user));
}

// PUT /api/profile/preferences – עדכון העדפות. body: { diets, defaultMeal }
function updatePreferences(req, res) {
  const { diets, defaultMeal } = req.body || {};
  const error = check.firstError([check.checkDiets(diets), check.checkMeal(defaultMeal)]);
  if (error !== '') {
    return res.status(400).json({ error });
  }
  const fullDiets = completeDiets(diets);
  sql.execute('UPDATE users SET diets = ?, default_meal = ? WHERE id = ?',
    [fullDiets.join(','), defaultMeal, req.user.id], (err) => {
      if (err) return databaseError(res, err);
      res.json({ message: 'ההעדפות נשמרו', diets: fullDiets, defaultMeal });
    });
}

module.exports = { register, login, logout, getProfile, updatePreferences };
