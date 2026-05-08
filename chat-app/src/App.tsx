import { useEffect, useState } from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { useAppSelector, useAppDispatch } from './hooks/redux';
import { setCurrentUser } from './store/slices/authSlice';
import Login from './pages/LoginPage';
import Chat from './pages/ChatPage';

function ProtectedRoute({ children }: { children: React.ReactNode }) {
  const isAuthenticated = useAppSelector(s => s.auth.isAuthenticated)
  console.log('ProtectedRoute — isAuthenticated:', isAuthenticated)
  return isAuthenticated ? <>{children}</> : <Navigate to="/login" replace />
}

export default function App() {
  const dispatch = useAppDispatch()
  const [loading, setLoading] = useState(true)  // ← ajouter

  useEffect(() => {
    const token = localStorage.getItem('token')
    if (!token) { setLoading(false); return }

    fetch('http://localhost:5000/api/users/me', {
      headers: { Authorization: `Bearer ${token}` }
    })
      .then(res => res.ok ? res.json() : null)
      .then(user => { if (user) dispatch(setCurrentUser(user)) })
      .catch(() => {})
      .finally(() => setLoading(false))  // ← débloquer après
  }, [])

  if (loading) return null  // ← ne rien rendre tant que non résolu

  return (
    <BrowserRouter>
      <Routes>
        <Route path="/login" element={<Login />} />
        <Route path="/chat" element={<ProtectedRoute><Chat /></ProtectedRoute>} />
        <Route path="*" element={<Navigate to="/login" replace />} />
      </Routes>
    </BrowserRouter>
  )
}