/* =========================================================
   recipe.js – עמוד פרטי מתכון
   1. קורא את מזהה המתכון מהכתובת (recipe.html?id=2)
      ומוצא את המתכון במאגר (data.js).
   2. ממלא את התבנית: שם, תמונה, תגיות, מצרכים, שלבים.
   3. מסמן אילו מצרכים יש למשתמש ואילו חסרים לו,
      לפי החיפוש האחרון שלו.
   4. כפתור "שמירה למועדפים".
   ========================================================= */

var saveRecipeButton = document.getElementById("save-recipe-btn");
var currentRecipe = null;


/* ---------------------------------------------------------
   קריאת המזהה מהכתובת המלאה של העמוד (document.URL)
   לדוגמה: ".../recipe.html?id=12" ← "12"
   עוברים על התווים, ואוספים את כל מה שמופיע אחרי הסימן "="
   --------------------------------------------------------- */
function getRecipeIdFromUrl() {
  var idText = "";
  var afterEquals = false;
  for (var char of document.URL) {
    if (afterEquals) {
      idText += char;
    }
    if (char === "=") {
      afterEquals = true;
    }
  }
  return idText;
}


// תגיות בראש העמוד: סוגי ארוחה, סגנון, בשרי/חלבי/פרווה, התאמות תזונתיות
function renderTags(recipe) {
  var html = "";
  for (var meal of recipe.meals) {
    html += '<span class="tag">' + MEAL_LABELS[meal] + "</span>";
  }
  html += '<span class="tag">' + STYLE_LABELS[recipe.style] + "</span>";
  html += '<span class="tag">' + KOSHER_TYPE_LABELS[getKosherType(recipe)] + "</span>";
  for (var diet of getRecipeDiets(recipe)) {
    html += '<span class="tag tag-green">' + DIET_LABELS[diet] + "</span>";
  }
  document.getElementById("recipe-tags").innerHTML = html;
}


/* ---------------------------------------------------------
   רשימת המצרכים עם סימון "יש לך" / "חסר לך"
   match = תוצאת calculateMatch, או null אם המשתמש עוד לא חיפש
   --------------------------------------------------------- */
function renderIngredients(recipe, match) {
  var html = "";

  // האינדקס i משמש כדי לקחת את הכמות המתאימה מ-recipe.amounts
  for (var i = 0; i < recipe.ingredients.length; i++) {
    var ingredient = recipe.ingredients[i];
    var text = findIngredient(ingredient).emoji + " " + recipe.amounts[i];

    if (match === null) {
      html += '<li><span class="status-icon">•</span>' + text + "</li>";
    } else if (match.have.includes(ingredient)) {
      html += '<li class="have"><span class="status-icon">✓</span>' + text +
              '<span class="have-label">יש לך</span></li>';
    } else {
      html += '<li class="missing-item"><span class="status-icon">✕</span>' + text +
              '<span class="missing-label">חסר לך</span></li>';
    }
  }
  document.getElementById("ingredient-list").innerHTML = html;

  html = "";
  for (var basic of recipe.basics) {
    html += "<li>" + basic + "</li>";
  }
  document.getElementById("basics-list").innerHTML = html;
}


// פס ההתאמה ("יש לך 3 מתוך 4 מרכיבים")
function renderMatch(recipe, match) {
  if (match === null) {
    // בלי חיפוש אין מה להשוות – מסתירים את פס ההתאמה ואת "התאמה"
    document.getElementById("match-box").style.display = "none";
    document.getElementById("fact-match-item").style.display = "none";
    return;
  }
  document.getElementById("match-bar-fill").style.width = match.percent + "%";
  document.getElementById("match-text").innerHTML =
    "יש לך <strong>" + match.have.length + " מתוך " + recipe.ingredients.length + "</strong> מרכיבים (" + match.percent + "%)";
  document.getElementById("fact-match").innerHTML = match.percent + "%";
}


// שלבי ההכנה – כל שלב עם עיגול ממוספר
function renderSteps(recipe) {
  var html = "";
  for (var i = 0; i < recipe.steps.length; i++) {
    html += '<li><span class="step-number">' + (i + 1) + "</span><span>" + recipe.steps[i] + "</span></li>";
  }
  document.getElementById("steps-list").innerHTML = html;
}


// מצב כפתור השמירה
function renderSaveButton(saved) {
  if (saved) {
    saveRecipeButton.innerHTML = "♥ נשמר במועדפים";
  } else {
    saveRecipeButton.innerHTML = "♡ שמירה למועדפים";
  }
}


/* ---------------------------------------------------------
   מילוי כל העמוד
   --------------------------------------------------------- */
function renderRecipe(recipe) {
  document.title = recipe.name + " | מה במקרר?";   // הכותרת בלשונית הדפדפן
  document.getElementById("breadcrumb-current").innerHTML = recipe.name;
  document.getElementById("recipe-title").innerHTML = recipe.name;
  document.getElementById("recipe-desc").innerHTML = recipe.description;

  var image = document.getElementById("recipe-image");
  image.src = recipe.image;
  image.alt = recipe.name;

  document.getElementById("fact-time").innerHTML = recipe.time + " דק'";
  document.getElementById("fact-difficulty").innerHTML = DIFFICULTY_LABELS[recipe.difficulty];
  document.getElementById("fact-servings").innerHTML = recipe.servings;
  document.getElementById("recipe-tip").innerHTML = recipe.tip;

  // ההתאמה מחושבת מול המרכיבים של החיפוש האחרון
  var lastSearch = getLastSearch();
  var match = null;
  if (lastSearch !== null) {
    match = calculateMatch(recipe, lastSearch.ingredients);
  }

  renderTags(recipe);
  renderIngredients(recipe, match);
  renderMatch(recipe, match);
  renderSteps(recipe);
  renderSaveButton(isFavorite(recipe.id));
}


/* =========================================================
   מאזין אירוע: שמירה למועדפים
   ========================================================= */
saveRecipeButton.addEventListener("click", function () {
  var nowSaved = toggleFavorite(currentRecipe.id);
  renderSaveButton(nowSaved);
});


/* =========================================================
   הפעלה כשהעמוד נטען
   ========================================================= */
currentRecipe = getRecipeById(getRecipeIdFromUrl());

if (currentRecipe === null) {
  // מזהה חסר או לא קיים – מצב קצה
  document.getElementById("recipe-article").style.display = "none";
  document.getElementById("breadcrumb-current").innerHTML = "מתכון לא נמצא";
  document.getElementById("recipe-not-found").style.display = "block";
} else {
  renderRecipe(currentRecipe);
}
