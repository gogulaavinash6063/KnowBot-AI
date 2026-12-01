import { Routes, Route, Navigate } from 'react-router-dom'
import { useApp } from './context/AppContext'
import Layout from './components/Layout'
import Login from './pages/Login'
import Signup from './pages/Signup'
import Dashboard from './pages/Dashboard'
import KnowledgeBases from './pages/KnowledgeBases'
import AddWebsite from './pages/AddWebsite'
import UploadDocuments from './pages/UploadDocuments'
import Chat from './pages/Chat'
import ChatHistory from './pages/ChatHistory'
import Settings from './pages/Settings'

function Protected({ children }) {
  const { user, booting } = useApp()
  if (booting) return <div className="flex h-screen items-center justify-center text-stone-500">Loading…</div>
  return user ? children : <Navigate to="/login" replace />
}

export default function App() {
  return (
    <Routes>
      <Route path="/login" element={<Login />} />
      <Route path="/signup" element={<Signup />} />
      <Route element={<Protected><Layout /></Protected>}>
        <Route path="/" element={<Dashboard />} />
        <Route path="/knowledge-bases" element={<KnowledgeBases />} />
        <Route path="/add-website" element={<AddWebsite />} />
        <Route path="/upload" element={<UploadDocuments />} />
        <Route path="/chat" element={<Chat />} />
        <Route path="/history" element={<ChatHistory />} />
        <Route path="/settings" element={<Settings />} />
      </Route>
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  )
}
