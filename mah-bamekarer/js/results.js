/* =========================================================
   results.js – עמוד תוצאות המתכונים
   1. קורא את בקשת החיפוש (שנשמרה בעמוד החיפוש).
   2. "השרת" (סימולציה): מסנן את המתכונים לפי סוג ארוחה, סגנון
      והעדפות תזונה, ומחשב לכל מתכון אחוז התאמה.
   3. מציג תוצאות ראשיות (70% ומעלה) והצעות קרובות.
   4. סינון ומיון בדפדפן על התוצאות שהתקבלו – בלי חיפוש חדש.
   5. שמירה למועדפים (כפתור הלב – handleSaveClick ב-common.js).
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

// התוצאות שהתקבלו מ"השרת" – כל פריט: { recipe, match }
var mainResults = [];
var nearResults = [];


/* =========================================================
   "השרת" – חיפוש והתאמת מתכונים
   ========================================================= */

/* בודקת אם מתכון עומד בהגדרות החיפוש:
   סוג ארוחה, סגנון מנה, וכל ההעדפות התזונתיות שנבחרו */
function recipeFitsSearch(recipe, search) {
  if (search.meal !== "any" && !recipe.meals.includes(search.meal)) {
    return false;
  }
  if (search.style !== "any" && recipe.style !== search.style) {
    return false;
  }
  var recipeDiets = getRecipeDiets(recipe);
  for (var diet of search.diets) {
    if (!recipeDiets.includes(diet)) {
      return false;
    }
  }
  return true;
}

/* מחשבת את התוצאות ושומרת אותן ב-mainResults וב-nearResults:
   - ראשיות: 70% התאמה ומעלה
   - הצעות קרובות: רק אם יש פחות מ-3 ראשיות – עד 3 מתכונים מתחת ל-70%
     עם לפחות מרכיב אחד משותף */
function findRecipes(search) {
  var others = [];

  for (var recipe of recipes) {
    if (!recipeFitsSearch(recipe, search)) {
      continue;   // מדלגים על מתכון שלא מתאים להגדרות
    }

    var match = calculateMatch(recipe, search.ingredients);

    if (match.percent >= MATCH_THRESHOLD) {
      mainResults.push({ recipe: recipe, match: match });
    } else if (match.have.length > 0) {
      others.push({ recipe: recipe, match: match });
    }
  }

  sortResults(mainResults, "match");
  sortResults(others, "match");

  if (mainResults.length < 3) {
    for (var i = 0; i < others.length && i < 3; i++) {
      nearResults.push(others[i]);
    }
  }
}


/* =========================================================
   הצגה על המסך
   ========================================================= */

// סיכום החיפוש בראש העמוד (תגיות)
function renderSummary(search) {
  var html = "";
  for (var ingredient of search.ingredients) {
    html += '<span class="tag tag-green">' + withEmoji(ingredient) + "</span>";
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

function passesFilters(item, meals, difficulties, maxTime) {
  var mealOk = false;
  for (var meal of item.recipe.meals) {
    if (meals.includes(meal)) {
      mealOk = true;
    }
  }
  var difficultyOk = difficulties.includes(item.recipe.difficulty);
  var timeOk = item.recipe.time <= maxTime;

  return mealOk && difficultyOk && timeOk;
}

// בונה את הכרטיסים של רשימה אחת לתוך רשת אחת
function renderGrid(grid, list, mode) {
  var html = "";
  for (var item of list) {
    html += buildRecipeCard(item.recipe, item.match, mode);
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
   הפונקציה המרכזית של הסינון: מחשבת מה מוצג ומציירת מחדש
   --------------------------------------------------------- */
function applyFilters() {
  var meals = getCheckedValues(mealBoxes);
  var difficulties = getCheckedValues(difficultyBoxes);
  var maxTime = maxTimeInput.value;
  var sortBy = sortSelect.value;

  maxTimeValue.innerHTML = "עד " + maxTime + " דקות";

  var visibleMain = [];
  for (var item of mainResults) {
    if (passesFilters(item, meals, difficulties, maxTime)) {
      visibleMain.push(item);
    }
  }
  var visibleNear = [];
  for (var item of nearResults) {
    if (passesFilters(item, meals, difficulties, maxTime)) {
      visibleNear.push(item);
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
  } else if (mainResults.length > 0) {
    showMessage("אין מתכונים שמתאימים לסינון שבחרת. נסו להגדיל את זמן ההכנה או לסמן סוגי ארוחה נוספים.");
  } else {
    showMessage("לא נמצאו מתכונים עם 70% התאמה ומעלה.");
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
var search = getLastSearch();

if (search === null) {
  // הגיעו לעמוד בלי לחפש אף פעם
  document.getElementById("summary-ingredients").innerHTML = '<span class="tag">עדיין לא בחרת מרכיבים</span>';
  showMessage('עוד לא ביצעתם חיפוש. <a href="home.html">בחרו מרכיבים</a> ונמצא לכם מתכונים.');
  nearSection.style.display = "none";
} else {
  renderSummary(search);
  findRecipes(search);

  if (mainResults.length === 0 && nearResults.length === 0) {
    // לא נמצא אף מתכון – גם לא הצעה קרובה
    showMessage('לא מצאנו מתכונים שמתאימים לחיפוש. נסו להוסיף מרכיבים או להוריד חלק מההגדרות. ' +
                '<a href="home.html">חזרה לחיפוש</a>');
    resultsCount.innerHTML = "מוצגים 0 מתכונים";
    nearSection.style.display = "none";
  } else {
    if (mainResults.length === 0) {
      nearNote.innerHTML = "לא מצאנו מתכון שיש לך לפחות 70% מהמרכיבים שלו, אבל הנה כמה הצעות קרובות:";
    } else {
      nearNote.innerHTML = "לא מצאנו עוד מתכונים עם 70% התאמה ומעלה. אלה המתכונים הקרובים ביותר – חסרים בהם כמה מרכיבים:";
    }
    applyFilters();
  }
}
