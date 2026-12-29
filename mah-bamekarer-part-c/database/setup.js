/* setup.js – יוצר את בסיס הנתונים: מריץ את schema.sql (טבלאות)
   ואז את data.sql (מרכיבים ומתכונים). הפעלה: npm run setup-db
   אפשר להריץ שוב בבטחה: טבלאות ונתונים שכבר קיימים לא נמחקים. */
const fs = require('node:fs');
const path = require('node:path');
const mysql = require('mysql2');
const dbConfig = require('../server/db.config.js');

const connection = mysql.createConnection({
  host: dbConfig.HOST,
  user: dbConfig.USER,
  password: dbConfig.PASSWORD,
  allowPublicKeyRetrieval: dbConfig.ALLOW_KEY,
  charset: 'utf8mb4',
  multipleStatements: true     // מאפשר להריץ קובץ SQL שלם. מופעל רק כאן, לא בשרת עצמו
});

const schema = fs.readFileSync(path.join(__dirname, 'schema.sql'), 'utf8');
const data = fs.readFileSync(path.join(__dirname, 'data.sql'), 'utf8');

connection.query(schema + '\n' + data, (err) => {
  if (err) {
    console.error('יצירת בסיס הנתונים נכשלה:', err.message);
    console.error('בדקו ש-MySQL פועל ושהסיסמה בקובץ .env נכונה');
    process.exitCode = 1;
  } else {
    console.log('בסיס הנתונים mah_bamekarer מוכן');
  }
  connection.destroy();
});
