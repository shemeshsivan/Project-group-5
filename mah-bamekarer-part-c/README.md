# מה במקרר? – חלק ג': אפליקציה מלאה (לקוח, שרת ובסיס נתונים)

מגישות: מאיה נאור, סיון שמש, ליאל בליה

## מה צריך להיות מותקן
- **Node.js** גרסה 22 ומעלה (נבנה עם Express 5)
- **MySQL Server** גרסה 8 ומעלה, פועל על אותו מחשב

## התקנה והפעלה
1. מחלצים את קובץ ה-ZIP, ופותחים את התיקייה `mah-bamekarer` ב-VS Code.
2. פותחים טרמינל (Terminal ← New Terminal) ויוצרים את קובץ ההגדרות:
   ```
   copy .env.example .env
   ```
   (ב-Mac / Linux: `cp .env.example .env`)
3. פותחים את `.env`, וכותבים בין המירכאות את סיסמת ה-MySQL שלכם. אם המשתמש אינו `root`, משנים גם את `DB_USER`. שומרים.
4. מתקינים את החבילות (Express ו-mysql2):
   ```
   npm install
   ```
5. יוצרים את בסיס הנתונים, הטבלאות והנתונים (פעם אחת בלבד):
   ```
   npm run setup-db
   ```
6. מפעילים את השרת:
   ```
   npm start
   ```
   אמור להופיע `Connected to MySQL, 30 recipes` ואז `Listening on http://localhost:3000`.
7. פותחים בדפדפן את **http://localhost:3000** ונרשמים בטופס "יצירת חשבון חדש".

לעצירת השרת: `Ctrl+C` בטרמינל. הנתונים נשארים בבסיס הנתונים גם אחרי הפעלה מחדש.

## אם משהו לא עובד
| מה מופיע | מה עושים |
|---|---|
| `running scripts is disabled` | כותבים `npm.cmd` במקום `npm` |
| `Access denied for user` | הסיסמה ב-`.env` שגויה |
| `ECONNREFUSED` | MySQL לא פועל. מפעילים את השירות שלו |
| `Unknown database` | לא הורץ `npm run setup-db` |
| `EADDRINUSE` | השרת כבר פועל בטרמינל אחר |
| האתר מציג "אין חיבור לשרת" | השרת לא פועל, או שהאתר נפתח דרך Live Server במקום http://localhost:3000 |

אפשר גם ליצור את בסיס הנתונים ידנית: מריצים ב-MySQL את `database/schema.sql` ואז את `database/data.sql`.

## מבנה התיקיות
```
app.js                  נקודת הכניסה: middleware ורשימת ה-Routes
package.json            התלויות ופקודות ההפעלה
.env.example            תבנית לקובץ .env (שם משתמש וסיסמה של MySQL)
database/
  schema.sql            יצירת בסיס הנתונים והטבלאות
  data.sql              39 מרכיבים ו-30 מתכונים
  setup.js              מריץ את שני קובצי ה-SQL
server/                 צד השרת
  db.config.js, db.js   פרטי החיבור והחיבור ל-MySQL
  auth.js               סיסמאות (hash) ובדיקת התחברות
  users.js              הרשמה, התחברות, פרופיל והעדפות
  recipes.js            מרכיבים, חיפוש והתאמה, פרטי מתכון
  favorites.js          מועדפים
  reviews.js            דירוגים ותגובות
  validation.js         בדיקות תקינות לקלט
  responses.js          תשובה אחידה לשגיאת בסיס נתונים
tests/
  console-tests.md      הוראות וקוד להרצת ארבע הבדיקות
public/                 צד הלקוח
  *.html                חמשת עמודי האתר
  css/                  עיצוב משותף וקובץ לכל עמוד
  js/api.js             התקשורת עם השרת (fetch)
  js/common.js          פונקציות משותפות
  js/*.js               קובץ לכל עמוד, ו-reviews.js לדירוגים
  images/               תמונות המתכונים והלוגו
```
