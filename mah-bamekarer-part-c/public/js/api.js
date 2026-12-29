/* =========================================================
   api.js – התקשורת עם השרת
   כל הבקשות לשרת עוברות דרך הפונקציה sendRequest.
   הקובץ נטען אחרי common.js ולפני קובץ העמוד.
   ========================================================= */

/* ---------------------------------------------------------
   שליחת בקשת HTTP לשרת בעזרת fetch
   method    – "GET" / "POST" / "PUT" / "DELETE"
   url       – הכתובת, למשל "/api/recipes/2"
   body      – אובייקט שנשלח כ-JSON, או null אם אין מה לשלוח
   onSuccess – פונקציה שרצה כשהשרת החזיר תשובה תקינה (קוד 200 או 201)
   onError   – פונקציה שרצה בשגיאה, ומקבלת (הודעה, קוד סטטוס)

   fetch פועל באופן אסינכרוני: הדפדפן ממשיך לעבוד,
   והפונקציה שבתוך then רצה רק כשהתשובה מגיעה.
   --------------------------------------------------------- */
function sendRequest(method, url, body, onSuccess, onError) {
  var token = loadFromStorage("token", "");
  var options = { method: method, headers: {} };

  if (token !== "") {
    options.headers["Authorization"] = token;      // כך השרת יודע מי המשתמש
  }
  if (body !== null) {
    options.headers["Content-Type"] = "application/json";
    options.body = JSON.stringify(body);
  }

  var status = 0;
  fetch(url, options).then(function (response) {
    status = response.status;
    return response.json();                        // קריאת גוף התשובה כ-JSON
  }).then(function (data) {
    if (status >= 200 && status < 300) {
      onSuccess(data);
    } else if (status === 401 && token !== "") {
      // ההתחברות כבר לא בתוקף – חוזרים לעמוד ההתחברות
      clearSession();
      window.location.href = "index.html";
    } else {
      onError(data.error, status);
    }
  }, function () {
    // לא התקבלה תשובה, או שהתשובה אינה JSON
    onError("אין חיבור לשרת. ודאו שהשרת פועל ושהאתר פתוח בכתובת http://localhost:3000", 0);
  });
}


// ---------- פרטי ההתחברות שנשמרים בדפדפן ----------

// אחרי הרשמה או התחברות: session = { token, user } שהתקבלו מהשרת
function saveSession(session) {
  removeFromStorage("lastSearch");       // לא ממשיכים חיפוש של משתמש קודם
  saveToStorage("token", session.token);
  saveToStorage("user", session.user);
}

function clearSession() {
  removeFromStorage("token");
  removeFromStorage("user");
  removeFromStorage("lastSearch");
}

function isLoggedIn() {
  return loadFromStorage("token", "") !== "";
}


// ---------- עמודים שדורשים התחברות (כל עמוד שיש בו כפתור התנתקות) ----------
var logoutLink = document.getElementById("logout-link");

if (logoutLink !== null) {
  if (!isLoggedIn()) {
    window.location.href = "index.html";
  }

  logoutLink.addEventListener("click", function (event) {
    event.preventDefault();              // קודם מודיעים לשרת, ורק אז עוברים עמוד
    function leave() {
      clearSession();
      window.location.href = "index.html";
    }
    sendRequest("POST", "/api/logout", null, leave, leave);
  });
}


// ---------- הודעת שגיאה כללית בראש העמוד ----------
function showPageError(message) {
  var element = document.getElementById("page-error");
  element.innerHTML = message;
  element.style.display = "block";
}

function hidePageError() {
  document.getElementById("page-error").style.display = "none";
}


/* ---------------------------------------------------------
   מועדפים: שמירה או הסרה בשרת
   isSaved = האם המתכון שמור עכשיו. בסיום מופעלת onDone עם המצב החדש
   --------------------------------------------------------- */
function toggleFavorite(recipeId, isSaved, button, onDone) {
  button.disabled = true;                // מונע לחיצה כפולה עד שמגיעה תשובה

  function success() {
    button.disabled = false;
    hidePageError();
    onDone(!isSaved);
  }
  function failure(message) {
    button.disabled = false;
    showPageError(message);
  }

  if (isSaved) {
    sendRequest("DELETE", "/api/favorites/" + recipeId, null, success, failure);
  } else {
    sendRequest("POST", "/api/favorites", { recipeId: recipeId }, success, failure);
  }
}
