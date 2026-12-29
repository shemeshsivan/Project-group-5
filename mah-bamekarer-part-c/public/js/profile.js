/* =========================================================
   profile.js – עמוד המועדפים והפרופיל
   1. מבקש מהשרת את פרטי המשתמש המחובר (GET /api/profile).
   2. מבקש את המתכונים השמורים (GET /api/favorites) ובונה כרטיסים.
   3. הסרת מתכון (DELETE /api/favorites/:id) – ואז הרשימה נטענת מחדש.
   4. שמירת העדפות (PUT /api/profile/preferences).
   ========================================================= */

var savedGrid = document.getElementById("saved-grid");
var savedCount = document.getElementById("saved-count");
var savedEmpty = document.getElementById("saved-empty");
var preferencesForm = document.getElementById("preferences-form");
var prefSuccess = document.getElementById("pref-success");
var defaultMealSelect = document.getElementById("default-meal");
var dietBoxes = preferencesForm.querySelectorAll('input[name="diet"]');


// ---------- פרטי המשתמש וההעדפות שלו ----------
function renderProfile(profile) {
  document.getElementById("profile-name").innerHTML = escapeHtml(profile.name);
  document.getElementById("profile-email").innerHTML = escapeHtml(profile.email);
  document.getElementById("profile-avatar").innerHTML = escapeHtml(profile.name.slice(0, 1));   // האות הראשונה
  fillPreferencesForm(profile.diets, profile.defaultMeal);
}


/* ---------------------------------------------------------
   בניית כרטיסי המועדפים
   --------------------------------------------------------- */
function renderFavorites(favorites) {
  var html = "";
  var count = favorites.length;

  for (var recipe of favorites) {
    html += buildRecipeCard(recipe, "saved", true);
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
      // המתכון שמור (true), ולכן toggleFavorite מסיר אותו. אחר כך טוענים את הרשימה מחדש
      toggleFavorite(this.value, true, this, loadFavorites);
    });
  }
}


function loadFavorites() {
  sendRequest("GET", "/api/favorites", null, renderFavorites, showPageError);
}


/* ---------------------------------------------------------
   העדפות – מילוי הטופס לפי מה שנשמר
   --------------------------------------------------------- */
function fillPreferencesForm(diets, defaultMeal) {
  for (var box of dietBoxes) {
    box.checked = diets.includes(box.value);
  }
  defaultMealSelect.value = defaultMeal;
}


/* =========================================================
   מאזיני אירועים (Event Listeners)
   ========================================================= */

// שמירת העדפות
preferencesForm.addEventListener("submit", function (event) {
  event.preventDefault();   // שולחים עם fetch, בלי לטעון את העמוד מחדש

  var diets = [];
  for (var box of dietBoxes) {
    if (box.checked) {
      diets.push(box.value);
    }
  }

  sendRequest("PUT", "/api/profile/preferences",
    { diets: diets, defaultMeal: defaultMealSelect.value },
    function (saved) {
      hidePageError();
      // השרת מחזיר את ההעדפות כפי שנשמרו (למשל, טבעוני מסמן גם צמחוני)
      fillPreferencesForm(saved.diets, saved.defaultMeal);

      // גם החיפוש האחרון מתעדכן – כדי שלא יוצעו מתכונים שסותרים את ההעדפות
      var lastSearch = getLastSearch();
      if (lastSearch !== null) {
        lastSearch.diets = saved.diets;
        saveToStorage("lastSearch", lastSearch);
      }
      prefSuccess.style.display = "block";   // משוב על פעולה תקינה
    }, showPageError);
});

// שינוי אחרי שמירה – הודעת ההצלחה נעלמת עד השמירה הבאה
preferencesForm.addEventListener("change", function () {
  prefSuccess.style.display = "none";
});


// ---------- הפעלה כשהעמוד נטען ----------
sendRequest("GET", "/api/profile", null, renderProfile, showPageError);
loadFavorites();
