/* =========================================================
   validation.js – בדיקות תקינות בצד השרת
   הבדיקות בדפדפן נועדו לנוחות בלבד: אפשר לעקוף אותן ולשלוח
   בקשה ישירות לשרת. לכן השרת בודק הכול שוב.
   כל פונקציית check מחזירה הודעת שגיאה, או "" אם הקלט תקין.
   ========================================================= */
const MEALS = ['breakfast', 'lunch', 'dinner'];
const STYLES = ['quick', 'light', 'home', 'baked', 'soup', 'salad'];
const DIETS = ['vegetarian', 'vegan', 'gluten-free', 'dairy-free', 'kosher'];

const MIN_PASSWORD_LENGTH = 8;
const MAX_PASSWORD_LENGTH = 100;
const MAX_COMMENT_LENGTH = 500;

// ביטויים רגולריים – תבניות לבדיקת טקסט
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[a-zA-Z]{2,}$/;   // משהו@משהו.סיומת
const NAME_PATTERN = /^[א-תa-zA-Z '׳-]+$/;                 // אותיות, רווח, גרש ומקף
const LETTER_PATTERN = /[א-תa-zA-Z]/;
const DIGIT_PATTERN = /[0-9]/;

function checkName(name) {
  if (typeof name !== 'string' || name.trim().length < 2 || name.length > 100) {
    return 'יש להזין שם מלא (2 עד 100 תווים)';
  }
  if (!NAME_PATTERN.test(name) || !LETTER_PATTERN.test(name)) {
    return 'השם יכול להכיל אותיות, רווח, מקף וגרש בלבד';
  }
  return '';
}

function checkEmail(email) {
  if (typeof email !== 'string' || email.length > 255 || !EMAIL_PATTERN.test(email)) {
    return 'כתובת הדוא"ל אינה תקינה';
  }
  return '';
}

function checkPassword(password) {
  if (typeof password !== 'string' || password.length < MIN_PASSWORD_LENGTH) {
    return 'הסיסמה צריכה להכיל לפחות ' + MIN_PASSWORD_LENGTH + ' תווים';
  }
  if (password.length > MAX_PASSWORD_LENGTH) {
    return 'הסיסמה ארוכה מדי';
  }
  if (!LETTER_PATTERN.test(password) || !DIGIT_PATTERN.test(password)) {
    return 'הסיסמה צריכה לכלול לפחות אות אחת וספרה אחת';
  }
  return '';
}

function checkDiets(diets) {
  if (!Array.isArray(diets)) {
    return 'רשימת ההעדפות התזונתיות אינה תקינה';
  }
  for (const diet of diets) {
    if (!DIETS.includes(diet)) {
      return 'העדפה תזונתית לא מוכרת';
    }
  }
  return '';
}

function checkMeal(meal) {
  return meal === 'any' || MEALS.includes(meal) ? '' : 'סוג הארוחה אינו תקין';
}

function checkStyle(style) {
  return style === 'any' || STYLES.includes(style) ? '' : 'סגנון המנה אינו תקין';
}

function checkRating(rating) {
  return Number.isInteger(rating) && rating >= 1 && rating <= 5
    ? '' : 'הדירוג צריך להיות מספר שלם בין 1 ל-5';
}

// תגובה היא לא חובה – אפשר לדרג בלי לכתוב
function checkComment(comment) {
  if (typeof comment !== 'string') {
    return 'התגובה אינה תקינה';
  }
  if (comment.length > MAX_COMMENT_LENGTH) {
    return 'התגובה יכולה להכיל עד ' + MAX_COMMENT_LENGTH + ' תווים';
  }
  return '';
}

// ממיר מזהה למספר שלם חיובי. מחזיר null אם הוא לא תקין (למשל "abc" או "-1")
function parseId(value) {
  const id = Number(value);
  return Number.isInteger(id) && id > 0 && id <= 2147483647 ? id : null;
}

// מחזירה את הודעת השגיאה הראשונה ברשימה, או "" אם הכול תקין
function firstError(errors) {
  for (const error of errors) {
    if (error !== '') {
      return error;
    }
  }
  return '';
}

module.exports = {
  checkName, checkEmail, checkPassword, checkDiets, checkMeal, checkStyle,
  checkRating, checkComment, parseId, firstError
};
