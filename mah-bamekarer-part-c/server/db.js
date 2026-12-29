/* db.js – החיבור ל-MySQL. שאר הקבצים מייבאים אותו כדי לשלוח שאילתות.
   createPool פועל כמו createConnection, אבל פותח חיבור חדש אם הקודם נותק
   (למשל אחרי שהמחשב היה במצב שינה). */
const mysql = require('mysql2');
const dbConfig = require('./db.config.js');

const pool = mysql.createPool({
  host: dbConfig.HOST,
  user: dbConfig.USER,
  password: dbConfig.PASSWORD,
  database: dbConfig.DB,
  allowPublicKeyRetrieval: dbConfig.ALLOW_KEY,
  charset: 'utf8mb4',        // עברית ואימוג'י
  decimalNumbers: true       // SUM ו-AVG חוזרים כמספר ולא כטקסט
});

module.exports = pool;
