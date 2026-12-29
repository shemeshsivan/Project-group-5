/* =========================================================
   common.js – פונקציות משותפות לכל העמודים
   - תרגום ערכים לעברית (סוג ארוחה, קושי וכו')
   - שמירה וטעינה בדפדפן (localStorage)
   - הצגה בטוחה של טקסט שמשתמשים כתבו (escapeHtml)
   - מיון תוצאות ובניית כרטיס מתכון
   - תפריט ההמבורגר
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
   המשתמשים, המועדפים, ההעדפות והדירוגים נשמרים בבסיס הנתונים.
   בדפדפן נשמרים רק: token ופרטי המשתמש המחובר (מהשרת),
   והגדרות החיפוש האחרון, כדי להעביר אותן בין העמודים.
   localStorage שומר רק טקסט, ולכן:
   JSON.stringify – הופך מערך / אובייקט לטקסט לפני השמירה
   JSON.parse     – מחזיר את הטקסט למערך / אובייקט בזמן הקריאה
   try / catch – אם נשמר טקסט פגום, מחזירים את ערך ברירת המחדל.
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


// המשתמש המחובר: { id, name, email }
function getUser() {
  return loadFromStorage("user", { id: 0, name: "", email: "" });
}

// החיפוש האחרון: { ingredients: [...], meal, style, diets: [...] }
function getLastSearch() {
  return loadFromStorage("lastSearch", null);
}


/* ---------------------------------------------------------
   הצגה בטוחה של טקסט שמשתמש כתב (שם, תגובה)
   בלי זה, תגובה כמו "<img ...>" הייתה הופכת לקוד בעמוד של כל מי
   שצופה בה. כאן התווים המיוחדים הופכים לטקסט רגיל.
   --------------------------------------------------------- */
function escapeHtml(text) {
  var result = "";
  for (var char of text) {
    if (char === "&") {
      result += "&amp;";
    } else if (char === "<") {
      result += "&lt;";
    } else if (char === ">") {
      result += "&gt;";
    } else if (char === '"') {
      result += "&quot;";
    } else {
      result += char;
    }
  }
  return result;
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
   מיון רשימת תוצאות – כל פריט ברשימה הוא מתכון שהגיע מהשרת
   sortBy: "match" (התאמה, גבוה לנמוך) / "time" (זמן, קצר לארוך)
           / "difficulty" (קושי, קל לקשה) / "rating" (דירוג, גבוה לנמוך)
   שיטה: מיון בועות – עוברים על הרשימה שוב ושוב, ומחליפים
   כל שני פריטים סמוכים שנמצאים בסדר הפוך, עד שאין יותר החלפות.
   --------------------------------------------------------- */
function sortKey(recipe, sortBy) {
  if (sortBy === "time") {
    return recipe.time;
  }
  if (sortBy === "difficulty") {
    return DIFFICULTY_ORDER[recipe.difficulty];
  }
  if (sortBy === "rating") {
    return 5 - recipe.ratingAverage;   // מתכון בלי דירוג (null) נחשב 0 ומופיע בסוף
  }
  return 100 - recipe.percent;         // התאמה גבוהה ← מפתח קטן ← מופיעה ראשונה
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


// "⭐ 4.5 (2)" או "⭐ אין דירוג"
function ratingText(average, count) {
  if (count === 0) {
    return "⭐ אין דירוג";
  }
  return "⭐ " + average + " (" + count + ")";
}


/* ---------------------------------------------------------
   בניית ה-HTML של כרטיס מתכון
   recipe – המתכון כפי שהגיע מהשרת. בתוצאות חיפוש יש בו גם
            percent (אחוז התאמה), have (מה יש) ו-missing (מה חסר)
   mode   – "result" (תוצאה ראשית), "near" (הצעה קרובה) או "saved" (מועדפים)
   isSaved – האם המתכון שמור במועדפים (קובע את צורת הלב)
   הכפתורים מקבלים value = מזהה המתכון, כדי שהמאזין ידע על איזה מתכון לחצו.
   --------------------------------------------------------- */
function buildRecipeCard(recipe, mode, isSaved) {
  var hasMatch = (mode !== "saved");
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
  if (hasMatch) {
    html += '<span class="' + matchBadgeClass(recipe.percent) + '">' + recipe.percent + '% התאמה</span>';
  }
  html += '<span class="tag">' + mealsText(recipe.meals) + '</span>';
  html += '</div>';

  html += '<h3><a href="' + link + '">' + recipe.name + '</a></h3>';

  html += '<ul class="recipe-meta">';
  html += '<li>⏱ ' + recipe.time + ' דקות</li>';
  html += '<li>📊 ' + DIFFICULTY_LABELS[recipe.difficulty] + '</li>';
  html += '<li>' + ratingText(recipe.ratingAverage, recipe.ratingCount) + '</li>';
  if (hasMatch) {
    html += '<li>🥕 ' + recipe.have.length + '/' + recipe.totalCount + ' מרכיבים</li>';
  }
  html += '</ul>';

  // מה חסר למשתמש
  if (hasMatch) {
    if (recipe.missing.length === 0) {
      html += '<p class="missing missing-none">✓ יש לך את כל המרכיבים</p>';
    } else {
      var missingWithEmoji = [];
      for (var item of recipe.missing) {
        missingWithEmoji.push(item.emoji + " " + item.name);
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
    if (isSaved) {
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
   תפריט ההמבורגר (בנייד) – בכל העמודים שאחרי ההתחברות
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
