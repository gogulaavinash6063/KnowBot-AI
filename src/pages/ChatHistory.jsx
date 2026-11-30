import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Search, Trash2, History, MessageSquare } from 'lucide-react'
import { useApp } from '../context/AppContext'
import { PageHeader, EmptyState, Modal, formatDate } from '../components/ui'

export default function ChatHistory() {
  const { convs, setConvs, kbs } = useApp()
  const [q, setQ] = useState('')
  const [del, setDel] = useState(null)
  const navigate = useNavigate()
  const kbName = (id) => kbs.find((k) => k.id === id)?.name ?? 'Deleted knowledge base'
  const list = convs.filter((c) => (c.title + kbName(c.kbId)).toLowerCase().includes(q.toLowerCase()))

  return (
    <>
      <PageHeader title="Chat history" subtitle="Reopen earlier conversations or remove the ones you no longer need." />
      <div className="relative mb-5 max-w-sm">
        <Search className="absolute left-3 top-2.5 h-4 w-4 text-stone-400" />
        <input className="input pl-9" placeholder="Search conversations" value={q} onChange={(e) => setQ(e.target.value)} />
      </div>
      <div className="card overflow-hidden">
        {list.length === 0 ? <EmptyState icon={History} title={q ? 'No matching conversations' : 'No conversations yet'} text={q ? 'Try a different search term.' : 'Start a chat and it will be saved here.'}
          action={!q && <button className="btn-primary" onClick={() => navigate('/chat')}><MessageSquare className="h-4 w-4" />Start a chat</button>} /> : (
          <ul className="divide-y divide-stone-100 dark:divide-stone-800">
            {list.map((c) => (
              <li key={c.id} className="flex items-center gap-3 px-5 py-3.5 hover:bg-stone-50 dark:hover:bg-stone-800/50">
                <button className="min-w-0 flex-1 text-left" onClick={() => navigate(`/chat?c=${c.id}`)}>
                  <p className="truncate font-medium">{c.title}</p>
                  <p className="truncate text-xs text-stone-500">{kbName(c.kbId)} · {c.messages.length} messages · Updated {formatDate(c.updated)}</p>
                </button>
                <button className="icon-btn hover:text-red-600" aria-label="Delete conversation" onClick={() => setDel(c)}><Trash2 className="h-4 w-4" /></button>
              </li>
            ))}
          </ul>
        )}
      </div>
      <Modal open={!!del} onClose={() => setDel(null)} title="Delete conversation?"
        footer={<><button className="btn-ghost" onClick={() => setDel(null)}>Cancel</button><button className="btn-danger" onClick={() => { setConvs(convs.filter((c) => c.id !== del.id)); setDel(null) }}>Delete</button></>}>
        <p className="text-sm text-stone-600 dark:text-stone-300">“{del?.title}” will be permanently removed.</p>
      </Modal>
    </>
  )
}
