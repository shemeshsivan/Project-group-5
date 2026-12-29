/* =========================================================
   app.js – נקודת הכניסה של השרת
   1. מפעיל Express ומגדיר middleware.
   2. מחבר כל Route (שיטת HTTP + כתובת) לפונקציה שמטפלת בו.
      הפונקציות עצמן נמצאות בתיקייה server, קובץ לכל נושא.
   3. מטפל בכתובות שלא קיימות ובשגיאות לא צפויות.
   ========================================================= */
const express = require('express');
const path = require('node:path');

const sql = require('./server/db.js');
const auth = require('./server/auth.js');
const users = require('./server/users.js');
const recipes = require('./server/recipes.js');
const favorites = require('./server/favorites.js');
const reviews = require('./server/reviews.js');

const app = express();
const port = 3000;

// ---------- Middleware (רץ לפני ה-Routes, לפי הסדר) ----------
app.use((req, res, next) => {
  console.log(req.method, req.path);      // תיעוד כל בקשה בטרמינל
  next();
});
app.use(express.json());                  // הופך גוף בקשה בפורמט JSON ל-req.body
app.use(express.static(path.join(__dirname, 'public')));   // קובצי צד הלקוח

// ---------- משתמשים והתחברות ----------
app.post('/api/users', users.register);
app.post('/api/login', users.login);
app.post('/api/logout', auth.requireLogin, users.logout);
app.get('/api/profile', auth.requireLogin, users.getProfile);
app.put('/api/profile/preferences', auth.requireLogin, users.updatePreferences);

// ---------- מרכיבים ומתכונים ----------
app.get('/api/ingredients', recipes.getIngredients);
app.get('/api/recipes', recipes.searchRecipes);            // השירות המרכזי
app.get('/api/recipes/:id', recipes.getRecipe);

// ---------- מועדפים ----------
app.get('/api/favorites', auth.requireLogin, favorites.getFavorites);
app.post('/api/favorites', auth.requireLogin, favorites.addFavorite);
app.delete('/api/favorites/:recipeId', auth.requireLogin, favorites.removeFavorite);

// ---------- דירוגים ותגובות ----------
app.get('/api/recipes/:id/reviews', reviews.getReviews);
app.post('/api/recipes/:id/reviews', auth.requireLogin, reviews.addReview);
app.put('/api/reviews/:id', auth.requireLogin, reviews.updateReview);
app.delete('/api/reviews/:id', auth.requireLogin, reviews.deleteReview);

// ---------- כתובת שלא מתאימה לאף Route ----------
app.use((req, res) => {
  res.status(404).json({ error: 'הכתובת המבוקשת לא נמצאה' });
});

// ---------- טיפול בשגיאות (middleware עם 4 פרמטרים) ----------
app.use((err, req, res, next) => {
  // שגיאה שמקורה בבקשה עצמה, למשל JSON פגום או כתובת לא חוקית
  if (err.status >= 400 && err.status < 500) {
    return res.status(400).json({ error: 'הבקשה אינה תקינה' });
  }
  console.error(err);                     // הפרטים נשארים בשרת, לא נשלחים למשתמש
  res.status(500).json({ error: 'אירעה שגיאה בשרת. נסו שוב מאוחר יותר' });
});

// ---------- הפעלה: קודם בודקים שבסיס הנתונים זמין ----------
sql.query('SELECT COUNT(*) AS count FROM recipes', (err, rows) => {
  if (err) {
    console.error('אין חיבור לבסיס הנתונים:', err.message);
    console.error('בדקו ש-MySQL פועל, שהסיסמה בקובץ .env נכונה, ושהרצתם npm run setup-db');
    process.exit(1);
  }
  console.log('Connected to MySQL,', rows[0].count, 'recipes');
  app.listen(port, (error) => {
    if (error) {
      console.error('השרת לא עלה. ייתכן שהוא כבר פועל בחלון אחר:', error.message);
      process.exit(1);
    }
    console.log('Listening on http://localhost:' + port);
  });
});
