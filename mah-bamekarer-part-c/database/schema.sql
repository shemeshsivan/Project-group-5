-- =========================================================
-- schema.sql – בסיס הנתונים והטבלאות של "מה במקרר?"
-- utf8mb4 נדרש כדי לשמור עברית ואימוג'י
-- =========================================================
SET NAMES utf8mb4;
CREATE DATABASE IF NOT EXISTS mah_bamekarer
  CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE mah_bamekarer;

-- משתמשים רשומים. הסיסמה נשמרת כ-hash בלבד
CREATE TABLE IF NOT EXISTS users (
  id            INT NOT NULL AUTO_INCREMENT PRIMARY KEY,
  name          VARCHAR(100) NOT NULL,
  email         VARCHAR(255) NOT NULL UNIQUE,
  password_hash CHAR(128) NOT NULL,
  password_salt CHAR(32) NOT NULL,
  diets         SET('vegetarian', 'vegan', 'gluten-free', 'dairy-free', 'kosher') NOT NULL DEFAULT '',
  default_meal  ENUM('any', 'breakfast', 'lunch', 'dinner') NOT NULL DEFAULT 'any',
  created_at    TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- התחברויות פעילות: איזה token שייך לאיזה משתמש
CREATE TABLE IF NOT EXISTS sessions (
  token      CHAR(64) NOT NULL PRIMARY KEY,
  user_id    INT NOT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

-- קטלוג המרכיבים. עמודות is_ משמשות לחישוב ההתאמה התזונתית
CREATE TABLE IF NOT EXISTS ingredients (
  id        INT NOT NULL PRIMARY KEY,
  name      VARCHAR(50) NOT NULL UNIQUE,
  emoji     VARCHAR(10) NOT NULL,
  is_meat   BOOLEAN NOT NULL DEFAULT FALSE,
  is_fish   BOOLEAN NOT NULL DEFAULT FALSE,
  is_dairy  BOOLEAN NOT NULL DEFAULT FALSE,
  is_egg    BOOLEAN NOT NULL DEFAULT FALSE,
  is_gluten BOOLEAN NOT NULL DEFAULT FALSE,
  is_honey  BOOLEAN NOT NULL DEFAULT FALSE,
  is_common BOOLEAN NOT NULL DEFAULT FALSE
);

-- מתכונים. basics = מרכיבי יסוד שלא נספרים בהתאמה, אחד בכל שורה
CREATE TABLE IF NOT EXISTS recipes (
  id          INT NOT NULL PRIMARY KEY,
  name        VARCHAR(100) NOT NULL,
  image       VARCHAR(255) NOT NULL,
  emoji       VARCHAR(10) NOT NULL,
  description VARCHAR(500) NOT NULL,
  meals       SET('breakfast', 'lunch', 'dinner') NOT NULL,
  style       ENUM('quick', 'light', 'home', 'baked', 'soup', 'salad') NOT NULL,
  difficulty  ENUM('easy', 'medium', 'hard') NOT NULL,
  time        INT NOT NULL,
  servings    INT NOT NULL,
  basics      TEXT NOT NULL,
  tip         VARCHAR(500) NOT NULL
);

-- קשר רבים-לרבים: אילו מרכיבים יש בכל מתכון, ובאיזו כמות
CREATE TABLE IF NOT EXISTS recipe_ingredients (
  recipe_id     INT NOT NULL,
  ingredient_id INT NOT NULL,
  amount        VARCHAR(100) NOT NULL,
  position      INT NOT NULL,
  PRIMARY KEY (recipe_id, ingredient_id),
  FOREIGN KEY (recipe_id) REFERENCES recipes(id),
  FOREIGN KEY (ingredient_id) REFERENCES ingredients(id)
);

-- שלבי ההכנה, לפי הסדר
CREATE TABLE IF NOT EXISTS recipe_steps (
  recipe_id   INT NOT NULL,
  step_number INT NOT NULL,
  instruction VARCHAR(500) NOT NULL,
  PRIMARY KEY (recipe_id, step_number),
  FOREIGN KEY (recipe_id) REFERENCES recipes(id)
);

-- קשר רבים-לרבים: אילו מתכונים שמר כל משתמש
CREATE TABLE IF NOT EXISTS favorites (
  user_id    INT NOT NULL,
  recipe_id  INT NOT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (user_id, recipe_id),
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  FOREIGN KEY (recipe_id) REFERENCES recipes(id)
);

-- דירוגים ותגובות. UNIQUE = דירוג אחד לכל משתמש בכל מתכון
CREATE TABLE IF NOT EXISTS reviews (
  id         INT NOT NULL AUTO_INCREMENT PRIMARY KEY,
  user_id    INT NOT NULL,
  recipe_id  INT NOT NULL,
  rating     TINYINT NOT NULL CHECK (rating BETWEEN 1 AND 5),
  comment    VARCHAR(500) NOT NULL DEFAULT '',
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  UNIQUE (user_id, recipe_id),
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  FOREIGN KEY (recipe_id) REFERENCES recipes(id)
);
