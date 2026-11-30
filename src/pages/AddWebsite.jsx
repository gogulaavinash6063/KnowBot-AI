import { useState } from 'react'
import { Globe, RefreshCw, Trash2, Plus } from 'lucide-react'
import { Link } from 'react-router-dom'
import { useApp } from '../context/AppContext'
import { PageHeader, Field, StatusBadge, ProgressBar, EmptyState, formatDate } from '../components/ui'

export default function AddWebsite() {
  const { kbs, sources, addSource, deleteSource, reindex } = useApp()
  const [f, setF] = useState({ url: '', name: '', kbId: '' })
  const [err, setErr] = useState({})
  const sites = sources.filter((s) => s.type === 'website')

  const submit = (e) => {
    e.preventDefault()
    const er = {}
    try { const u = new URL(f.url); if (!/^https?:$/.test(u.protocol)) throw 0 } catch { er.url = 'Enter a full URL starting with http:// or https://' }
    if (!f.name.trim()) er.name = 'Enter a name for this website.'
    if (!f.kbId) er.kbId = 'Choose a knowledge base.'
    setErr(er)
    if (Object.keys(er).length) return
    addSource({ type: 'website', url: f.url, name: f.name, kbId: Number(f.kbId) })
    setF({ url: '', name: '', kbId: f.kbId })
  }

  return (
    <>
      <PageHeader title="Add website" subtitle="Enter a documentation, API or public website URL. KnowBot will read the pages and index them." />
      <form onSubmit={submit} className="card mb-6 grid gap-4 p-5 md:grid-cols-2" noValidate>
        <div className="md:col-span-2"><Field label="Website URL" error={err.url}><input className="input" placeholder="https://example.com/docs" value={f.url} onChange={(e) => setF({ ...f, url: e.target.value })} /></Field></div>
        <Field label="Website name" error={err.name}><input className="input" placeholder="Example Docs" value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} /></Field>
        <Field label="Knowledge base" error={err.kbId}>
          <select className="input" value={f.kbId} onChange={(e) => setF({ ...f, kbId: e.target.value })}>
            <option value="">Select a knowledge base</option>
            {kbs.map((k) => <option key={k.id} value={k.id}>{k.name}</option>)}
          </select>
        </Field>
        <div className="md:col-span-2"><button className="btn-primary"><Plus className="h-4 w-4" />Add website</button></div>
      </form>

      <section className="card">
        <h2 className="border-b border-stone-200 px-5 py-3 font-medium dark:border-stone-800">Indexed websites</h2>
        {sites.length === 0 ? <EmptyState icon={Globe} title="No websites added" text="Add a URL above and its indexing progress will appear here." /> : (
          <ul className="divide-y divide-stone-100 dark:divide-stone-800">
            {sites.map((s) => (
              <li key={s.id} className="flex flex-wrap items-center gap-4 px-5 py-4">
                <div className="min-w-0 flex-1 basis-60">
                  <p className="truncate font-medium">{s.name}</p>
                  <p className="truncate text-xs text-stone-500">{s.url}</p>
                  <p className="mt-0.5 text-xs text-stone-500">{kbs.find((k) => k.id === s.kbId)?.name ?? 'Unassigned'} · {formatDate(s.date)}</p>
                </div>
                <div className="w-40">
                  <div className="mb-1.5 flex items-center justify-between"><StatusBadge status={s.status} />{s.status === 'indexing' && <span className="text-xs text-stone-500">{s.progress}%</span>}</div>
                  {s.status === 'indexing' && <ProgressBar value={s.progress} />}
                </div>
                <div className="flex">
                  <button className="icon-btn" aria-label="Re-index" onClick={() => reindex(s.id)} disabled={s.status === 'indexing'}><RefreshCw className="h-4 w-4" /></button>
                  <button className="icon-btn hover:text-red-600" aria-label="Delete" onClick={() => deleteSource(s.id)}><Trash2 className="h-4 w-4" /></button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>
      {kbs.length === 0 && <p className="mt-4 text-sm text-stone-500">You need a knowledge base first. <Link className="text-teal-700 underline" to="/knowledge-bases">Create one</Link>.</p>}
    </>
  )
}
