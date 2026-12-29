/* =========================================================
   reviews.js – דירוגים ותגובות בעמוד המתכון
   המידע משותף לכל המשתמשים: דירוג שמשתמשת אחת שולחת
   משנה את הממוצע שכולן רואות.
   לכל משתמש דירוג אחד במתכון:
   - מי שעוד לא דירג רואה טופס ריק, והשליחה מוסיפה דירוג (POST).
   - מי שכבר דירג לא רואה טופס. ליד הדירוג שלו ברשימה יש כפתורי
     "עריכה" (הטופס נפתח, והשליחה מעדכנת – PUT) ו"מחיקה" (DELETE).
   נטען לפני recipe.js, שמפעיל את loadReviews אחרי שהמתכון הגיע.
   ========================================================= */

var reviewForm = document.getElementById("review-form");
var reviewRating = document.getElementById("review-rating");
var reviewComment = document.getElementById("review-comment");
var reviewSubmit = document.getElementById("review-submit");
var reviewCancel = document.getElementById("review-cancel");
var reviewFormTitle = document.getElementById("review-form-title");
var reviewsList = document.getElementById("reviews-list");
var reviewRatingError = document.getElementById("review-rating-error");
var reviewError = document.getElementById("review-error");
var reviewSuccess = document.getElementById("review-success");

// הדירוג הקיים של המשתמש המחובר, או null אם עוד לא דירג
var myReview = null;


// 4 ← "★★★★☆"
function starsText(rating) {
  var text = "";
  for (var i = 1; i <= 5; i++) {
    if (i <= rating) {
      text += "★";
    } else {
      text += "☆";
    }
  }
  return text;
}

function hideReviewMessages() {
  reviewRatingError.style.display = "none";
  reviewError.style.display = "none";
  reviewSuccess.style.display = "none";
}


/* ---------------------------------------------------------
   הצגת הדירוגים. data = { average, count, reviews: [...] }
   --------------------------------------------------------- */
function renderReviews(data) {
  var summary = document.getElementById("reviews-summary");
  if (data.count === 0) {
    summary.innerHTML = "עדיין אין דירוגים. אפשר להיות הראשונים!";
  } else if (data.count === 1) {
    summary.innerHTML = "⭐ " + data.average + " מתוך 5 (דירוג אחד)";
  } else {
    summary.innerHTML = "⭐ " + data.average + " מתוך 5 (" + data.count + " דירוגים)";
  }

  // הדירוג בראש העמוד
  var fact = document.getElementById("fact-rating");
  if (data.count === 0) {
    fact.innerHTML = "–";
  } else {
    fact.innerHTML = "⭐ " + data.average;
  }

  myReview = null;
  var html = "";
  for (var review of data.reviews) {
    var name = escapeHtml(review.userName);
    if (review.userId === getUser().id) {
      myReview = review;
      name += " (הדירוג שלי)";
    }
    html += "<li><strong>" + name + "</strong> ";
    html += '<span class="review-stars" role="img" aria-label="' + review.rating + ' מתוך 5">' + starsText(review.rating) + "</span> ";
    html += '<span class="review-date">' + new Date(review.updatedAt).toLocaleDateString("he-IL") + "</span>";
    if (review.comment !== "") {
      html += '<p class="review-comment">' + escapeHtml(review.comment) + "</p>";
    }
    if (review.userId === getUser().id) {
      html += '<div class="my-review-actions">';
      html += '<button type="button" class="btn btn-secondary" id="review-edit">עריכה</button>';
      html += '<button type="button" class="btn btn-danger" id="review-delete">מחיקה</button>';
      html += "</div>";
    }
    html += "</li>";
  }
  reviewsList.innerHTML = html;

  // הכפתורים של הדירוג שלי נוצרו עכשיו – מחברים להם מאזינים
  if (myReview !== null) {
    document.getElementById("review-edit").addEventListener("click", openEditForm);
    document.getElementById("review-delete").addEventListener("click", deleteMyReview);
  }
  resetReviewForm();
}

// הטופס חוזר להיות ריק. מוצג רק למי שעוד לא דירג
function resetReviewForm() {
  reviewRating.value = "";
  reviewComment.value = "";
  reviewFormTitle.innerHTML = "הכנתם? ספרו איך יצא";
  reviewSubmit.innerHTML = "שליחת הדירוג";
  reviewCancel.style.display = "none";
  if (myReview === null) {
    reviewForm.style.display = "block";
  } else {
    reviewForm.style.display = "none";
  }
}

// לחיצה על "עריכה": הטופס נפתח עם הדירוג הקיים
function openEditForm() {
  hideReviewMessages();
  reviewRating.value = myReview.rating;
  reviewComment.value = myReview.comment;
  reviewFormTitle.innerHTML = "עריכת הדירוג שלי";
  reviewSubmit.innerHTML = "שמירת השינויים";
  reviewCancel.style.display = "inline-block";
  reviewForm.style.display = "block";
  reviewRating.focus();
}

// לחיצה על "מחיקה"
function deleteMyReview() {
  hideReviewMessages();
  this.disabled = true;          // מונע לחיצה כפולה עד שמגיעה תשובה
  sendRequest("DELETE", "/api/reviews/" + myReview.id, null, function () {
    reviewSaved("✓ הדירוג נמחק");
  }, function (message) {
    loadReviews();               // הרשימה נבנית מחדש, והכפתור חוזר לפעול
    reviewFailed(message);
  });
}

function loadReviews() {
  sendRequest("GET", "/api/recipes/" + currentRecipe.id + "/reviews", null, renderReviews, showPageError);
}


// ---------- אחרי תשובה מהשרת לשמירה או למחיקה ----------
function reviewSaved(message) {
  reviewSubmit.disabled = false;
  reviewSuccess.innerHTML = message;
  reviewSuccess.style.display = "block";
  loadReviews();                 // הממוצע והרשימה מגיעים מחדש מהשרת
}

function reviewFailed(message) {
  reviewSubmit.disabled = false;
  reviewError.innerHTML = message;
  reviewError.style.display = "block";
}


/* =========================================================
   מאזיני אירועים (Event Listeners)
   ========================================================= */
reviewForm.addEventListener("submit", function (event) {
  event.preventDefault();
  hideReviewMessages();

  if (reviewRating.value === "") {
    reviewRatingError.innerHTML = "בחרו דירוג בין 1 ל-5 כוכבים";
    reviewRatingError.style.display = "block";
    return;
  }

  var body = { rating: Number(reviewRating.value), comment: reviewComment.value };
  reviewSubmit.disabled = true;  // מונע שליחה כפולה עד שמגיעה תשובה

  if (myReview === null) {
    sendRequest("POST", "/api/recipes/" + currentRecipe.id + "/reviews", body, function () {
      reviewSaved("✓ הדירוג נשמר, תודה!");
    }, reviewFailed);
  } else {
    sendRequest("PUT", "/api/reviews/" + myReview.id, body, function () {
      reviewSaved("✓ הדירוג עודכן");
    }, reviewFailed);
  }
});

// "ביטול" בזמן עריכה – הטופס נסגר, והדירוג הקיים לא משתנה
reviewCancel.addEventListener("click", function () {
  hideReviewMessages();
  resetReviewForm();
});
