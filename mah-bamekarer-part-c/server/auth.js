/* =========================================================
   auth.js – סיסמאות וזיהוי המשתמש המחובר
   - הסיסמה לא נשמרת כמו שהיא, אלא כ-hash: תוצאה של חישוב חד-כיווני.
   - salt הוא טקסט אקראי שמתווסף לכל סיסמה, כך שלשני משתמשים
     עם אותה סיסמה יהיה hash שונה.
   - בהתחברות השרת יוצר token אקראי. הדפדפן שולח אותו בכל בקשה
     בכותרת Authorization, וכך השרת יודע מי המשתמש.
   ========================================================= */
const crypto = require('node:crypto');
const sql = require('./db.js');
const { databaseError } = require('./responses.js');

const HASH_LENGTH = 64;

// יוצר salt חדש ומחשב hash. callback מקבל (err, hash, salt)
function hashPassword(password, callback) {
  const salt = crypto.randomBytes(16).toString('hex');
  crypto.scrypt(password, salt, HASH_LENGTH, (err, hash) => {
    if (err) return callback(err);
    callback(null, hash.toString('hex'), salt);
  });
}

// מחשב שוב את ה-hash עם אותו salt ומשווה. callback מקבל (err, isCorrect)
function verifyPassword(password, savedHash, salt, callback) {
  crypto.scrypt(password, salt, HASH_LENGTH, (err, hash) => {
    if (err) return callback(err);
    callback(null, hash.toString('hex') === savedHash);
  });
}

// שומר התחברות חדשה. callback מקבל (err, token)
function createSession(userId, callback) {
  const token = crypto.randomBytes(32).toString('hex');
  sql.execute('INSERT INTO sessions (token, user_id) VALUES (?, ?)', [token, userId], (err) => {
    callback(err, token);
  });
}

/* Middleware: רץ לפני Routes שדורשים התחברות.
   מזהה את המשתמש לפי ה-token ושומר אותו ב-req.user.
   בלי token תקין הבקשה נעצרת כאן עם קוד 401. */
function requireLogin(req, res, next) {
  const token = req.headers.authorization || '';
  const query = `
    SELECT users.id, users.name, users.email, users.diets, users.default_meal
    FROM sessions
    JOIN users ON users.id = sessions.user_id
    WHERE sessions.token = ?`;
  sql.execute(query, [token], (err, rows) => {
    if (err) return databaseError(res, err);
    if (rows.length === 0) {
      return res.status(401).json({ error: 'יש להתחבר כדי לבצע את הפעולה' });
    }
    req.user = rows[0];
    req.token = token;
    next();
  });
}

module.exports = { hashPassword, verifyPassword, createSession, requireLogin };
