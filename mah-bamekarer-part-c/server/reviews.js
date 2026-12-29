/* =========================================================
   reviews.js – דירוגים ותגובות על מתכונים
   המידע משותף: דירוג של משתמש אחד משפיע על הממוצע שכולם רואים.
   כללים: דירוג אחד לכל משתמש בכל מתכון, ואפשר לשנות או למחוק
   רק את הדירוג של עצמך.
   ========================================================= */
const sql = require('./db.js');
const check = require('./validation.js');
const { databaseError } = require('./responses.js');

// GET /api/recipes/:id/reviews – ממוצע, כמות וכל התגובות, מהחדשה לישנה
function getReviews(req, res) {
  const recipeId = check.parseId(req.params.id);
  if (recipeId === null) {
    return res.status(400).json({ error: 'מזהה המתכון אינו תקין' });
  }
  /* LEFT JOIN מחזיר את המתכון גם כשאין לו דירוגים (עם reviewId ריק).
     כך מבדילים בין "אין עדיין דירוגים" (200) לבין "אין מתכון כזה" (404) */
  const query = `
    SELECT v.id AS reviewId, v.rating, v.comment, v.updated_at AS updatedAt, v.user_id AS userId, u.name AS userName
    FROM recipes r
    LEFT JOIN reviews v ON v.recipe_id = r.id
    LEFT JOIN users u ON u.id = v.user_id
    WHERE r.id = ?
    ORDER BY v.updated_at DESC, v.id DESC`;
  sql.execute(query, [recipeId], (err, rows) => {
    if (err) return databaseError(res, err);
    if (rows.length === 0) {
      return res.status(404).json({ error: 'המתכון לא נמצא' });
    }
    const reviews = [];
    let sum = 0;
    for (const row of rows) {
      if (row.reviewId !== null) {
        reviews.push({
          id: row.reviewId, rating: row.rating, comment: row.comment,
          updatedAt: row.updatedAt,
          userId: row.userId, userName: row.userName
        });
        sum += row.rating;
      }
    }
    const average = reviews.length === 0 ? null : Math.round(sum / reviews.length * 10) / 10;
    res.json({ average, count: reviews.length, reviews });
  });
}

// בדיקת הדירוג והתגובה – משותפת להוספה ולעדכון
function checkReview(rating, comment) {
  return check.firstError([check.checkRating(rating), check.checkComment(comment)]);
}

// POST /api/recipes/:id/reviews – body: { rating, comment }
function addReview(req, res) {
  const recipeId = check.parseId(req.params.id);
  if (recipeId === null) {
    return res.status(400).json({ error: 'מזהה המתכון אינו תקין' });
  }
  const { rating, comment = '' } = req.body || {};
  const error = checkReview(rating, comment);
  if (error !== '') {
    return res.status(400).json({ error });
  }
  const query = 'INSERT INTO reviews (user_id, recipe_id, rating, comment) VALUES (?, ?, ?, ?)';
  sql.execute(query, [req.user.id, recipeId, rating, comment.trim()], (err, result) => {
    if (err && err.code === 'ER_NO_REFERENCED_ROW_2') {
      return res.status(404).json({ error: 'המתכון לא נמצא' });
    }
    if (err && err.code === 'ER_DUP_ENTRY') {
      return res.status(409).json({ error: 'כבר דירגת את המתכון הזה. אפשר לעדכן את הדירוג הקיים' });
    }
    if (err) return databaseError(res, err);
    res.status(201).json({ id: result.insertId, rating, comment: comment.trim() });
  });
}

/* PUT /api/reviews/:id – body: { rating, comment }
   התנאי user_id = ? מוודא שמעדכנים רק דירוג של המשתמש עצמו */
function updateReview(req, res) {
  const reviewId = check.parseId(req.params.id);
  if (reviewId === null) {
    return res.status(400).json({ error: 'מזהה הדירוג אינו תקין' });
  }
  const { rating, comment = '' } = req.body || {};
  const error = checkReview(rating, comment);
  if (error !== '') {
    return res.status(400).json({ error });
  }
  const query = 'UPDATE reviews SET rating = ?, comment = ? WHERE id = ? AND user_id = ?';
  sql.execute(query, [rating, comment.trim(), reviewId, req.user.id], (err, result) => {
    if (err) return databaseError(res, err);
    if (result.affectedRows === 0) {
      return res.status(404).json({ error: 'לא נמצא דירוג שלך לעדכון' });
    }
    res.json({ id: reviewId, rating, comment: comment.trim() });
  });
}

// DELETE /api/reviews/:id
function deleteReview(req, res) {
  const reviewId = check.parseId(req.params.id);
  if (reviewId === null) {
    return res.status(400).json({ error: 'מזהה הדירוג אינו תקין' });
  }
  sql.execute('DELETE FROM reviews WHERE id = ? AND user_id = ?', [reviewId, req.user.id], (err, result) => {
    if (err) return databaseError(res, err);
    if (result.affectedRows === 0) {
      return res.status(404).json({ error: 'לא נמצא דירוג שלך למחיקה' });
    }
    res.json({ message: 'הדירוג נמחק' });
  });
}

module.exports = { getReviews, addReview, updateReview, deleteReview };
