# הרצת ארבע הבדיקות

הבדיקות מתאימות לפרק 4 במסמך ההגשה. לפני שמתחילים:
1. מפעילים את השרת (`npm start`) ופותחים את http://localhost:3000.
2. יוצרים שני חשבונות שונים בטופס ההרשמה (נדרשים לבדיקה 4).
3. לוחצים `F12`. בלשונית **Network**, עם הסינון **Fetch/XHR**, רואים כל בקשה ואת קוד התשובה שלה.

אם הדפדפן חוסם הדבקה ב-Console, מקלידים `allow pasting` ולוחצים Enter.

## בדיקה 1: חיפוש תקין
מתחברים, בוחרים ביצים, עגבנייה ובצל (בלי העדפות תזונתיות) ולוחצים "מה אפשר להכין?".

**תוצאה מצופה:** קוד 200 ושלושה מתכונים: חביתת ירק (100%), שקשוקה ביתית (75%) ופריטטת בצל ועגבניות (75%).

## בדיקה 2: הרשמה עם סיסמה קצרה
**דרך הטופס:** מתנתקים, ומנסים להירשם עם הסיסמה `123`. מופיעה שגיאה, ולא נשלחת בקשה לשרת.

**בקשה ישירה שעוקפת את הטופס:** באותו עמוד, מדביקים ב-Console:
```js
fetch("/api/users", {
  method: "POST",
  headers: { "Content-Type": "application/json" },
  body: JSON.stringify({ name: "נועה כהן", email: "short@example.com", password: "123" })
}).then(r => { console.log(r.status); return r.json(); }).then(d => console.log(d));
```
**תוצאה מצופה:** קוד 400, והשגיאה "הסיסמה צריכה להכיל לפחות 8 תווים".

## בדיקה 3: מתכון שלא קיים
מתחברים ופותחים http://localhost:3000/recipe.html?id=999.

**תוצאה מצופה:** קוד 404, והודעה שהמתכון לא נמצא.

## בדיקה 4: ניסיון לשנות דירוג של משתמש אחר
1. מתחברים עם החשבון הראשון ומדרגים את השקשוקה: http://localhost:3000/recipe.html?id=2.
2. פותחים http://localhost:3000/api/recipes/2/reviews ורושמים את המספר שליד `"id"` של הדירוג (לא `"userId"`).
3. מתנתקים, מתחברים עם החשבון השני, ומדביקים ב-Console. בשורה הראשונה כותבים את המספר שרשמנו:
```js
var reviewId = 1;
fetch("/api/reviews/" + reviewId, {
  method: "PUT",
  headers: { "Content-Type": "application/json", "Authorization": JSON.parse(localStorage.getItem("token")) },
  body: JSON.stringify({ rating: 1, comment: "לא טעים" })
}).then(r => { console.log(r.status); return r.json(); }).then(d => console.log(d));
```
4. ניסיון למחוק את אותו דירוג:
```js
fetch("/api/reviews/" + reviewId, {
  method: "DELETE",
  headers: { "Authorization": JSON.parse(localStorage.getItem("token")) }
}).then(r => { console.log(r.status); return r.json(); }).then(d => console.log(d));
```
**תוצאה מצופה:** קוד 404 בשתי הבקשות, והדירוג לא משתנה.
