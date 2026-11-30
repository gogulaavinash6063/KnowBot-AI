import { createContext, useContext, useEffect, useRef, useState, useCallback } from 'react'
import { mockKBs, mockSources, mockConvs, mockActivity } from '../data/mock'

const Ctx = createContext(null)
export const useApp = () => useContext(Ctx)
const today = () => new Date().toISOString().slice(0, 10)
let uid = 1000

export function AppProvider({ children }) {
  const [theme, setTheme] = useState(() => localStorage.getItem('knowbot_theme') || 'light')
  const [user, setUser] = useState(() => JSON.parse(localStorage.getItem('knowbot_user') || 'null'))
  const [kbs, setKbs] = useState(mockKBs)
  const [sources, setSources] = useState(mockSources)
  const [convs, setConvs] = useState(mockConvs)
  const [activity, setActivity] = useState(mockActivity)
  const timers = useRef({})

  useEffect(() => {
    document.documentElement.classList.toggle('dark', theme === 'dark')
    localStorage.setItem('knowbot_theme', theme)
  }, [theme])

  const login = (u) => { setUser(u); localStorage.setItem('knowbot_user', JSON.stringify(u)) }
  const logout = () => { setUser(null); localStorage.removeItem('knowbot_user') }
  const log = (text, icon) => setActivity((a) => [{ id: ++uid, text, time: 'Just now', icon }, ...a].slice(0, 8))

  const addKb = (kb) => { setKbs((l) => [{ ...kb, id: ++uid, created: today(), status: 'ready' }, ...l]); log(`Created knowledge base ${kb.name}`, 'db') }
  const updateKb = (id, patch) => setKbs((l) => l.map((k) => (k.id === id ? { ...k, ...patch } : k)))
  const deleteKb = (id) => { setKbs((l) => l.filter((k) => k.id !== id)); setSources((l) => l.filter((s) => s.kbId !== id)) }

  // Simulated indexing progress (replaced by real polling in Milestone 4)
  const simulate = useCallback((id) => {
    clearInterval(timers.current[id])
    timers.current[id] = setInterval(() => {
      setSources((l) => l.map((s) => {
        if (s.id !== id) return s
        const p = Math.min(100, s.progress + 8 + Math.random() * 12)
        if (p >= 100) clearInterval(timers.current[id])
        return { ...s, progress: Math.round(p), status: p >= 100 ? 'indexed' : 'indexing' }
      }))
    }, 700)
  }, [])
  useEffect(() => { mockSources.filter((s) => s.status === 'indexing').forEach((s) => simulate(s.id)); return () => Object.values(timers.current).forEach(clearInterval) }, [simulate])

  const addSource = (src) => {
    const id = ++uid
    setSources((l) => [{ ...src, id, status: 'indexing', progress: 0, date: today() }, ...l])
    log(src.type === 'website' ? `Started indexing ${src.name}` : `Uploaded ${src.name}`, src.type === 'website' ? 'globe' : 'file')
    simulate(id)
  }
  const deleteSource = (id) => { clearInterval(timers.current[id]); setSources((l) => l.filter((s) => s.id !== id)) }
  const reindex = (id) => { setSources((l) => l.map((s) => (s.id === id ? { ...s, status: 'indexing', progress: 0 } : s))); simulate(id) }

  const value = { theme, setTheme, user, setUser, login, logout, kbs, addKb, updateKb, deleteKb, sources, addSource, deleteSource, reindex, convs, setConvs, activity, log }
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>
}
