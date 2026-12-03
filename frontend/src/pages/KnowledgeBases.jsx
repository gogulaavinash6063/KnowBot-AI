import { useState } from 'react'
import { Link } from 'react-router-dom'
import { Plus, Pencil, Trash2, Eye, Globe, FileText, Database, Search } from 'lucide-react'
import { useApp } from '../context/AppContext'
import { PageHeader, Modal, Field, StatusBadge, EmptyState, formatDate } from '../components/ui'

export default function KnowledgeBases() {
  const { kbs, sources, addKb, updateKb, deleteKb } = useApp()
  const [q, setQ] = useState('')
  const [form, setForm] = useState(null) // {id?, name, description}
  const [error, setError] = useState('')
  const [view, setView] = useState(null)
  const [del, setDel] = useState(null)

  const count = (id, type) => sources.filter((s) => s.kbId === id && s.type === type).length
  const list = kbs.filter((k) => (k.name + k.description).toLowerCase().includes(q.toLowerCase()))

  const save = () => {
    if (!form.name.trim()) return setError('Give your knowledge base a name.')
    form.id ? updateKb(form.id, { name: form.name, description: form.description }) : addKb({ name: form.name, description: form.description })
    setForm(null); setError('')
  }

  return (
    <>
      <PageHeader title="Knowledge bases" subtitle="Group websites and documents so the AI answers from the right material."
        action={<button className="btn-primary" onClick={() => setForm({ name: '', description: '' })}><Plus className="h-4 w-4" />Create knowledge base</button>} />
      <div className="relative mb-5 max-w-sm">
        <Search className="absolute left-3 top-2.5 h-4 w-4 text-stone-400" />
        <input className="input pl-9" placeholder="Search knowledge bases" value={q} onChange={(e) => setQ(e.target.value)} />
      </div>

      {list.length === 0 ? (
        <div className="card"><EmptyState icon={Database} title={q ? 'No matches' : 'No knowledge bases yet'} text={q ? 'Try a different search term.' : 'Create a knowledge base, then add websites or documents to it.'} /></div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {list.map((k) => (
            <div key={k.id} className="card flex flex-col p-5">
              <div className="flex items-start justify-between gap-2">
                <h3 className="font-medium">{k.name}</h3><StatusBadge status={k.status} />
              </div>
              <p className="mt-1 flex-1 text-sm text-stone-500 dark:text-stone-400">{k.description || 'No description.'}</p>
              <div className="mt-4 flex gap-4 text-sm text-stone-600 dark:text-stone-300">
                <span className="flex items-center gap-1.5"><Globe className="h-4 w-4" />{count(k.id, 'website')} websites</span>
                <span className="flex items-center gap-1.5"><FileText className="h-4 w-4" />{count(k.id, 'document')} documents</span>
              </div>
              <div className="mt-4 flex items-center justify-between border-t border-stone-100 pt-3 dark:border-stone-800">
                <span className="text-xs text-stone-500">Created {formatDate(k.created)}</span>
                <div className="flex">
                  <button className="icon-btn" aria-label="View" onClick={() => setView(k)}><Eye className="h-4 w-4" /></button>
                  <button className="icon-btn" aria-label="Edit" onClick={() => setForm({ ...k })}><Pencil className="h-4 w-4" /></button>
                  <button className="icon-btn hover:text-red-600" aria-label="Delete" onClick={() => setDel(k)}><Trash2 className="h-4 w-4" /></button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      <Modal open={!!form} onClose={() => { setForm(null); setError('') }} title={form?.id ? 'Edit knowledge base' : 'Create knowledge base'}
        footer={<><button className="btn-ghost" onClick={() => { setForm(null); setError('') }}>Cancel</button><button className="btn-primary" onClick={save}>{form?.id ? 'Save changes' : 'Create knowledge base'}</button></>}>
        {form && <div className="space-y-4">
          <Field label="Name" error={error}><input className="input" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="e.g. Product documentation" /></Field>
          <Field label="Description"><textarea className="input min-h-[80px]" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} placeholder="What does this knowledge base cover?" /></Field>
        </div>}
      </Modal>

      <Modal open={!!view} onClose={() => setView(null)} title={view?.name} footer={<><button className="btn-ghost" onClick={() => setView(null)}>Close</button><Link to={`/chat?kb=${view?.id}`} className="btn-primary">Chat with this base</Link></>}>
        {view && <>
          <p className="mb-3 text-sm text-stone-500">{view.description}</p>
          <ul className="max-h-60 space-y-2 overflow-y-auto">
            {sources.filter((s) => s.kbId === view.id).map((s) => (
              <li key={s.id} className="flex items-center justify-between gap-2 rounded-lg border border-stone-200 px-3 py-2 text-sm dark:border-stone-800">
                <span className="truncate">{s.name}</span><StatusBadge status={s.status} />
              </li>
            ))}
            {sources.every((s) => s.kbId !== view.id) && <li className="text-sm text-stone-500">No sources yet. Add a website or upload a document.</li>}
          </ul>
        </>}
      </Modal>

      <Modal open={!!del} onClose={() => setDel(null)} title="Delete knowledge base?"
        footer={<><button className="btn-ghost" onClick={() => setDel(null)}>Cancel</button><button className="btn-danger" onClick={() => { deleteKb(del.id); setDel(null) }}>Delete</button></>}>
        <p className="text-sm text-stone-600 dark:text-stone-300">“{del?.name}” and all of its sources will be removed. This cannot be undone.</p>
      </Modal>
    </>
  )
}
