const express = require('express');
const cors = require('cors');
const db = require('./database');

const app = express();
const PORT = 3000;

app.use(cors());
app.use(express.json());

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
    res.status(500).json({ error: error.message });
  }
});

app.post('/api/posts', (req, res) => {
  const { text, userId = 1 } = req.body;
  
  if (!text) {
    return res.status(400).json({ error: 'Текст поста обязателен' });
  }

  try {
    const result = db.prepare(
      'INSERT INTO posts (user_id, text) VALUES (?, ?)'
    ).run(userId, text);
    
    const newPost = db.prepare(`
      SELECT p.*, u.username 
      FROM posts p
      JOIN users u ON p.user_id = u.id
      WHERE p.id = ?
    `).get(result.lastInsertRowid);
    
    newPost.reactions = [];
    res.status(201).json(newPost);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

app.post('/api/posts/:postId/reactions', (req, res) => {
  const { postId } = req.params;
  const { emoji, userId = 1 } = req.body;

  try {
    db.prepare(
      'INSERT INTO reactions (post_id, user_id, emoji) VALUES (?, ?, ?)'
    ).run(postId, userId, emoji);
    
    res.json({ success: true });
  } catch (error) {
    if (error.code === 'SQLITE_CONSTRAINT_UNIQUE') {
      res.status(400).json({ error: 'Такая реакция уже есть' });
    } else {
      res.status(500).json({ error: error.message });
    }
  }
});

app.listen(PORT, () => {
  console.log(`🚀 Сервер запущен на http://localhost:${PORT}`);
});
