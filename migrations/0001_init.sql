-- Corrections to the texts bundled with the app. A row replaces one text in one language;
-- with no rows the app shows exactly what it was built with.
CREATE TABLE content_override (
  kind       TEXT NOT NULL CHECK (kind IN ('place', 'hero', 'history')),
  key        TEXT NOT NULL,              -- place id, or index of the hero / history moment
  field      TEXT NOT NULL,              -- e.g. name, text, title
  lang       TEXT NOT NULL CHECK (lang IN ('en', 'bg', 'cs', 'sk', 'de')),
  value      TEXT NOT NULL,
  updated_at TEXT NOT NULL DEFAULT (datetime('now')),
  PRIMARY KEY (kind, key, field, lang)
);

-- A class is just a code a teacher hands out. No accounts, no personal data.
CREATE TABLE class (
  code       TEXT PRIMARY KEY,
  name       TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

-- Best result per nickname, game and grade band inside a class.
CREATE TABLE score (
  class_code TEXT NOT NULL REFERENCES class(code) ON DELETE CASCADE,
  nick       TEXT NOT NULL,
  game       TEXT NOT NULL,
  grade      TEXT NOT NULL,
  score      INTEGER NOT NULL,
  updated_at TEXT NOT NULL DEFAULT (datetime('now')),
  PRIMARY KEY (class_code, nick, game, grade)
);
CREATE INDEX score_board ON score (class_code, game, grade, score DESC);
