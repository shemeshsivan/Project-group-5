/* =========================================================
   profile.js – עמוד המועדפים והפרופיל
   1. מציג את פרטי המשתמש המחובר.
   2. בונה את כרטיסי המתכונים השמורים מתוך רשימת המועדפים.
   3. הסרת מתכון – הרשימה מתעדכנת והכרטיסים נבנים מחדש.
   4. העדפות: טעינה, שמירה והודעת הצלחה.
   ========================================================= */

var savedGrid = document.getElementById("saved-grid");
var savedCount = document.getElementById("saved-count");
var savedEmpty = document.getElementById("saved-empty");
var preferencesForm = document.getElementById("preferences-form");
var prefSuccess = document.getElementById("pref-success");
var defaultMealSelect = document.getElementById("default-meal");
var dietBoxes = preferencesForm.querySelectorAll('input[name="diet"]');


// ---------- פרטי המשתמש ----------
function renderUser() {
  var user = getUser();
  document.getElementById("profile-name").innerHTML = user.name;
  document.getElementById("profile-email").innerHTML = user.email;
  document.getElementById("profile-avatar").innerHTML = user.name.slice(0, 1);   // האות הראשונה של השם
}


/* ---------------------------------------------------------
   בניית כרטיסי המועדפים
   --------------------------------------------------------- */
function renderFavorites() {
  var html = "";
  var count = 0;

  for (var id of getFavorites()) {
    var recipe = getRecipeById(id);
    if (recipe !== null) {          // מדלגים על מזהה שכבר לא קיים במאגר
      html += buildRecipeCard(recipe, null, "saved");
      count++;
    }
  }
  savedGrid.innerHTML = html;

  // מונה ומצב ריק
  if (count === 1) {
    savedCount.innerHTML = "מתכון אחד";
  } else {
    savedCount.innerHTML = count + " מתכונים";
  }
  if (count === 0) {
    savedGrid.style.display = "none";
    savedEmpty.style.display = "block";
  } else {
    savedGrid.style.display = "grid";
    savedEmpty.style.display = "none";
  }

  // מאזינים לכפתורי "הסרה" שנוצרו עכשיו (value = מזהה המתכון)
  for (var button of savedGrid.querySelectorAll(".btn-danger")) {
    button.addEventListener("click", function () {
      var recipe = getRecipeById(this.value);
      toggleFavorite(recipe.id);     // הסרה מרשימת המועדפים
      renderFavorites();             // בנייה מחדש – הכרטיס נעלם והמונה מתעדכן
    });
  }
}


/* ---------------------------------------------------------
   העדפות – מילוי הטופס לפי מה שנשמר
   --------------------------------------------------------- */
function loadPreferencesForm() {
  var preferences = getPreferences();
  for (var box of dietBoxes) {
    box.checked = preferences.diets.includes(box.value);
  }
  defaultMealSelect.value = preferences.defaultMeal;
}


/* =========================================================
   מאזיני אירועים (Event Listeners)
   ========================================================= */

// שמירת העדפות
preferencesForm.addEventListener("submit", function (event) {
  event.preventDefault();   // אין שרת בשלב זה – שומרים בדפדפן במקום לשלוח

  // טבעוני הוא גם צמחוני – אם סומן טבעוני, מסמנים צמחוני אוטומטית
  var veganBox = preferencesForm.querySelector('input[value="vegan"]');
  var vegetarianBox = preferencesForm.querySelector('input[value="vegetarian"]');
  if (veganBox.checked) {
    vegetarianBox.checked = true;
  }

  var diets = [];
  for (var box of dietBoxes) {
    if (box.checked) {
      diets.push(box.value);
    }
  }

  saveToStorage("preferences", { diets: diets, defaultMeal: defaultMealSelect.value });

  // גם החיפוש האחרון מתעדכן להעדפות החדשות – כדי שלא יוצעו מתכונים שסותרים אותן
  var lastSearch = getLastSearch();
  if (lastSearch !== null) {
    lastSearch.diets = diets;
    saveToStorage("lastSearch", lastSearch);
  }

  prefSuccess.style.display = "block";   // משוב על פעולה תקינה
});

// שינוי אחרי שמירה – הודעת ההצלחה נעלמת עד השמירה הבאה
preferencesForm.addEventListener("change", function () {
  prefSuccess.style.display = "none";
});


// ---------- הפעלה כשהעמוד נטען ----------
renderUser();
renderFavorites();
loadPreferencesForm();
