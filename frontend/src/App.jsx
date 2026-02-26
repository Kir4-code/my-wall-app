import React, { useState, useEffect } from 'react'
import axios from 'axios'
import './App.css'

// Настройка подключения к бэкенду
const api = axios.create({
  baseURL: 'http://localhost:3000/api'
})

function App() {
  const [posts, setPosts] = useState([])
  const [newPostText, setNewPostText] = useState('')
  const [loading, setLoading] = useState(false)

  // Загружаем посты при запуске
  useEffect(() => {
    loadPosts()
  }, [])

  // Загрузка постов с сервера
  const loadPosts = async () => {
    try {
      const response = await api.get('/posts')
      setPosts(response.data)
    } catch (error) {
      console.error('Ошибка загрузки:', error)
    }
  }

  // Добавление нового поста
  const addPost = async () => {
    if (!newPostText.trim()) return
    
    setLoading(true)
    try {
      await api.post('/posts', { 
        text: newPostText,
        userId: 1 // пока всегда первый пользователь
      })
      setNewPostText('')
      loadPosts() // перезагружаем список
    } catch (error) {
      console.error('Ошибка добавления:', error)
    } finally {
      setLoading(false)
    }
  }

  // Добавление реакции
  const addReaction = async (postId, emoji) => {
    try {
      await api.post(`/posts/${postId}/reactions`, { 
        emoji,
        userId: 1
      })
      loadPosts() // перезагружаем чтобы показать новую реакцию
    } catch (error) {
      if (error.response?.status === 400) {
        alert('Ты уже поставил такую реакцию')
      } else {
        console.error('Ошибка реакции:', error)
      }
    }
  }

  return (
    <div className="App">
      <header className="App-header">
        <h1>Живая Стена</h1>
        
        {/* Форма нового поста */}
        <div className="new-post">
          <textarea
            value={newPostText}
            onChange={(e) => setNewPostText(e.target.value)}
            placeholder="Что у тебя нового?"
            rows="3"
          />
          <button 
            onClick={addPost} 
            disabled={loading}
          >
            {loading ? 'Публикация...' : 'Опубликовать'}
          </button>
        </div>

        {/* Лента постов */}
        <div className="posts-feed">
          {posts.map(post => (
            <div key={post.id} className="post">
              <div className="post-header">
                <strong>{post.username}</strong>
                <span className="post-time">
                  {new Date(post.created_at).toLocaleString()}
                </span>
              </div>
              <p className="post-text">{post.text}</p>
              <div className="reactions">
                <button onClick={() => addReaction(post.id, '🔥')}>
                  🔥
                </button>
                <button onClick={() => addReaction(post.id, '❤️')}>
                  ❤️
                </button>
                <button onClick={() => addReaction(post.id, '😢')}>
                  😢
                </button>
                {post.reactions && post.reactions.length > 0 && (
                  <div className="reactions-list">
                    {post.reactions.map((emoji, i) => (
                      <span key={i} className="reaction">{emoji}</span>
                    ))}
                  </div>
                )}
              </div>
            </div>
          ))}
        </div>
      </header>
    </div>
  )
}

export default App
