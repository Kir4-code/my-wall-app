const Database = require('better-sqlite3');
const path = require('path');

// Создаём или открываем базу данных
const db = new Database(path.join(__dirname, 'wall.db'));

// Включаем поддержку внешних ключей
db.pragma('foreign_keys = ON');

// Создаём таблицы (если их нет)
db.exec(`
  CREATE TABLE IF NOT EXISTS users (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    username TEXT UNIQUE NOT NULL,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
  );

  CREATE TABLE IF NOT EXISTS posts (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER NOT NULL,
    text TEXT,
    image_url TEXT,  -- теперь храним base64 или путь к файлу
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE
  );

  CREATE TABLE IF NOT EXISTS reactions (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    post_id INTEGER NOT NULL,
    user_id INTEGER NOT NULL,
    emoji TEXT NOT NULL,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (post_id) REFERENCES posts (id) ON DELETE CASCADE,
    FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE
    -- Убрали UNIQUE - теперь можно спамить!
  );
`);

// Добавляем тестового пользователя (если нет)
const user = db.prepare('SELECT * FROM users WHERE username = ?').get('alice');
if (!user) {
  db.prepare('INSERT INTO users (username) VALUES (?)').run('alice');
  console.log('👤 Создан тестовый пользователь: alice');
}

// Добавляем тестовый пост для проверки (если нет постов)
const postCount = db.prepare('SELECT COUNT(*) as count FROM posts').get();
if (postCount.count === 0) {
  db.prepare(`
    INSERT INTO posts (user_id, text) 
    VALUES (?, ?)
  `).run(1, '👋 Привет! Это тестовый пост');
  console.log('📝 Создан тестовый пост');
}

console.log('✅ База данных готова');
console.log('📊 Таблицы: users, posts, reactions');
console.log('🔥 Режим реакций: без ограничений');

module.exports = db;