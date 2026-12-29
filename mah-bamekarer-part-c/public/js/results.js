/* =========================================================
   results.js – עמוד תוצאות המתכונים
   1. קורא את הגדרות החיפוש שנבחרו בעמוד החיפוש.
   2. שולח אותן לשרת (GET /api/recipes). השרת מסנן את המתכונים
      ומחשב לכל אחד אחוז התאמה מתוך בסיס הנתונים.
   3. מציג תוצאות ראשיות (70% ומעלה) והצעות קרובות.
   4. סינון ומיון בדפדפן על התוצאות שהתקבלו – בלי בקשה חדשה.
   5. שמירה למועדפים בשרת (כפתור הלב).
   ========================================================= */

// ---------- הפניות לאלמנטים בעמוד ----------
var filterForm = document.getElementById("filter-form");
var mealBoxes = filterForm.querySelectorAll('input[name="meal"]');
var difficultyBoxes = filterForm.querySelectorAll('input[name="difficulty"]');
var maxTimeInput = document.getElementById("max-time");
var maxTimeValue = document.getElementById("max-time-value");
var sortSelect = document.getElementById("sort-by");
var resetButton = document.getElementById("reset-filters");
var resultsGrid = document.getElementById("results-grid");
var nearGrid = document.getElementById("near-grid");
var nearSection = document.getElementById("near-results");
var nearNote = document.getElementById("near-note");
var resultsCount = document.getElementById("results-count");
var emptyMessage = document.getElementById("empty-message");
var mainSection = document.getElementById("main-results");
var pageTitle = document.getElementById("results-title");

// התוצאות שהתקבלו מהשרת
var mainResults = [];
var nearResults = [];

// מזהי המתכונים ששמורים במועדפים של המשתמש
var favoriteIds = [];


/* =========================================================
   הצגה על המסך
   ========================================================= */

// סיכום החיפוש בראש העמוד (תגיות)
function renderSummary(search) {
  var html = "";
  for (var ingredient of search.ingredients) {
    html += '<span class="tag tag-green">' + escapeHtml(ingredient) + "</span>";
  }
  document.getElementById("summary-ingredients").innerHTML = html;

  html = '<span class="tag">' + MEAL_LABELS[search.meal] + "</span>";
  html += '<span class="tag">' + STYLE_LABELS[search.style] + "</span>";
  for (var diet of search.diets) {
    html += '<span class="tag">' + DIET_LABELS[diet] + "</span>";
  }
  document.getElementById("summary-settings").innerHTML = html;
}

// הודעה במקום התוצאות
function showMessage(text) {
  emptyMessage.innerHTML = text;
  emptyMessage.style.display = "block";
}


/* אין מה להציג: במקום ההסבר, הסינון והכרטיסים מוצגת הודעה אחת ברורה,
   מיד מתחת לסיכום החיפוש */
function showNoResults(title, text, buttonText) {
  pageTitle.innerHTML = title;
  document.getElementById("no-results-text").innerHTML = text;
  document.getElementById("no-results-link").innerHTML = buttonText;
  document.getElementById("no-results").style.display = "block";
  document.getElementById("match-explain").style.display = "none";
  document.getElementById("results-layout").style.display = "none";
  document.getElementById("change-search").style.display = "none";   // יש כבר כפתור בהודעה
}


/* ---------------------------------------------------------
   סינון בדפדפן: האם תוצאה עומדת בבחירות של סרגל הסינון
   --------------------------------------------------------- */
function getCheckedValues(boxes) {
  var values = [];
  for (var box of boxes) {
    if (box.checked) {
      values.push(box.value);
    }
  }
  return values;
}

function passesFilters(recipe, meals, difficulties, maxTime) {
  var mealOk = false;
  for (var meal of recipe.meals) {
    if (meals.includes(meal)) {
      mealOk = true;
    }
  }
  var difficultyOk = difficulties.includes(recipe.difficulty);
  var timeOk = recipe.time <= maxTime;

  return mealOk && difficultyOk && timeOk;
}

// בונה את הכרטיסים של רשימה אחת לתוך רשת אחת
function renderGrid(grid, list, mode) {
  var html = "";
  for (var recipe of list) {
    html += buildRecipeCard(recipe, mode, favoriteIds.includes(recipe.id));
  }
  grid.innerHTML = html;

  // מאזינים לכפתורי הלב שנוצרו עכשיו
  for (var button of grid.querySelectorAll(".save-btn")) {
    button.addEventListener("click", function () {
      handleSaveClick(this);
    });
  }
}


/* ---------------------------------------------------------
   כפתור הלב – שמירה / הסרה מהמועדפים
   button.value = מזהה המתכון (נכתב בבניית הכרטיס)
   --------------------------------------------------------- */
function handleSaveClick(button) {
  var recipeId = Number(button.value);
  var isSaved = favoriteIds.includes(recipeId);

  toggleFavorite(recipeId, isSaved, button, function (nowSaved) {
    if (nowSaved) {
      favoriteIds.push(recipeId);
      button.setAttribute("class", "save-btn saved");
      button.innerHTML = "♥";
      button.setAttribute("aria-label", "הסרה מהמועדפים");
    } else {
      var remaining = [];
      for (var id of favoriteIds) {
        if (id !== recipeId) {
          remaining.push(id);
        }
      }
      favoriteIds = remaining;
      button.setAttribute("class", "save-btn");
      button.innerHTML = "♡";
      button.setAttribute("aria-label", "שמירה למועדפים");
    }
  });
}


/* ---------------------------------------------------------
   הפונקציה המרכזית של הסינון: מחשבת מה מוצג ומציירת מחדש
   --------------------------------------------------------- */
function applyFilters() {
  var meals = getCheckedValues(mealBoxes);
  var difficulties = getCheckedValues(difficultyBoxes);
  var maxTime = maxTimeInput.value;
  var sortBy = sortSelect.value;

  maxTimeValue.innerHTML = "עד " + maxTime + " דקות";

  var visibleMain = [];
  for (var recipe of mainResults) {
    if (passesFilters(recipe, meals, difficulties, maxTime)) {
      visibleMain.push(recipe);
    }
  }
  var visibleNear = [];
  for (var recipe of nearResults) {
    if (passesFilters(recipe, meals, difficulties, maxTime)) {
      visibleNear.push(recipe);
    }
  }

  sortResults(visibleMain, sortBy);
  sortResults(visibleNear, sortBy);
  renderGrid(resultsGrid, visibleMain, "result");
  renderGrid(nearGrid, visibleNear, "near");

  // מונה ומצב ריק
  if (visibleMain.length === 1) {
    resultsCount.innerHTML = "מוצג מתכון אחד";
  } else {
    resultsCount.innerHTML = "מוצגים " + visibleMain.length + " מתכונים";
  }

  if (visibleMain.length > 0) {
    emptyMessage.style.display = "none";
  } else {
    showMessage("אין מתכונים שמתאימים לסינון שבחרת. נסו להגדיל את זמן ההכנה או לסמן סוגי ארוחה נוספים.");
  }

  // כשיש רק הצעות קרובות, אין טעם להציג אזור ריק של "70% ומעלה" מעליהן
  if (mainResults.length === 0 && visibleNear.length > 0) {
    mainSection.style.display = "none";
  } else {
    mainSection.style.display = "block";
  }

  // אזור ההצעות הקרובות מוצג רק כשיש בו כרטיסים
  if (visibleNear.length > 0) {
    nearSection.style.display = "block";
  } else {
    nearSection.style.display = "none";
  }
}


/* =========================================================
   מאזיני אירועים (Event Listeners)
   ========================================================= */

// כל שינוי בתיבת סימון או ברשימת המיון
filterForm.addEventListener("change", applyFilters);

// הסליידר: אירוע input פועל כבר בזמן הגרירה
maxTimeInput.addEventListener("input", applyFilters);

// איפוס: מחזירים את כל הבחירות לברירת המחדל
resetButton.addEventListener("click", function () {
  for (var box of mealBoxes) {
    box.checked = true;
  }
  for (var box of difficultyBoxes) {
    box.checked = true;
  }
  maxTimeInput.value = 90;
  sortSelect.value = "match";
  applyFilters();
});


/* =========================================================
   הפעלה כשהעמוד נטען
   ========================================================= */

/* הכתובת של בקשת החיפוש, למשל:
   /api/recipes?ingredients=ביצים,בצל&meal=any&style=any&diets=kosher
   encodeURIComponent ממיר עברית ותווים מיוחדים לצורה שמותרת בכתובת */
function buildSearchUrl(search) {
  return "/api/recipes?ingredients=" + encodeURIComponent(listToText(search.ingredients, ",")) +
         "&meal=" + encodeURIComponent(search.meal) +
         "&style=" + encodeURIComponent(search.style) +
         "&diets=" + encodeURIComponent(listToText(search.diets, ","));
}

// מציג את התשובה של השרת: { main: [...], near: [...] }
function showResults(data) {
  mainResults = data.main;
  nearResults = data.near;

  if (mainResults.length === 0 && nearResults.length === 0) {
    // לא נמצא אף מתכון – גם לא הצעה קרובה
    showNoResults("לא נמצאו מתכונים",
      "אין במאגר מתכון שמתאים לחיפוש הזה. נסו להוסיף מרכיבים, או להוריד חלק מההגדרות (סוג ארוחה, סגנון או העדפות).",
      "שינוי החיפוש");
    return;
  }
  if (mainResults.length === 0) {
    pageTitle.innerHTML = "אין התאמה מלאה, אבל יש הצעות קרובות";
    nearNote.innerHTML = "לא מצאנו מתכון שיש לך לפחות 70% מהמרכיבים שלו, אבל הנה כמה הצעות קרובות:";
  } else {
    nearNote.innerHTML = "לא מצאנו עוד מתכונים עם 70% התאמה ומעלה. אלה המתכונים הקרובים ביותר – חסרים בהם כמה מרכיבים:";
  }
  applyFilters();
}

var search = getLastSearch();
nearSection.style.display = "none";      // יוצג רק אם השרת יחזיר הצעות קרובות

if (search === null) {
  // הגיעו לעמוד בלי לחפש אף פעם
  document.getElementById("summary-ingredients").innerHTML = '<span class="tag">עדיין לא בחרת מרכיבים</span>';
  showNoResults("עוד לא חיפשתם מתכונים", "בחרו את המרכיבים שיש לכם בבית, ונמצא מה אפשר להכין מהם.", "לבחירת מרכיבים");
} else {
  renderSummary(search);
  // קודם המועדפים (כדי לסמן את הלבבות), ואז החיפוש עצמו
  sendRequest("GET", "/api/favorites", null, function (favorites) {
    for (var recipe of favorites) {
      favoriteIds.push(recipe.id);
    }
    sendRequest("GET", buildSearchUrl(search), null, showResults, showPageError);
  }, showPageError);
}
