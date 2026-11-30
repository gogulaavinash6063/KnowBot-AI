import { useState } from 'react'
import { Sun, Moon, Monitor, Check, Eye, EyeOff } from 'lucide-react'
import { useApp } from '../context/AppContext'
import { PageHeader, Field } from '../components/ui'
import { initials } from '../components/Layout'

export default function Settings() {
  const { user, setUser, theme, setTheme } = useApp()
  const [p, setP] = useState({ firstName: user.firstName, lastName: user.lastName, email: user.email })
  const [saved, setSaved] = useState(false)
  const [show, setShow] = useState(false)
  const set = (k) => (e) => { setP({ ...p, [k]: e.target.value }); setSaved(false) }
  const save = (e) => { e.preventDefault(); setUser(p); localStorage.setItem('knowbot_user', JSON.stringify(p)); setSaved(true) }
  const themes = [['light', 'Light', Sun], ['dark', 'Dark', Moon], ['system', 'System', Monitor]]
  const choose = (t) => setTheme(t === 'system' ? (matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light') : t)

  return (
    <>
      <PageHeader title="Settings" subtitle="Manage your profile, appearance and API configuration." />
      <div className="max-w-2xl space-y-6">
        <form onSubmit={save} className="card space-y-4 p-5">
          <div className="flex items-center gap-4">
            <span className="flex h-14 w-14 items-center justify-center rounded-full bg-teal-700 text-lg font-semibold text-white">{initials(p)}</span>
            <div><h2 className="font-medium">Profile</h2><p className="text-sm text-stone-500">Your name and email appear across the workspace.</p></div>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="First name"><input className="input" value={p.firstName} onChange={set('firstName')} /></Field>
            <Field label="Last name"><input className="input" value={p.lastName} onChange={set('lastName')} /></Field>
          </div>
          <Field label="Email"><input className="input" type="email" value={p.email} onChange={set('email')} /></Field>
          <div className="flex items-center gap-3"><button className="btn-primary">Save changes</button>{saved && <span className="flex items-center gap-1 text-sm text-emerald-600"><Check className="h-4 w-4" />Saved</span>}</div>
        </form>

        <section className="card p-5">
          <h2 className="font-medium">Account information</h2>
          <dl className="mt-3 grid grid-cols-2 gap-y-2 text-sm">
            <dt className="text-stone-500">Plan</dt><dd>Free</dd>
            <dt className="text-stone-500">Member since</dt><dd>November 2026</dd>
            <dt className="text-stone-500">Account email</dt><dd className="truncate">{user.email}</dd>
          </dl>
        </section>

        <section className="card p-5">
          <h2 className="font-medium">Theme</h2>
          <div className="mt-3 grid grid-cols-3 gap-3">
            {themes.map(([k, label, Icon]) => (
              <button key={k} onClick={() => choose(k)} className={`flex flex-col items-center gap-1.5 rounded-lg border p-3 text-sm ${(k === theme) ? 'border-teal-600 bg-teal-50 text-teal-800 dark:bg-teal-500/10 dark:text-teal-300' : 'border-stone-200 hover:bg-stone-50 dark:border-stone-700 dark:hover:bg-stone-800'}`}>
                <Icon className="h-5 w-5" />{label}
              </button>
            ))}
          </div>
        </section>

        <section className="card p-5">
          <h2 className="font-medium">API configuration</h2>
          <p className="mb-3 mt-1 text-sm text-stone-500">Placeholder only. API keys are stored on the backend and never in the browser; this section is wired up in a later milestone.</p>
          <Field label="OpenAI API key">
            <div className="flex gap-2">
              <input className="input" type={show ? 'text' : 'password'} disabled value="sk-••••••••••••••••" readOnly />
              <button type="button" className="btn-ghost" onClick={() => setShow(!show)} aria-label="Toggle visibility">{show ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}</button>
            </div>
          </Field>
          <div className="mt-4 grid gap-4 sm:grid-cols-3">
            <Field label="Chunk size"><input className="input" disabled defaultValue={1000} /></Field>
            <Field label="Chunk overlap"><input className="input" disabled defaultValue={200} /></Field>
            <Field label="Relevance threshold"><input className="input" disabled defaultValue={0.75} /></Field>
          </div>
        </section>
      </div>
    </>
  )
}
