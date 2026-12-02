/* =========================================================
   common.js – פונקציות משותפות לכל העמודים
   - תרגום ערכים לעברית (סוג ארוחה, קושי וכו')
   - שמירה וטעינה של נתונים בדפדפן (localStorage)
   - חישוב אחוז ההתאמה והתאמות תזונתיות
   - בניית כרטיס מתכון
   - תפריט ההמבורגר והתנתקות
   הקובץ נטען אחרי data.js ולפני קובץ העמוד.
   ========================================================= */

// ---------- תרגום ערכים לעברית (אובייקטים: שם: ערך) ----------
var MEAL_LABELS = { breakfast: "בוקר", lunch: "צהריים", dinner: "ערב", any: "כל הארוחות" };
var STYLE_LABELS = {
  any: "כל הסגנונות", quick: "מהיר", light: "קליל", home: "ביתי ומשביע",
  baked: "מאפה / אפוי", soup: "מרק", salad: "סלט"
};
var DIET_LABELS = {
  "vegetarian": "צמחוני", "vegan": "טבעוני",
  "gluten-free": "ללא גלוטן", "dairy-free": "ללא חלב", "kosher": "כשר"
};
var KOSHER_TYPE_LABELS = { meat: "בשרי", dairy: "חלבי", parve: "פרווה" };
var DIFFICULTY_LABELS = { easy: "קל", medium: "בינוני", hard: "מאתגר" };
var DIFFICULTY_ORDER = { easy: 1, medium: 2, hard: 3 };   // למיון "מהקל לקשה"

// סף ההתאמה לתוצאות הראשיות (מחלק א': 70% ומעלה)
var MATCH_THRESHOLD = 70;


/* ---------------------------------------------------------
   שמירה וטעינה בדפדפן
   בחלק ב' אין שרת, ולכן נתונים שצריכים לעבור בין העמודים
   (משתמשים, מועדפים, העדפות, החיפוש האחרון) נשמרים ב-localStorage.
   localStorage שומר רק טקסט, ולכן:
   JSON.stringify – הופך מערך / אובייקט לטקסט לפני השמירה
   JSON.parse     – מחזיר את הטקסט למערך / אובייקט בזמן הקריאה
   try / catch – אם נשמר בדפדפן טקסט פגום, JSON.parse זורק שגיאה;
                 במקום שהעמוד יקרוס, מחזירים את ערך ברירת המחדל.
   בחלק ג' הנתונים האלה יישמרו בשרת ובבסיס הנתונים.
   --------------------------------------------------------- */
function loadFromStorage(key, defaultValue) {
  try {
    var text = localStorage.getItem(key);
    if (text === null) {
      return defaultValue;     // עדיין לא נשמר כלום
    }
    return JSON.parse(text);
  } catch (error) {
    return defaultValue;       // הדפדפן חוסם שמירה – ממשיכים עם ערך ברירת מחדל
  }
}

function saveToStorage(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch (error) {
    console.log("לא ניתן לשמור בדפדפן: " + error);
  }
}

function removeFromStorage(key) {
  try {
    localStorage.removeItem(key);
  } catch (error) {
    console.log("לא ניתן למחוק מהדפדפן: " + error);
  }
}


// ---------- נתוני המשתמש ----------

// המשתמש המחובר: { name, email }
function getUser() {
  return loadFromStorage("user", { name: "אורח", email: "" });
}

// העדפות קבועות מהפרופיל
function getPreferences() {
  return loadFromStorage("preferences", { diets: [], defaultMeal: "any" });
}

// החיפוש האחרון: { ingredients: [...], meal, style, diets: [...] }
function getLastSearch() {
  return loadFromStorage("lastSearch", null);
}

/* ---------------------------------------------------------
   משתמשים רשומים – מערך של { name, email, password }
   ⚠️ שמירת סיסמה בדפדפן אינה מאובטחת – זו סימולציה בלבד.
   בחלק ג' האימות יעבור לשרת והסיסמאות יוצפנו.
   --------------------------------------------------------- */
function getUsers() {
  return loadFromStorage("users", []);
}

// מחזירה את המשתמש עם האימייל הזה, או null אם אין כזה
function findUserByEmail(email) {
  for (var user of getUsers()) {
    if (user.email === email) {
      return user;
    }
  }
  return null;
}

function addUser(name, email, password) {
  var users = getUsers();
  users.push({ name: name, email: email, password: password });
  saveToStorage("users", users);
}


// ---------- מועדפים: מערך של מזהי מתכונים ----------
function getFavorites() {
  return loadFromStorage("favorites", []);   // משתמש חדש מתחיל בלי מועדפים
}

function isFavorite(recipeId) {
  return getFavorites().includes(recipeId);
}

// הוספה / הסרה מהמועדפים. מחזירה true אם המתכון שמור אחרי הפעולה
function toggleFavorite(recipeId) {
  var favorites = getFavorites();
  var newFavorites = [];
  var nowSaved = true;

  for (var id of favorites) {
    if (id === recipeId) {
      nowSaved = false;          // היה שמור – לא מעתיקים אותו (= הסרה)
    } else {
      newFavorites.push(id);
    }
  }
  if (nowSaved) {
    newFavorites.push(recipeId); // לא היה שמור – מוסיפים
  }

  saveToStorage("favorites", newFavorites);
  return nowSaved;
}


/* ---------------------------------------------------------
   חיפוש בנתונים
   --------------------------------------------------------- */

// מתכון לפי מזהה. == משווה ערכים, ולכן עובד גם כשהמזהה הגיע כטקסט ("10")
function getRecipeById(id) {
  for (var recipe of recipes) {
    if (recipe.id == id) {
      return recipe;
    }
  }
  return null;
}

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
  var item = findIngredient(name);
  if (item === null) {
    return name;
  }
  return item.emoji + " " + name;
}

// מחברת רשימה לטקסט אחד עם מפריד: ["א", "ב"] ← "א, ב"
function listToText(list, separator) {
  var text = "";
  for (var i = 0; i < list.length; i++) {
    if (i > 0) {
      text += separator;
    }
    text += list[i];
  }
  return text;
}


/* ---------------------------------------------------------
   חישוב אחוז ההתאמה – הלב של השירות
   אחוז התאמה = (מרכיבי המתכון שיש למשתמש ÷ כל מרכיבי המתכון) × 100
   מרכיבי יסוד (recipe.basics) לא נספרים.
   האחוז מעוגל למספר השלם הקרוב עם Math.round (למשל 2 מתוך 3 = 67)
   מחזירה אובייקט: { percent, have: [...], missing: [...] }
   --------------------------------------------------------- */
function calculateMatch(recipe, userIngredients) {
  var have = [];
  var missing = [];

  for (var ingredient of recipe.ingredients) {
    if (userIngredients.includes(ingredient)) {
      have.push(ingredient);
    } else {
      missing.push(ingredient);
    }
  }

  // Math.round – מעגל למספר השלם הקרוב (למשל 66.67 ← 67)
  var percent = Math.round(have.length / recipe.ingredients.length * 100);

  return { percent: percent, have: have, missing: missing };
}


/* ---------------------------------------------------------
   התאמות תזונתיות – מחושבות מתוך הדגלים של המרכיבים בקטלוג
   מחזירה מערך, למשל ["vegetarian", "gluten-free", "kosher"]
   --------------------------------------------------------- */
function getRecipeDiets(recipe) {
  var hasMeat = false;
  var hasFish = false;
  var hasDairy = false;
  var hasEgg = false;
  var hasGluten = false;
  var hasHoney = false;

  for (var name of recipe.ingredients) {
    var item = findIngredient(name);
    if (item.meat) { hasMeat = true; }
    if (item.fish) { hasFish = true; }
    if (item.dairy) { hasDairy = true; }
    if (item.egg) { hasEgg = true; }
    if (item.gluten) { hasGluten = true; }
    if (item.honey) { hasHoney = true; }
  }

  var diets = [];
  // צמחוני: בלי בשר ועוף (דגים מותרים)
  if (!hasMeat) {
    diets.push("vegetarian");
  }
  if (!hasMeat && !hasFish && !hasDairy && !hasEgg && !hasHoney) {
    diets.push("vegan");
  }
  if (!hasGluten) {
    diets.push("gluten-free");
  }
  if (!hasDairy) {
    diets.push("dairy-free");
  }
  // כשרות: אסור לשלב בשר וחלב באותו מתכון (כל המרכיבים בקטלוג כשרים)
  if (!(hasMeat && hasDairy)) {
    diets.push("kosher");
  }
  return diets;
}

// בשרי / חלבי / פרווה (דגים וביצים נחשבים פרווה)
function getKosherType(recipe) {
  var type = "parve";
  for (var name of recipe.ingredients) {
    var item = findIngredient(name);
    if (item.meat) {
      return "meat";
    }
    if (item.dairy) {
      type = "dairy";
    }
  }
  return type;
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


/* ---------------------------------------------------------
   מיון רשימת תוצאות – כל פריט ברשימה הוא { recipe, match }
   sortBy: "match" (התאמה, גבוה לנמוך) / "time" (זמן, קצר לארוך)
           / "difficulty" (קושי, קל לקשה)
   שיטה: מיון בועות – עוברים על הרשימה שוב ושוב, ומחליפים
   כל שני פריטים סמוכים שנמצאים בסדר הפוך, עד שאין יותר החלפות.
   --------------------------------------------------------- */
function sortKey(item, sortBy) {
  if (sortBy === "time") {
    return item.recipe.time;
  }
  if (sortBy === "difficulty") {
    return DIFFICULTY_ORDER[item.recipe.difficulty];
  }
  return 100 - item.match.percent;   // התאמה גבוהה ← מפתח קטן ← מופיעה ראשונה
}

function sortResults(list, sortBy) {
  var swapped = true;
  while (swapped) {
    swapped = false;
    for (var i = 0; i < list.length - 1; i++) {
      if (sortKey(list[i], sortBy) > sortKey(list[i + 1], sortBy)) {
        var temp = list[i];          // החלפה בין שני פריטים סמוכים
        list[i] = list[i + 1];
        list[i + 1] = temp;
        swapped = true;
      }
    }
  }
  return list;
}


// ---------- עזרי תצוגה ----------

// "בוקר · צהריים"
function mealsText(meals) {
  var labels = [];
  for (var meal of meals) {
    labels.push(MEAL_LABELS[meal]);
  }
  return listToText(labels, " · ");
}

// מחלקת הצבע של תג ההתאמה: ירוק (70%+), חרדל (50–69%), אפור (פחות)
function matchBadgeClass(percent) {
  if (percent >= MATCH_THRESHOLD) {
    return "match-badge";
  } else if (percent >= 50) {
    return "match-badge match-medium";
  } else {
    return "match-badge match-low";
  }
}


/* ---------------------------------------------------------
   בניית ה-HTML של כרטיס מתכון
   recipe – אובייקט המתכון
   match  – תוצאת calculateMatch, או null (בעמוד המועדפים)
   mode   – "result" (תוצאה ראשית), "near" (הצעה קרובה) או "saved" (מועדפים)
   הכפתורים מקבלים value = מזהה המתכון, כדי שהמאזין ידע על איזה מתכון לחצו.
   --------------------------------------------------------- */
function buildRecipeCard(recipe, match, mode) {
  var link = "recipe.html?id=" + recipe.id;
  var cardClass = "recipe-card";
  if (mode === "near") {
    cardClass = "recipe-card near-card";
  }

  var html = '<article class="' + cardClass + '">';
  html += '<img src="' + recipe.image + '" alt="' + recipe.name + '">';
  html += '<div class="recipe-card-body">';

  // שורה עליונה: תג התאמה + סוגי ארוחה
  html += '<div class="recipe-card-top">';
  if (match !== null) {
    html += '<span class="' + matchBadgeClass(match.percent) + '">' + match.percent + '% התאמה</span>';
  }
  html += '<span class="tag">' + mealsText(recipe.meals) + '</span>';
  html += '</div>';

  html += '<h3><a href="' + link + '">' + recipe.name + '</a></h3>';

  html += '<ul class="recipe-meta">';
  html += '<li>⏱ ' + recipe.time + ' דקות</li>';
  html += '<li>📊 ' + DIFFICULTY_LABELS[recipe.difficulty] + '</li>';
  if (match !== null) {
    html += '<li>🥕 ' + match.have.length + '/' + recipe.ingredients.length + ' מרכיבים</li>';
  }
  html += '</ul>';

  // מה חסר למשתמש
  if (match !== null) {
    if (match.missing.length === 0) {
      html += '<p class="missing missing-none">✓ יש לך את כל המרכיבים</p>';
    } else {
      var missingWithEmoji = [];
      for (var name of match.missing) {
        missingWithEmoji.push(withEmoji(name));
      }
      html += '<p class="missing">חסר: ' + listToText(missingWithEmoji, ", ") + '</p>';
    }
  }

  // כפתורים
  html += '<div class="recipe-card-actions">';
  if (mode === "saved") {
    html += '<a href="' + link + '" class="btn btn-primary">לצפייה</a>';
    html += '<button type="button" class="btn btn-danger" value="' + recipe.id + '"' +
            ' aria-label="הסרת ' + recipe.name + ' מהמועדפים">הסרה</button>';
  } else {
    var buttonClass = "btn btn-primary";
    if (mode === "near") {
      buttonClass = "btn btn-secondary";
    }
    html += '<a href="' + link + '" class="' + buttonClass + '">לפרטי המתכון</a>';
    if (isFavorite(recipe.id)) {
      html += '<button type="button" class="save-btn saved" value="' + recipe.id + '" aria-label="הסרה מהמועדפים">♥</button>';
    } else {
      html += '<button type="button" class="save-btn" value="' + recipe.id + '" aria-label="שמירה למועדפים">♡</button>';
    }
  }
  html += '</div>';

  html += '</div></article>';
  return html;
}


/* ---------------------------------------------------------
   כפתור הלב – שמירה / הסרה מהמועדפים (בעמוד התוצאות)
   button.value = מזהה המתכון (נכתב בבניית הכרטיס)
   --------------------------------------------------------- */
function handleSaveClick(button) {
  var recipe = getRecipeById(button.value);
  var nowSaved = toggleFavorite(recipe.id);

  if (nowSaved) {
    button.setAttribute("class", "save-btn saved");
    button.innerHTML = "♥";
    button.setAttribute("aria-label", "הסרה מהמועדפים");
  } else {
    button.setAttribute("class", "save-btn");
    button.innerHTML = "♡";
    button.setAttribute("aria-label", "שמירה למועדפים");
  }
}


/* ---------------------------------------------------------
   תפריט ההמבורגר (בנייד) והתנתקות – בכל העמודים שאחרי ההתחברות
   --------------------------------------------------------- */
var menuButton = document.getElementById("menu-button");
var mainNav = document.getElementById("main-nav");
var menuOpen = false;

if (menuButton !== null) {
  menuButton.addEventListener("click", function () {
    menuOpen = !menuOpen;
    if (menuOpen) {
      mainNav.setAttribute("class", "main-nav open");   // .main-nav.open מוצג (style.css)
      menuButton.setAttribute("aria-label", "סגירת התפריט");
    } else {
      mainNav.setAttribute("class", "main-nav");
      menuButton.setAttribute("aria-label", "פתיחת התפריט");
    }
  });
}

var logoutLink = document.getElementById("logout-link");
if (logoutLink !== null) {
  logoutLink.addEventListener("click", function () {
    removeFromStorage("user");          // המשתמש כבר לא מחובר
    removeFromStorage("lastSearch");
  });
}
