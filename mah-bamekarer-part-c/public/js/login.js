/* =========================================================
   login.js – עמוד התחברות והרשמה
   ולידציות:
   - דוא"ל במבנה תקין (משהו@משהו.סיומת)
   - סיסמה: לפחות 8 תווים (ובהרשמה גם אות וספרה)
   - שם מלא: אותיות בלבד, לפחות 2 תווים
   - אימות סיסמה זהה לסיסמה
   קלט שגוי ← הודעה ליד השדה + מסגרת אדומה.
   קלט תקין ← בקשה לשרת. השרת בודק שוב, ואם הכול תקין מחזיר token
   והמשתמש עובר אוטומטית לעמוד החיפוש.
   ========================================================= */

var MIN_PASSWORD_LENGTH = 8;


/* =========================================================
   פונקציות עזר לבדיקת תווים (לולאת for...of על מחרוזת)
   ========================================================= */
function isHebrewLetter(char) {
  return char >= "א" && char <= "ת";
}

function isEnglishLetter(char) {
  return (char >= "a" && char <= "z") || (char >= "A" && char <= "Z");
}

function isDigit(char) {
  return char >= "0" && char <= "9";
}

function hasLetter(text) {
  for (var char of text) {
    if (isHebrewLetter(char) || isEnglishLetter(char)) {
      return true;
    }
  }
  return false;
}

function hasDigit(text) {
  for (var char of text) {
    if (isDigit(char)) {
      return true;
    }
  }
  return false;
}


/* =========================================================
   פונקציות בדיקה – כל אחת מחזירה הודעת שגיאה,
   או מחרוזת ריקה ("") אם הקלט תקין
   ========================================================= */

/* דוא"ל תקין: בלי רווחים, @ אחד בדיוק שאינו בהתחלה,
   ואחרי ה-@ יש נקודה ואחריה לפחות 2 אותיות באנגלית (.com, .il) */
function checkEmail(value) {
  if (value === "") {
    return "יש להזין כתובת דוא\"ל";
  }

  var atCount = 0;
  var lettersAfterLastDot = -1;   // -1 = עוד לא הייתה נקודה אחרי ה-@
  var beforeAt = 0;               // כמה תווים יש לפני ה-@

  for (var char of value) {
    if (char === " ") {
      return "כתובת הדוא\"ל לא יכולה להכיל רווחים";
    }
    if (char === "@") {
      atCount++;
    } else if (atCount === 0) {
      beforeAt++;
    } else if (char === ".") {
      lettersAfterLastDot = 0;    // נקודה חדשה – מתחילים לספור מחדש
    } else if (lettersAfterLastDot >= 0) {
      if (isEnglishLetter(char)) {
        lettersAfterLastDot++;
      } else {
        lettersAfterLastDot = -2; // תו לא חוקי בסיומת
      }
    }
  }

  if (atCount !== 1 || beforeAt === 0 || lettersAfterLastDot < 2) {
    return "כתובת הדוא\"ל אינה תקינה. דוגמה: name@example.com";
  }
  return "";
}

function checkLoginPassword(value) {
  if (value === "") {
    return "יש להזין סיסמה";
  }
  if (value.length < MIN_PASSWORD_LENGTH) {
    return "הסיסמה צריכה להכיל לפחות " + MIN_PASSWORD_LENGTH + " תווים";
  }
  return "";
}

function checkNewPassword(value) {
  var error = checkLoginPassword(value);
  if (error !== "") {
    return error;
  }
  if (!hasLetter(value) || !hasDigit(value)) {
    return "הסיסמה צריכה לכלול לפחות אות אחת ומספר אחד";
  }
  return "";
}

// שם: אותיות בעברית או באנגלית, רווח, מקף וגרש בלבד
function checkName(value) {
  if (value === "") {
    return "יש להזין שם מלא";
  }
  var letters = 0;
  for (var char of value) {
    if (isHebrewLetter(char) || isEnglishLetter(char)) {
      letters++;
    } else if (char !== " " && char !== "-" && char !== "'" && char !== "׳") {
      // מותרים: אותיות, רווח, מקף (לי-אור) וגרש (ג'סיקה)
      return "השם יכול להכיל אותיות, רווח, מקף (-) וגרש (') בלבד";
    }
  }
  if (letters < 2) {
    return "השם צריך להכיל לפחות 2 אותיות";
  }
  return "";
}

function checkConfirm(password, confirm) {
  if (confirm === "") {
    return "יש להזין שוב את הסיסמה";
  }
  if (password !== confirm) {
    return "הסיסמאות אינן זהות";
  }
  return "";
}


/* ---------------------------------------------------------
   הצגת תוצאת הבדיקה ליד השדה
   input – שדה הקלט, errorId – ה-id של הודעת השגיאה
   מחזירה true אם השדה תקין
   --------------------------------------------------------- */
// אובייקט שזוכר לכל שדה (לפי ה-id שלו) אם מוצגת בו שגיאה כרגע
var fieldHasError = {};

function showFieldResult(input, errorId, errorMessage) {
  var errorElement = document.getElementById(errorId);

  if (errorMessage === "") {
    errorElement.innerHTML = "";
    errorElement.style.display = "none";
    input.setAttribute("class", "input-valid");   // מסגרת ירוקה (style.css)
    fieldHasError[input.id] = false;
    return true;
  }

  errorElement.innerHTML = errorMessage;
  errorElement.style.display = "block";
  input.setAttribute("class", "input-error");     // מסגרת אדומה (style.css)
  fieldHasError[input.id] = true;
  return false;
}

/* ---------------------------------------------------------
   סיום מוצלח של הרשמה או התחברות
   session = { token, user } שהתקבלו מהשרת
   --------------------------------------------------------- */
function enterSite(session) {
  saveSession(session);
  window.location.href = "home.html";     // מעבר אוטומטי לעמוד החיפוש
}


/* =========================================================
   טופס התחברות
   ========================================================= */
var loginForm = document.getElementById("login-form");
var loginEmail = document.getElementById("login-email");
var loginPassword = document.getElementById("login-password");

loginForm.addEventListener("submit", function (event) {
  // preventDefault – עוצר את שליחת הטופס הרגילה, כדי לבדוק אותו ב-JavaScript
  event.preventDefault();

  // שתי הבדיקות רצות תמיד, כדי להציג את כל השגיאות בבת אחת
  var emailOk = showFieldResult(loginEmail, "login-email-error", checkEmail(loginEmail.value));
  var passwordOk = showFieldResult(loginPassword, "login-password-error", checkLoginPassword(loginPassword.value));
  if (!emailOk || !passwordOk) {
    return;
  }

  // שליחה לשרת: POST /api/login
  sendRequest("POST", "/api/login",
    { email: loginEmail.value, password: loginPassword.value },
    enterSite,
    function (message) {
      showFieldResult(loginPassword, "login-password-error", message);
    });
});


/* =========================================================
   טופס הרשמה
   ========================================================= */
var registerForm = document.getElementById("register-form");
var regName = document.getElementById("reg-name");
var regEmail = document.getElementById("reg-email");
var regPassword = document.getElementById("reg-password");
var regConfirm = document.getElementById("reg-password-confirm");
var registerError = document.getElementById("register-error");

registerForm.addEventListener("submit", function (event) {
  event.preventDefault();
  registerError.style.display = "none";

  var nameOk = showFieldResult(regName, "reg-name-error", checkName(regName.value));
  var emailOk = showFieldResult(regEmail, "reg-email-error", checkEmail(regEmail.value));
  var passwordOk = showFieldResult(regPassword, "reg-password-error", checkNewPassword(regPassword.value));
  var confirmOk = showFieldResult(regConfirm, "reg-confirm-error", checkConfirm(regPassword.value, regConfirm.value));
  if (!nameOk || !emailOk || !passwordOk || !confirmOk) {
    return;
  }

  // ההעדפות התזונתיות שנבחרו בהרשמה נשמרות בפרופיל
  var diets = [];
  for (var box of registerForm.querySelectorAll('input[name="diet"]')) {
    if (box.checked) {
      diets.push(box.value);
    }
  }

  // שליחה לשרת: POST /api/users
  sendRequest("POST", "/api/users",
    { name: regName.value, email: regEmail.value, password: regPassword.value, diets: diets },
    enterSite,
    function (message, status) {
      if (status === 409) {     // האימייל כבר רשום – ההודעה מוצגת ליד שדה האימייל
        showFieldResult(regEmail, "reg-email-error", message);
      } else {
        registerError.innerHTML = message;
        registerError.style.display = "block";
      }
    });
});


/* =========================================================
   בדיקה חוזרת בזמן תיקון:
   אחרי שהוצגה שגיאה בשדה, כל הקלדה בודקת אותו שוב,
   כך שההודעה נעלמת ברגע שהקלט תקין.
   ========================================================= */
loginEmail.addEventListener("input", function () {
  if (fieldHasError[loginEmail.id]) {
    showFieldResult(loginEmail, "login-email-error", checkEmail(loginEmail.value));
  }
});
regName.addEventListener("input", function () {
  if (fieldHasError[regName.id]) {
    showFieldResult(regName, "reg-name-error", checkName(regName.value));
  }
});
regEmail.addEventListener("input", function () {
  if (fieldHasError[regEmail.id]) {
    showFieldResult(regEmail, "reg-email-error", checkEmail(regEmail.value));
  }
});
regConfirm.addEventListener("input", function () {
  if (fieldHasError[regConfirm.id]) {
    showFieldResult(regConfirm, "reg-confirm-error", checkConfirm(regPassword.value, regConfirm.value));
  }
});


/* =========================================================
   כללי הסיסמה בהרשמה – כל כלל שמתקיים מקבל ✓ בזמן ההקלדה
   ========================================================= */
function markRule(ruleId, isMet, text) {
  var rule = document.getElementById(ruleId);
  if (isMet) {
    rule.innerHTML = "✓ " + text;
    rule.setAttribute("class", "met");     // ירוק (login.css)
  } else {
    rule.innerHTML = "○ " + text;
    rule.setAttribute("class", "");
  }
}

regPassword.addEventListener("input", function () {
  var password = regPassword.value;
  markRule("rule-length", password.length >= MIN_PASSWORD_LENGTH, "לפחות 8 תווים");
  markRule("rule-letter", hasLetter(password), "לפחות אות אחת");
  markRule("rule-digit", hasDigit(password), "לפחות ספרה אחת");

  if (fieldHasError[regPassword.id]) {
    showFieldResult(regPassword, "reg-password-error", checkNewPassword(password));
  }
});


/* =========================================================
   כפתור הצגה / הסתרה של הסיסמה (👁️)
   משנה את סוג השדה: password (נקודות) ↔ text (טקסט גלוי)
   ========================================================= */
function togglePassword(input, button) {
  if (input.type === "password") {
    input.type = "text";
    button.innerHTML = "🙈";
    button.setAttribute("aria-label", "הסתרת הסיסמה");
  } else {
    input.type = "password";
    button.innerHTML = "👁️";
    button.setAttribute("aria-label", "הצגת הסיסמה");
  }
}

document.getElementById("login-password-toggle").addEventListener("click", function () {
  togglePassword(loginPassword, this);
});
document.getElementById("reg-password-toggle").addEventListener("click", function () {
  togglePassword(regPassword, this);
});


// ---------- שכחתי סיסמה ----------
// איפוס סיסמה דורש שליחת מייל, ולכן אינו נתמך. המשתמש מקבל הסבר ברור
document.getElementById("forgot-link").addEventListener("click", function (event) {
  event.preventDefault();
  document.getElementById("forgot-message").innerHTML =
    "איפוס סיסמה עדיין לא נתמך באתר. אפשר ליצור חשבון חדש עם אימייל אחר.";
});


// ---------- מי שכבר מחובר עובר ישר לעמוד החיפוש ----------
if (isLoggedIn()) {
  window.location.href = "home.html";
}
