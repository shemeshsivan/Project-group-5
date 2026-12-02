/* =========================================================
   home.js – עמוד החיפוש (השירות המרכזי)
   - בניית ההשלמה האוטומטית וכפתורי המרכיבים הנפוצים מתוך data.js
   - ניהול רשימת "המרכיבים שלי": הוספה, הסרה, ולידציה
   - חסימת מרכיבים שסותרים את ההעדפות התזונתיות שסומנו
   - שליחת החיפוש: שמירת הבקשה ומעבר לעמוד התוצאות
   ========================================================= */

// ---------- הפניות לאלמנטים בעמוד ----------
var searchForm = document.getElementById("search-form");
var ingredientInput = document.getElementById("ingredient-input");
var addButton = document.getElementById("add-ingredient-btn");
var ingredientError = document.getElementById("ingredient-error");
var selectedList = document.getElementById("selected-list");
var selectedCount = document.getElementById("selected-count");
var ingredientsDatalist = document.getElementById("ingredients-list");
var commonChipsList = document.getElementById("common-chips");
var dietNote = document.getElementById("diet-note");
var dishStyleSelect = document.getElementById("dish-style");
var mealRadios = searchForm.querySelectorAll('input[name="meal"]');
var dietBoxes = searchForm.querySelectorAll('input[name="diet"]');

// ---------- המצב של העמוד: מערך המרכיבים שהמשתמש בחר ----------
var selectedIngredients = [];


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
   השלמה אוטומטית (datalist) – כל המרכיבים בקטלוג,
   חוץ ממרכיבים שסותרים את ההעדפות התזונתיות שסומנו
   --------------------------------------------------------- */
function renderDatalist() {
  var diets = getSelectedDiets();
  var html = "";
  for (var item of ingredientsCatalog) {
    if (getDietConflict(item.name, diets) === "") {
      html += '<option value="' + item.name + '">' + item.emoji + " " + item.name + "</option>";
    }
  }
  ingredientsDatalist.innerHTML = html;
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

  for (var name of commonIngredients) {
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
   (הצ'יפים וההשלמה האוטומטית נבנים מחדש בלי אפשרות לבחור אותם)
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

  renderDatalist();
  renderSelectedList();
}


/* =========================================================
   מאזיני אירועים (Event Listeners)
   ========================================================= */

// לחיצה על "הוספה"
addButton.addEventListener("click", function () {
  if (addIngredient(ingredientInput.value)) {
    ingredientInput.value = "";   // ניקוי השדה אחרי הוספה מוצלחת
  }
});

// כשמתחילים להקליד שוב – הודעת השגיאה נעלמת
ingredientInput.addEventListener("input", hideError);

// שינוי בהעדפות התזונה (שלב 3)
for (var box of dietBoxes) {
  box.addEventListener("change", applyDietRestrictions);
}

/* שליחת הטופס ("מה אפשר להכין?")
   - אם נשאר טקסט בשדה (למשל לחצו Enter) – מוסיפים אותו לרשימה ונשארים בעמוד
   - בלי אף מרכיב – לא מחפשים
   - אחרת: שומרים את הבקשה, והטופס ממשיך לעמוד התוצאות (action="results.html") */
searchForm.addEventListener("submit", function (event) {
  if (ingredientInput.value !== "") {
    event.preventDefault();          // נשארים בעמוד
    if (addIngredient(ingredientInput.value)) {
      ingredientInput.value = "";
    }
    return;
  }

  if (selectedIngredients.length === 0) {
    event.preventDefault();
    showError("בחרו לפחות מרכיב אחד כדי שנוכל למצוא מתכונים");
    return;
  }

  var meal = "any";
  for (var radio of mealRadios) {
    if (radio.checked) {
      meal = radio.value;
    }
  }

  // הבקשה שנשלחת לשרת – בחלק ב' נשמרת בדפדפן, ועמוד התוצאות קורא אותה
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
document.getElementById("user-name").innerHTML = getUser().name;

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

var lastSearch = getLastSearch();
if (lastSearch !== null) {
  // יש חיפוש קודם – ממשיכים ממנו (נוח כשלוחצים "שינוי החיפוש")
  selectedIngredients = lastSearch.ingredients;
  setFormChoices(lastSearch.meal, lastSearch.style, lastSearch.diets);
} else {
  // חיפוש ראשון: ההעדפות מהפרופיל
  var preferences = getPreferences();
  setFormChoices(preferences.defaultMeal, "any", preferences.diets);
}

applyDietRestrictions();   // בונה את הרשימות, ומסיר מרכיבים שסותרים את ההעדפות
