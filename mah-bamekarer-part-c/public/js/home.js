/* =========================================================
   home.js – עמוד החיפוש (השירות המרכזי)
   - טעינת קטלוג המרכיבים והפרופיל מהשרת
   - בניית ההשלמה האוטומטית וכפתורי המרכיבים הנפוצים
   - ניהול רשימת "המרכיבים שלי": הוספה, הסרה, ולידציה
   - חסימת מרכיבים שסותרים את ההעדפות התזונתיות שסומנו
   - שליחת החיפוש: עמוד התוצאות שולח את הבקשה לשרת
   ========================================================= */

// ---------- הפניות לאלמנטים בעמוד ----------
var searchForm = document.getElementById("search-form");
var ingredientInput = document.getElementById("ingredient-input");
var addButton = document.getElementById("add-ingredient-btn");
var ingredientError = document.getElementById("ingredient-error");
var selectedList = document.getElementById("selected-list");
var selectedCount = document.getElementById("selected-count");
var suggestionsField = document.getElementById("suggestions-field");
var suggestionsList = document.getElementById("suggestions");
var noIngredientsDialog = document.getElementById("no-ingredients-dialog");
var commonChipsList = document.getElementById("common-chips");
var dietNote = document.getElementById("diet-note");
var dishStyleSelect = document.getElementById("dish-style");
var mealRadios = searchForm.querySelectorAll('input[name="meal"]');
var dietBoxes = searchForm.querySelectorAll('input[name="diet"]');

// ---------- המצב של העמוד: מערך המרכיבים שהמשתמש בחר ----------
var selectedIngredients = [];

// קטלוג המרכיבים – מגיע מהשרת כשהעמוד נטען (GET /api/ingredients)
var ingredientsCatalog = [];


// מרכיב מהקטלוג לפי שם
function findIngredient(name) {
  for (var item of ingredientsCatalog) {
    if (item.name === name) {
      return item;
    }
  }
  return null;
}

// "🥚 ביצים"
function withEmoji(name) {
  return findIngredient(name).emoji + " " + name;
}

/* ---------------------------------------------------------
   האם מרכיב סותר העדפה תזונתית?
   (כשר לא נבדק כאן – מרכיב בודד אף פעם לא "לא כשר",
   רק שילוב של בשר וחלב באותו מתכון)
   מחזירה את שם ההעדפה שהמרכיב סותר, למשל "צמחוני",
   או מחרוזת ריקה ("") אם אין סתירה.
   --------------------------------------------------------- */
function getDietConflict(ingredientName, diets) {
  var item = findIngredient(ingredientName);
  if (item === null) {
    return "";
  }
  // טבעוני: בלי בשר, דגים, מוצרי חלב, ביצים ודבש
  if (diets.includes("vegan") && (item.meat || item.fish || item.dairy || item.egg || item.honey)) {
    return DIET_LABELS["vegan"];
  }
  // צמחוני: בלי בשר ועוף (דגים מותרים)
  if (diets.includes("vegetarian") && item.meat) {
    return DIET_LABELS["vegetarian"];
  }
  // ללא גלוטן: בלי קמח, לחם, פסטה, שיבולת שועל, רוטב סויה וכו'
  if (diets.includes("gluten-free") && item.gluten) {
    return DIET_LABELS["gluten-free"];
  }
  // ללא חלב: בלי מוצרי חלב
  if (diets.includes("dairy-free") && item.dairy) {
    return DIET_LABELS["dairy-free"];
  }
  return "";
}


// ההעדפות התזונתיות שמסומנות כרגע בטופס
function getSelectedDiets() {
  var diets = [];
  for (var box of dietBoxes) {
    if (box.checked) {
      diets.push(box.value);
    }
  }
  return diets;
}


/* ---------------------------------------------------------
   השלמה אוטומטית – רשימת הצעות מתחת לשדה החיפוש
   מוצגים רק מרכיבים ש: מכילים את מה שהוקלד, עוד לא נבחרו,
   ולא סותרים את ההעדפות התזונתיות שסומנו
   --------------------------------------------------------- */
function getSuggestions() {
  var diets = getSelectedDiets();
  var suggestions = [];
  for (var item of ingredientsCatalog) {
    if (item.name.includes(ingredientInput.value) &&
        !selectedIngredients.includes(item.name) &&
        getDietConflict(item.name, diets) === "") {
      suggestions.push(item);
    }
  }
  return suggestions;
}

function showSuggestions() {
  var html = "";
  for (var item of getSuggestions()) {
    html += '<li><button type="button" class="suggestion" value="' + item.name + '">' +
            '<span class="suggestion-emoji">' + item.emoji + "</span>" + item.name + "</button></li>";
  }
  if (html === "") {
    html = '<li class="no-suggestions">לא נמצא מרכיב מתאים</li>';
  }
  suggestionsList.innerHTML = html;
  suggestionsList.style.display = "grid";

  // לחיצה על הצעה מוסיפה את המרכיב מיד, בלי ללחוץ על "הוספה"
  for (var button of suggestionsList.querySelectorAll(".suggestion")) {
    button.addEventListener("click", function () {
      addIngredient(this.value);
      ingredientInput.value = "";
      ingredientInput.focus();       // חוזרים לשדה, כדי להוסיף מרכיב נוסף
      showSuggestions();
    });
  }
}

function hideSuggestions() {
  suggestionsList.style.display = "none";
}


/* ---------------------------------------------------------
   כפתורי המרכיבים הנפוצים
   - מרכיב שנבחר מקבל class="chip selected" (ירוק)
   - מרכיב שסותר העדפה מקבל class="chip blocked" ו-disabled (מחוק בקו)
   value של כל כפתור = שם המרכיב
   --------------------------------------------------------- */
function renderChips() {
  var diets = getSelectedDiets();
  var html = "";

  for (var item of ingredientsCatalog) {
    if (!item.common) {
      continue;            // כפתורים רק למרכיבים שמסומנים כנפוצים
    }
    var name = item.name;
    var conflict = getDietConflict(name, diets);

    if (conflict !== "") {
      html += '<li><button type="button" class="chip blocked" value="' + name + '" disabled' +
              ' title="לא מתאים להעדפה ' + conflict + '">' + withEmoji(name) + "</button></li>";
    } else if (selectedIngredients.includes(name)) {
      html += '<li><button type="button" class="chip selected" value="' + name + '">✓ ' + withEmoji(name) + "</button></li>";
    } else {
      html += '<li><button type="button" class="chip" value="' + name + '">' + withEmoji(name) + "</button></li>";
    }
  }
  commonChipsList.innerHTML = html;

  // הכפתורים נוצרו עכשיו – מחברים לכל אחד מאזין לחיצה
  for (var chip of commonChipsList.querySelectorAll(".chip")) {
    chip.addEventListener("click", function () {
      // this = הכפתור שנלחץ; this.value = שם המרכיב
      if (selectedIngredients.includes(this.value)) {
        removeIngredient(this.value);
      } else {
        addIngredient(this.value);
      }
    });
  }
}


/* ---------------------------------------------------------
   רשימת "המרכיבים שלי" + המונה
   --------------------------------------------------------- */
function renderSelectedList() {
  var html = "";
  for (var ingredient of selectedIngredients) {
    html += '<li class="selected-item">' + withEmoji(ingredient) +
            ' <button type="button" class="remove-btn" value="' + ingredient + '"' +
            ' aria-label="הסרת ' + ingredient + '">✕</button></li>';
  }
  if (selectedIngredients.length === 0) {
    html = '<li class="empty-hint">עדיין לא נבחרו מרכיבים</li>';
  }

  selectedList.innerHTML = html;
  selectedCount.innerHTML = selectedIngredients.length;

  // לכפתורי ✕ החדשים מחברים מאזין לחיצה
  for (var button of selectedList.querySelectorAll(".remove-btn")) {
    button.addEventListener("click", function () {
      removeIngredient(this.value);
    });
  }

  renderChips();   // הצ'יפים מסומנים לפי מה שנבחר
}


// ---------- הודעות שגיאה ליד שדה החיפוש ----------
function showError(message) {
  ingredientError.innerHTML = message;
  ingredientError.style.display = "block";
}

function hideError() {
  ingredientError.innerHTML = "";
  ingredientError.style.display = "none";
}

// האם הטקסט מכיל רק אותיות בעברית, רווחים, גרש, גרשיים ומקף
function isHebrewText(text) {
  for (var char of text) {
    var allowed = (char >= "א" && char <= "ת") || char === " " ||
                  char === "'" || char === '"' || char === "-";
    if (!allowed) {
      return false;
    }
  }
  return true;
}


/* ---------------------------------------------------------
   הוספת מרכיב לרשימה – עם ולידציה
   מחזירה true אם המרכיב נוסף, ו-false אם לא (עם הודעת שגיאה)
   --------------------------------------------------------- */
function addIngredient(name) {
  if (name === "") {
    showError("הקלידו שם של מרכיב לפני ההוספה");
    return false;
  }
  if (!isHebrewText(name)) {
    showError("שם מרכיב יכול להכיל אותיות בעברית בלבד – בלי מספרים או סימנים מיוחדים");
    return false;
  }
  if (findIngredient(name) === null) {
    showError("לא נמצא מרכיב מתאים. בחרו מרכיב מהרשימה הנפתחת");
    return false;
  }
  if (selectedIngredients.includes(name)) {
    showError("המרכיב \"" + name + "\" כבר נמצא ברשימה שלך");
    return false;
  }
  // מרכיב שסותר את ההעדפה התזונתית שסומנה (למשל עוף כשמסומן "צמחוני")
  var conflict = getDietConflict(name, getSelectedDiets());
  if (conflict !== "") {
    showError("\"" + name + "\" לא מתאים להעדפה \"" + conflict + "\". אפשר לבטל את ההעדפה בשלב 3 לחיפוש הזה.");
    return false;
  }

  selectedIngredients.push(name);
  hideError();
  renderSelectedList();
  return true;
}


// הסרת מרכיב – בונים רשימה חדשה בלי המרכיב שהוסר
function removeIngredient(name) {
  var newList = [];
  for (var ingredient of selectedIngredients) {
    if (ingredient !== name) {
      newList.push(ingredient);
    }
  }
  selectedIngredients = newList;
  renderSelectedList();
}


/* ---------------------------------------------------------
   העדפות תזונה: הסרת מרכיבים שסותרים את ההעדפות שסומנו
   (הצ'יפים נבנים מחדש בלי אפשרות לבחור אותם)
   --------------------------------------------------------- */
function applyDietRestrictions() {
  var diets = getSelectedDiets();
  var removed = [];
  var kept = [];

  for (var ingredient of selectedIngredients) {
    if (getDietConflict(ingredient, diets) !== "") {
      removed.push(ingredient);
    } else {
      kept.push(ingredient);
    }
  }
  selectedIngredients = kept;

  if (removed.length > 0) {
    dietNote.innerHTML = "בגלל ההעדפה התזונתית הוסרו מהרשימה: " + listToText(removed, ", ") + ".";
    dietNote.style.display = "block";
  } else {
    dietNote.style.display = "none";
  }

  renderSelectedList();
}


/* =========================================================
   מאזיני אירועים (Event Listeners)
   ========================================================= */

// מוסיף את מה שהוקלד בשדה. אם נשארה הצעה אחת בלבד ("עגב" ← עגבנייה), מוסיף אותה
function addTypedIngredient() {
  var name = ingredientInput.value.trim();
  var suggestions = getSuggestions();
  if (name !== "" && suggestions.length === 1) {
    name = suggestions[0].name;
  }
  if (addIngredient(name)) {
    ingredientInput.value = "";      // ניקוי השדה אחרי הוספה מוצלחת
  }
  hideSuggestions();
}

// לחיצה על "הוספה"
addButton.addEventListener("click", addTypedIngredient);

// רשימת ההצעות נפתחת כשלוחצים על השדה, ומתעדכנת עם כל אות שמקלידים
ingredientInput.addEventListener("click", showSuggestions);
ingredientInput.addEventListener("input", function () {
  hideError();                       // כשמתחילים להקליד שוב, הודעת השגיאה נעלמת
  showSuggestions();
});

// הרשימה נסגרת בלחיצה מחוץ לה, במעבר לשדה אחר (Tab) או במקש Escape
document.addEventListener("click", function (event) {
  // composedPath – כל האלמנטים שהלחיצה עברה דרכם
  if (!event.composedPath().includes(suggestionsField)) {
    hideSuggestions();
  }
});
suggestionsField.addEventListener("focusout", function (event) {
  // relatedTarget = האלמנט שעברו אליו (null אם לא עברו לאף אחד)
  if (event.relatedTarget !== null && !suggestionsField.contains(event.relatedTarget)) {
    hideSuggestions();
  }
});
suggestionsField.addEventListener("keydown", function (event) {
  if (event.key === "Escape") {
    hideSuggestions();
  }
});

// כפתור האישור בחלונית "עוד לא בחרתם מרכיבים"
document.getElementById("dialog-ok").addEventListener("click", function () {
  noIngredientsDialog.close();
});
// אחרי סגירת החלונית (בכפתור או ב-Escape) הסמן עובר לשדה החיפוש
noIngredientsDialog.addEventListener("close", function () {
  ingredientInput.focus();
});

// שינוי בהעדפות התזונה (שלב 3)
for (var box of dietBoxes) {
  box.addEventListener("change", applyDietRestrictions);
}

/* שליחת הטופס ("מה אפשר להכין?")
   - אם נשאר טקסט בשדה (למשל לחצו Enter) – מוסיפים אותו לרשימה ונשארים בעמוד
   - בלי אף מרכיב – לא מחפשים, ונפתחת חלונית עם הסבר
   - אחרת: שומרים את הבקשה, והטופס ממשיך לעמוד התוצאות (action="results.html") */
searchForm.addEventListener("submit", function (event) {
  if (ingredientInput.value !== "") {
    event.preventDefault();          // נשארים בעמוד
    addTypedIngredient();
    return;
  }

  if (selectedIngredients.length === 0) {
    event.preventDefault();
    noIngredientsDialog.showModal();
    return;
  }

  var meal = "any";
  for (var radio of mealRadios) {
    if (radio.checked) {
      meal = radio.value;
    }
  }

  // הגדרות החיפוש עוברות לעמוד התוצאות, והוא שולח אותן לשרת
  saveToStorage("lastSearch", {
    ingredients: selectedIngredients,
    meal: meal,
    style: dishStyleSelect.value,
    diets: getSelectedDiets()
  });
});


/* =========================================================
   מצב התחלתי כשהעמוד נטען
   ========================================================= */

// ברכה עם שם המשתמש המחובר
document.getElementById("user-name").innerHTML = escapeHtml(getUser().name);

// מסמן ברדיו, ברשימה ובתיבות הסימון את הערכים שהתקבלו
function setFormChoices(meal, style, diets) {
  for (var radio of mealRadios) {
    radio.checked = (radio.value === meal);
  }
  dishStyleSelect.value = style;
  for (var box of dietBoxes) {
    box.checked = diets.includes(box.value);
  }
}

// ממלא את העמוד אחרי שהקטלוג והפרופיל הגיעו מהשרת
function startPage(profile) {
  var lastSearch = getLastSearch();
  if (lastSearch !== null) {
    // יש חיפוש קודם – ממשיכים ממנו (נוח כשלוחצים "שינוי החיפוש")
    selectedIngredients = lastSearch.ingredients;
    setFormChoices(lastSearch.meal, lastSearch.style, lastSearch.diets);
  } else {
    // חיפוש ראשון: ההעדפות מהפרופיל
    setFormChoices(profile.defaultMeal, "any", profile.diets);
  }
  applyDietRestrictions();   // בונה את הרשימות, ומסיר מרכיבים שסותרים את ההעדפות
}

// שתי בקשות, אחת אחרי השנייה: קודם הקטלוג ואז הפרופיל
sendRequest("GET", "/api/ingredients", null, function (ingredients) {
  ingredientsCatalog = ingredients;
  sendRequest("GET", "/api/profile", null, startPage, showPageError);
}, showPageError);
