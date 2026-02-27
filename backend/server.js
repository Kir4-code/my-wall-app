const express = require('express');
const cors = require('cors');
const db = require('./database');

const app = express();
const PORT = 3000;

// Разрешаем большие JSON (для фото в base64)
app.use(express.json({ limit: '10mb' }));
app.use(cors());

// ============ ПОСТЫ ============

// Получить все посты
app.get('/api/posts', (req, res) => {
  try {
    const posts = db.prepare(`
      SELECT 
        p.*,
        u.username,
        GROUP_CONCAT(r.emoji) as reactions
      FROM posts p
      JOIN users u ON p.user_id = u.id
      LEFT JOIN reactions r ON p.id = r.post_id
      GROUP BY p.id
      ORDER BY p.created_at DESC
    `).all();
    
    posts.forEach(post => {
      post.reactions = post.reactions ? post.reactions.split(',') : [];
    });
    
    res.json(posts);
  } catch (error) {
    console.error('Ошибка получения постов:', error);
    res.status(500).json({ error: error.message });
  }
});

// Создать пост (теперь с фото!)
app.post('/api/posts', (req, res) => {
  const { text, userId = 1, image } = req.body;
  
  // Можно пост без текста, но с фото
  if (!text && !image) {
    return res.status(400).json({ error: 'Нужен текст или фото' });
  }

  try {
    const result = db.prepare(
      'INSERT INTO posts (user_id, text, image_url) VALUES (?, ?, ?)'
    ).run(userId, text || '', image || null);
    
    const newPost = db.prepare(`
      SELECT p.*, u.username 
      FROM posts p
      JOIN users u ON p.user_id = u.id
      WHERE p.id = ?
    `).get(result.lastInsertRowid);
    
    newPost.reactions = [];
    res.status(201).json(newPost);
  } catch (error) {
    console.error('Ошибка создания поста:', error);
    res.status(500).json({ error: error.message });
  }
});

// Удалить пост (добавим позже)
app.delete('/api/posts/:postId', (req, res) => {
  const { postId } = req.params;
  const { userId = 1 } = req.body; // пока все посты у одного юзера

  try {
    // Сначала удаляем реакции (внешний ключ)
    db.prepare('DELETE FROM reactions WHERE post_id = ?').run(postId);
    
    // Потом пост
    const result = db.prepare('DELETE FROM posts WHERE id = ? AND user_id = ?').run(postId, userId);
    
    if (result.changes === 0) {
      return res.status(404).json({ error: 'Пост не найден' });
    }
    
    res.json({ success: true });
  } catch (error) {
    console.error('Ошибка удаления:', error);
    res.status(500).json({ error: error.message });
  }
});

// ============ РЕАКЦИИ ============

// Добавить реакцию (ТЕПЕРЬ БЕЗ ОГРАНИЧЕНИЙ - СПАСИБО)
app.post('/api/posts/:postId/reactions', (req, res) => {
  const { postId } = req.params;
  const { emoji, userId = 1 } = req.body;

  if (!emoji) {
    return res.status(400).json({ error: 'Нужен эмодзи' });
  }

  try {
    // Убрали проверку на уникальность - можно ставить сколько хочешь!
    db.prepare(
      'INSERT INTO reactions (post_id, user_id, emoji) VALUES (?, ?, ?)'
    ).run(postId, userId, emoji);
    
    // Получаем все реакции поста для ответа
    const reactions = db.prepare(
      'SELECT emoji FROM reactions WHERE post_id = ?'
    ).all(postId);
    
    res.json({ 
      success: true, 
      reactions: reactions.map(r => r.emoji)
    });
  } catch (error) {
    console.error('Ошибка реакции:', error);
    res.status(500).json({ error: error.message });
  }
});

// Удалить реакцию (на будущее)
app.delete('/api/posts/:postId/reactions', (req, res) => {
  const { postId } = req.params;
  const { emoji, userId = 1 } = req.body;

  try {
    const result = db.prepare(
      'DELETE FROM reactions WHERE post_id = ? AND user_id = ? AND emoji = ?'
    ).run(postId, userId, emoji);
    
    res.json({ success: true, deleted: result.changes });
  } catch (error) {
    console.error('Ошибка удаления реакции:', error);
    res.status(500).json({ error: error.message });
  }
});

// ============ ПОЛЬЗОВАТЕЛИ (на будущее) ============

// Создать пользователя
app.post('/api/users', (req, res) => {
  const { username } = req.body;

  if (!username) {
    return res.status(400).json({ error: 'Нужно имя' });
  }

  try {
    const result = db.prepare(
      'INSERT INTO users (username) VALUES (?)'
    ).run(username);
    
    const user = db.prepare('SELECT * FROM users WHERE id = ?').get(result.lastInsertRowid);
    res.status(201).json(user);
  } catch (error) {
    if (error.code === 'SQLITE_CONSTRAINT_UNIQUE') {
      res.status(400).json({ error: 'Такое имя уже есть' });
    } else {
      console.error('Ошибка создания пользователя:', error);
      res.status(500).json({ error: error.message });
    }
  }
});

// Получить всех пользователей
app.get('/api/users', (req, res) => {
  try {
    const users = db.prepare('SELECT id, username, created_at FROM users').all();
    res.json(users);
  } catch (error) {
    console.error('Ошибка получения пользователей:', error);
    res.status(500).json({ error: error.message });
  }
});

// Запуск сервера
app.listen(PORT, () => {
  console.log(`🚀 Сервер запущен на http://localhost:${PORT}`);
  console.log(`📸 Поддержка фото: включена`);
  console.log(`🔥 Реакции: без ограничений`);
});