/* =========================================================
   recipe.js – עמוד פרטי מתכון
   1. קורא את מזהה המתכון מהכתובת (recipe.html?id=2)
      ומבקש אותו מהשרת (GET /api/recipes/2).
   2. ממלא את התבנית: שם, תמונה, תגיות, מצרכים, שלבים.
   3. מסמן אילו מצרכים יש למשתמש ואילו חסרים לו,
      לפי החיפוש האחרון שלו.
   4. כפתור "שמירה למועדפים".
   הדירוגים והתגובות נמצאים בקובץ נפרד: reviews.js
   ========================================================= */

var saveRecipeButton = document.getElementById("save-recipe-btn");
var currentRecipe = null;
var currentIsSaved = false;      // האם המתכון שמור במועדפים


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


/* ---------------------------------------------------------
   אחוז ההתאמה של המתכון הזה מול המרכיבים של החיפוש האחרון
   מחזירה { percent, have: [שמות] }
   --------------------------------------------------------- */
function calculateMatch(recipe, userIngredients) {
  var have = [];
  for (var item of recipe.ingredients) {
    if (userIngredients.includes(item.name)) {
      have.push(item.name);
    }
  }
  return { percent: Math.round(have.length / recipe.ingredients.length * 100), have: have };
}


/* ---------------------------------------------------------
   האם יש במתכון מרכיב מסוג מסוים?
   type = "meat" / "fish" / "dairy" / "egg" / "gluten" / "honey"
   השרת מחזיר לכל מרכיב 1 (כן) או 0 (לא) בכל סוג
   --------------------------------------------------------- */
function contains(recipe, type) {
  for (var item of recipe.ingredients) {
    if (item[type] === 1) {
      return true;
    }
  }
  return false;
}

// ההתאמות התזונתיות של המתכון, למשל ["vegetarian", "kosher"]
function getRecipeDiets(recipe) {
  var hasMeat = contains(recipe, "meat");
  var hasDairy = contains(recipe, "dairy");
  var diets = [];

  if (!hasMeat) {                      // דגים מותרים
    diets.push("vegetarian");
  }
  if (!hasMeat && !hasDairy && !contains(recipe, "fish") &&
      !contains(recipe, "egg") && !contains(recipe, "honey")) {
    diets.push("vegan");
  }
  if (!contains(recipe, "gluten")) {
    diets.push("gluten-free");
  }
  if (!hasDairy) {
    diets.push("dairy-free");
  }
  if (!(hasMeat && hasDairy)) {        // אסור לשלב בשר וחלב באותו מתכון
    diets.push("kosher");
  }
  return diets;
}

// בשרי / חלבי / פרווה (דגים וביצים נחשבים פרווה)
function getKosherType(recipe) {
  if (contains(recipe, "meat")) {
    return "meat";
  }
  if (contains(recipe, "dairy")) {
    return "dairy";
  }
  return "parve";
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

  for (var ingredient of recipe.ingredients) {
    var text = ingredient.emoji + " " + ingredient.amount;

    if (match === null) {
      html += '<li><span class="status-icon">•</span>' + text + "</li>";
    } else if (match.have.includes(ingredient.name)) {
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
}


/* =========================================================
   מאזין אירוע: שמירה למועדפים / הסרה
   ========================================================= */
saveRecipeButton.addEventListener("click", function () {
  toggleFavorite(currentRecipe.id, currentIsSaved, saveRecipeButton, function (nowSaved) {
    currentIsSaved = nowSaved;
    renderSaveButton(nowSaved);
  });
});


/* =========================================================
   הפעלה כשהעמוד נטען
   ========================================================= */

// המתכון הגיע מהשרת
function showRecipe(recipe) {
  currentRecipe = recipe;
  renderRecipe(recipe);
  document.getElementById("recipe-article").style.display = "block";
  loadReviews();                       // reviews.js

  // האם המתכון כבר שמור במועדפים?
  sendRequest("GET", "/api/favorites", null, function (favorites) {
    for (var favorite of favorites) {
      if (favorite.id === recipe.id) {
        currentIsSaved = true;
      }
    }
    renderSaveButton(currentIsSaved);
  }, showPageError);
}

// השרת לא החזיר מתכון
function showRecipeError(message, status) {
  if (status === 400 || status === 404) {   // מזהה שגוי או מתכון שלא קיים
    document.getElementById("breadcrumb-current").innerHTML = "מתכון לא נמצא";
    document.getElementById("recipe-not-found").style.display = "block";
  } else {
    showPageError(message);
  }
}

// העמוד נשאר ריק עד שהמתכון מגיע
document.getElementById("recipe-article").style.display = "none";

var recipeId = getRecipeIdFromUrl();
if (recipeId === "") {
  showRecipeError("", 404);
} else {
  sendRequest("GET", "/api/recipes/" + encodeURIComponent(recipeId), null, showRecipe, showRecipeError);
}
