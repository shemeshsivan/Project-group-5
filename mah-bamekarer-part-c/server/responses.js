// responses.js – תשובה אחידה לשגיאת בסיס נתונים.
// הפרטים נכתבים בטרמינל בלבד; המשתמש מקבל הודעה כללית, בלי מידע פנימי.
function databaseError(res, err) {
  console.error(err);
  res.status(500).json({ error: 'אירעה שגיאה בשרת. נסו שוב מאוחר יותר' });
}

module.exports = { databaseError };
