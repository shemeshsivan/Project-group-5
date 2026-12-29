// פרטי החיבור ל-MySQL. שם המשתמש והסיסמה מגיעים ממשתני סביבה (קובץ .env),
// כדי שהסיסמה לא תופיע בקוד.
module.exports = {
  HOST: 'localhost',
  USER: process.env.DB_USER,
  PASSWORD: process.env.DB_PASSWORD,
  DB: 'mah_bamekarer',
  // MySQL 8 ומעלה מצפין את הסיסמה בזמן ההתחברות בעזרת מפתח ציבורי שהשרת שלו שולח.
  // mysql2 חוסם קבלת מפתח כזה כברירת מחדל, כי ברשת זרה אפשר לזייף אותו.
  // כאן זה בטוח, כי MySQL נמצא על אותו מחשב (localhost).
  ALLOW_KEY: true
};
