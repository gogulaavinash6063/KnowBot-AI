import { createContext, useContext, useEffect, useMemo, useRef, useState, useCallback } from 'react'
import { authApi, kbApi, sourceApi, chatApi } from '../services/api'

const Ctx = createContext(null)
export const useApp = () => useContext(Ctx)

// ---- API (snake_case) -> UI (camelCase) mappers ----
const mapUser = (u) => ({ id: u.id, firstName: u.first_name, lastName: u.last_name, email: u.email })
const mapKb = (k) => ({ id: k.id, name: k.name, description: k.description || '', created: k.created_at, status: k.status })
const mapSource = (s) => ({ id: s.id, type: s.type, name: s.name, url: s.url, kbId: s.kb_id, status: s.status, progress: s.progress, size: s.size, date: s.created_at })
const mapConv = (c) => ({ id: c.id, title: c.title, kbId: c.kb_id, updated: c.updated_at, messages: c.messages.map((m) => ({ id: m.id, role: m.role, content: m.content, status: m.status, sources: m.sources || [] })) })

export const errMsg = (e) => {
  const d = e.response?.data?.detail
  if (typeof d === 'string') return d
  if (Array.isArray(d)) return d.map((x) => x.msg).join(', ')
  return e.response ? 'Something went wrong. Please try again.' : 'Cannot reach the server. Check that the backend is running.'
}
const ago = (iso) => {
  const m = Math.round((Date.now() - new Date(iso)) / 60000)
  return m < 1 ? 'Just now' : m < 60 ? `${m} min ago` : m < 1440 ? `${Math.round(m / 60)} hours ago` : `${Math.round(m / 1440)} days ago`
}

export function AppProvider({ children }) {
  const [theme, setTheme] = useState(() => localStorage.getItem('knowbot_theme') || 'light')
  const [user, setUser] = useState(null)
  const [booting, setBooting] = useState(!!localStorage.getItem('knowbot_token'))
  const [kbs, setKbs] = useState([])
  const [sources, setSources] = useState([])
  const [convs, setConvs] = useState([])
  const [toast, setToast] = useState(null)
  const mutatedAt = useRef(0) // when sources were last changed locally

  // Call after any local change to `sources`. A list refresh that started before this
  // moment may not include the change, so its result is ignored.
  const touch = () => { mutatedAt.current = Date.now() }

  useEffect(() => {
    document.documentElement.classList.toggle('dark', theme === 'dark')
    localStorage.setItem('knowbot_theme', theme)
  }, [theme])

  const notify = useCallback((text, type = 'error') => { setToast({ text, type }); setTimeout(() => setToast(null), 4000) }, [])
  const attempt = useCallback(async (fn, fallback = null) => { try { return await fn() } catch (e) { notify(errMsg(e)); return fallback } }, [notify])

  const loadAll = useCallback(async () => {
    const [k, s, c] = await Promise.all([kbApi.list(), sourceApi.list(), chatApi.history()])
    setKbs(k.data.map(mapKb)); setSources(s.data.map(mapSource)); setConvs(c.data.map(mapConv))
  }, [])

  useEffect(() => {
    if (!localStorage.getItem('knowbot_token')) return
    authApi.me().then(async ({ data }) => { setUser(mapUser(data)); await loadAll() }).catch(() => localStorage.removeItem('knowbot_token')).finally(() => setBooting(false))
  }, [loadAll])

  // While anything is indexing, refresh the source list every 3 seconds
  useEffect(() => {
    if (!sources.some((s) => ['pending', 'indexing'].includes(s.status))) return
    const t = setInterval(async () => {
      const started = Date.now()
      try {
        const { data } = await sourceApi.list()
        if (started < mutatedAt.current) return // this reply is older than a local change, so ignore it
        setSources(data.map(mapSource))
      } catch {}
    }, 3000)
    return () => clearInterval(t)
  }, [sources])

  // ---- auth ----
  const authenticate = async (mode, body) => {
    try {
      const { data } = await (mode === 'login' ? authApi.login(body) : authApi.register(body))
      localStorage.setItem('knowbot_token', data.access_token)
      setUser(mapUser(data.user)); await loadAll()
      return null
    } catch (e) { return errMsg(e) }
  }
  const logout = async () => {
    await authApi.logout().catch(() => {})
    localStorage.removeItem('knowbot_token')
    setUser(null); setKbs([]); setSources([]); setConvs([])
  }
  const updateProfile = (p) => attempt(async () => {
    const { data } = await authApi.updateMe({ first_name: p.firstName, last_name: p.lastName, email: p.email })
    setUser(mapUser(data)); return true
  }, false)

  // ---- knowledge bases ----
  const addKb = (kb) => attempt(async () => { const { data } = await kbApi.create(kb); const k = mapKb(data); setKbs((l) => [k, ...l]); return k })
  const updateKb = (id, patch) => attempt(async () => { const { data } = await kbApi.update(id, patch); setKbs((l) => l.map((k) => (k.id === id ? mapKb(data) : k))) })
  const deleteKb = (id) => attempt(async () => {
    await kbApi.remove(id)
    setKbs((l) => l.filter((k) => k.id !== id)); setSources((l) => l.filter((s) => s.kbId !== id)); touch()
  })

  // ---- sources (addSource and uploadDocument return the created source, or null on failure) ----
  const addSource = ({ name, url, kbId }) => attempt(async () => {
    const { data } = await sourceApi.addWebsite({ name, url, kb_id: kbId })
    const s = mapSource(data)
    setSources((l) => [s, ...l]); touch()
    return s
  }, null)
  const uploadDocument = (file, kbId, onProgress) => attempt(async () => {
    const form = new FormData(); form.append('file', file); form.append('kb_id', kbId)
    const { data } = await sourceApi.upload(form, (e) => onProgress?.(Math.round((e.loaded * 100) / (e.total || file.size))))
    const s = mapSource(data)
    setSources((l) => [s, ...l]); touch()
    return s
  }, null)
  const deleteSource = (id) => attempt(async () => {
    await sourceApi.remove(id)
    setSources((l) => l.filter((s) => s.id !== id)); touch()
  })
  const reindex = (id) => attempt(async () => {
    const { data } = await sourceApi.reindex(id)
    setSources((l) => l.map((s) => (s.id === id ? mapSource(data) : s))); touch()
  })

  // ---- chat ----
  const ask = ({ kbId, conversationId, question }) => attempt(async () => {
    const { data } = await chatApi.ask({ kb_id: kbId, conversation_id: conversationId, question })
    const conv = mapConv(data)
    setConvs((l) => [conv, ...l.filter((c) => c.id !== conv.id)]); return conv
  })
  const deleteConv = (id) => attempt(async () => { await chatApi.remove(id); setConvs((l) => l.filter((c) => c.id !== id)); return true }, false)
  const sendFeedback = (messageId, helpful) => attempt(() => chatApi.feedback({ message_id: messageId, helpful }))

  const requestContact = (d) => attempt(async () => {
    await chatApi.contactRequest(d)
    notify('Thanks! Our team will reach out to you.', 'success')
    return true
  }, false)

  const activity = useMemo(() => [
    ...kbs.map((k) => ({ id: `k${k.id}`, ts: k.created, text: `Created knowledge base ${k.name}`, icon: 'db' })),
    ...sources.map((s) => ({ id: `s${s.id}`, ts: s.date, text: s.type === 'website' ? `Added website ${s.name}` : `Uploaded ${s.name}`, icon: s.type === 'website' ? 'globe' : 'file' })),
    ...convs.map((c) => ({ id: `c${c.id}`, ts: c.updated, text: `Asked "${c.title}"`, icon: 'chat' })),
  ].sort((a, b) => new Date(b.ts) - new Date(a.ts)).slice(0, 8).map((a) => ({ ...a, time: ago(a.ts) })), [kbs, sources, convs])

  const value = { theme, setTheme, user, booting, authenticate, logout, updateProfile, kbs, addKb, updateKb, deleteKb, sources, addSource, uploadDocument, deleteSource, reindex, convs, ask, deleteConv, sendFeedback, requestContact, activity, notify }
  return (
    <Ctx.Provider value={value}>
      {children}
      {toast && <div role="alert" className={`fixed bottom-4 right-4 z-[60] max-w-sm rounded-lg px-4 py-3 text-sm text-white shadow-lg ${toast.type === 'error' ? 'bg-red-600' : 'bg-emerald-600'}`}>{toast.text}</div>}
    </Ctx.Provider>
  )
}