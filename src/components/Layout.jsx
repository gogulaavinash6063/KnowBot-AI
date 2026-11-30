import { useState } from 'react'
import { NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom'
import { LayoutDashboard, Database, Globe, UploadCloud, MessageSquare, History, Settings, Menu, Sun, Moon, LogOut, Bot } from 'lucide-react'
import { useApp } from '../context/AppContext'

const nav = [
  { to: '/', label: 'Dashboard', icon: LayoutDashboard },
  { to: '/knowledge-bases', label: 'Knowledge Bases', icon: Database },
  { to: '/add-website', label: 'Add Website', icon: Globe },
  { to: '/upload', label: 'Upload Documents', icon: UploadCloud },
  { to: '/chat', label: 'AI Chat', icon: MessageSquare },
  { to: '/history', label: 'Chat History', icon: History },
  { to: '/settings', label: 'Settings', icon: Settings },
]

export const initials = (u) => `${u?.firstName?.[0] || 'U'}${u?.lastName?.[0] || ''}`.toUpperCase()

export default function Layout() {
  const [open, setOpen] = useState(false)
  const { theme, setTheme, user, logout } = useApp()
  const { pathname } = useLocation()
  const navigate = useNavigate()
  const fullBleed = pathname === '/chat'

  return (
    <div className="flex h-screen overflow-hidden">
      {open && <div className="fixed inset-0 z-30 bg-black/40 lg:hidden" onClick={() => setOpen(false)} />}
      <aside className={`fixed inset-y-0 left-0 z-40 flex w-64 flex-col border-r border-stone-200 bg-white transition-transform dark:border-stone-800 dark:bg-stone-900 lg:static lg:translate-x-0 ${open ? 'translate-x-0' : '-translate-x-full'}`}>
        <div className="flex h-14 items-center gap-2 px-5 font-semibold">
          <span className="rounded-lg bg-teal-700 p-1.5 text-white"><Bot className="h-4 w-4" /></span> KnowBot AI
        </div>
        <nav className="flex-1 space-y-0.5 px-3 py-2">
          {nav.map(({ to, label, icon: Icon }) => (
            <NavLink key={to} to={to} end={to === '/'} onClick={() => setOpen(false)}
              className={({ isActive }) => `flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition ${isActive ? 'bg-teal-50 text-teal-800 dark:bg-teal-500/10 dark:text-teal-300' : 'text-stone-600 hover:bg-stone-100 dark:text-stone-400 dark:hover:bg-stone-800'}`}>
              <Icon className="h-4 w-4" />{label}
            </NavLink>
          ))}
        </nav>
        <button onClick={() => { navigate('/settings'); setOpen(false) }} className="m-3 flex items-center gap-3 rounded-lg p-2 text-left hover:bg-stone-100 dark:hover:bg-stone-800">
          <span className="flex h-9 w-9 items-center justify-center rounded-full bg-teal-700 text-sm font-semibold text-white">{initials(user)}</span>
          <span className="min-w-0">
            <span className="block truncate text-sm font-medium">{user.firstName} {user.lastName}</span>
            <span className="block truncate text-xs text-stone-500">{user.email}</span>
          </span>
        </button>
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="flex h-14 items-center justify-between border-b border-stone-200 bg-white px-4 dark:border-stone-800 dark:bg-stone-900">
          <button className="icon-btn lg:hidden" onClick={() => setOpen(true)} aria-label="Open menu"><Menu className="h-5 w-5" /></button>
          <div className="hidden lg:block" />
          <div className="flex items-center gap-1">
            <button className="icon-btn" onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')} aria-label="Toggle theme">
              {theme === 'dark' ? <Sun className="h-5 w-5" /> : <Moon className="h-5 w-5" />}
            </button>
            <button className="icon-btn" onClick={() => { logout(); navigate('/login') }} aria-label="Log out"><LogOut className="h-5 w-5" /></button>
          </div>
        </header>
        <main className={`min-h-0 flex-1 ${fullBleed ? '' : 'overflow-y-auto p-4 sm:p-6 lg:p-8'}`}>
          {fullBleed ? <Outlet /> : <div className="mx-auto max-w-6xl"><Outlet /></div>}
        </main>
      </div>
    </div>
  )
}
