import React, { useState, useEffect } from 'react'
import axios from 'axios'
import './App.css'

const api = axios.create({
  baseURL: 'http://localhost:3000/api'
})

function App() {
  const [posts, setPosts] = useState([])
  const [newPostText, setNewPostText] = useState('')
  const [loading, setLoading] = useState(false)
  const [currentUser, setCurrentUser] = useState(null)
  const [users, setUsers] = useState([])
  const [showLogin, setShowLogin] = useState(false)
  const [newUsername, setNewUsername] = useState('')

  useEffect(() => {
    loadPosts()
    loadUsers()
    // Проверяем, есть ли сохранённый пользователь
    const savedUser = localStorage.getItem('currentUser')
    if (savedUser) {
      setCurrentUser(JSON.parse(savedUser))
    }
  }, [])

  const loadPosts = async () => {
    try {
      const response = await api.get('/posts')
      setPosts(response.data)
    } catch (error) {
      console.error('Ошибка загрузки:', error)
    }
  }

  const loadUsers = async () => {
    try {
      const response = await api.get('/users')
      setUsers(response.data)
    } catch (error) {
      console.error('Ошибка загрузки пользователей:', error)
    }
  }

  const login = async () => {
    if (!newUsername.trim()) return
    
    try {
      // Ищем пользователя
      let user = users.find(u => u.username === newUsername)
      
      // Если нет - создаём
      if (!user) {
        const response = await api.post('/users', { username: newUsername })
        user = response.data
        setUsers([...users, user])
      }
      
      setCurrentUser(user)
      localStorage.setItem('currentUser', JSON.stringify(user))
      setShowLogin(false)
      setNewUsername('')
    } catch (error) {
      console.error('Ошибка входа:', error)
    }
  }

  const logout = () => {
    setCurrentUser(null)
    localStorage.removeItem('currentUser')
  }

  const addPost = async () => {
    if (!newPostText.trim() || !currentUser) return
    
    setLoading(true)
    try {
      await api.post('/posts', { 
        text: newPostText,
        userId: currentUser.id
      })
      setNewPostText('')
      loadPosts()
    } catch (error) {
      console.error('Ошибка:', error)
    } finally {
      setLoading(false)
    }
  }

  const addReaction = async (postId, emoji) => {
    if (!currentUser) {
      alert('Сначала войди')
      return
    }
    
    try {
      await api.post(`/posts/${postId}/reactions`, { 
        emoji,
        userId: currentUser.id
      })
      loadPosts()
    } catch (error) {
      console.error('Ошибка реакции:', error)
    }
  }

  if (showLogin) {
    return (
      <div className="App">
        <div className="login-container">
          <h1>живая стена</h1>
          <div className="login-box">
            <input
              type="text"
              value={newUsername}
              onChange={(e) => setNewUsername(e.target.value)}
              placeholder="твоё имя"
              className="login-input"
              onKeyPress={(e) => e.key === 'Enter' && login()}
            />
            <button onClick={login} className="login-btn">войти</button>
            <button onClick={() => setShowLogin(false)} className="cancel-btn">отмена</button>
          </div>
          <div className="users-list">
            {users.map(user => (
              <div 
                key={user.id} 
                className="user-chip"
                onClick={() => {
                  setCurrentUser(user)
                  localStorage.setItem('currentUser', JSON.stringify(user))
                  setShowLogin(false)
                }}
              >
                {user.username}
              </div>
            ))}
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="App">
      <div className="wall-container">
        <div className="wall-header">
          <h1 className="wall-title">моя стена</h1>
          {currentUser ? (
            <div className="user-info">
              <span className="current-user">{currentUser.username}</span>
              <button onClick={logout} className="logout-btn">выйти</button>
            </div>
          ) : (
            <button onClick={() => setShowLogin(true)} className="login-btn-small">
              войти
            </button>
          )}
        </div>
        
        {/* Форма нового поста */}
        {currentUser && (
          <div className="post-form">
            <textarea
              value={newPostText}
              onChange={(e) => setNewPostText(e.target.value)}
              placeholder={`что нового, ${currentUser.username}?`}
              rows="1"
              className="post-input"
            />
            <button 
              onClick={addPost} 
              disabled={loading}
              className="publish-btn"
            >
              {loading ? '...' : 'опубликовать'}
            </button>
          </div>
        )}

        {/* Лента постов */}
        <div className="posts-feed">
          {posts.map(post => (
            <div key={post.id} className="post-card">
              <div className="post-header">
                <span className="post-author">{post.username}</span>
                <span className="post-time">
                  {new Date(post.created_at).toLocaleString()}
                </span>
              </div>
              <p className="post-text">{post.text}</p>
              <div className="reactions-section">
                <div className="reaction-buttons">
                  <button onClick={() => addReaction(post.id, '🔥')} className="reaction-btn">🔥</button>
                  <button onClick={() => addReaction(post.id, '❤️')} className="reaction-btn">❤️</button>
                  <button onClick={() => addReaction(post.id, '😢')} className="reaction-btn">😢</button>
                  <button onClick={() => addReaction(post.id, '✨')} className="reaction-btn">✨</button>
                </div>
                {post.reactions && post.reactions.length > 0 && (
                  <div className="reactions-cloud">
                    {post.reactions.map((emoji, i) => (
                      <span key={i} className="reaction-emoji">{emoji}</span>
                    ))}
                  </div>
                )}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}

export default App