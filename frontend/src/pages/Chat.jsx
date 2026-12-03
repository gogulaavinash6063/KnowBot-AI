import { useEffect, useRef, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import {
  Plus, ArrowUp, Copy, Check, ThumbsUp, ThumbsDown, Bot, ExternalLink, Globe,
  FileText, MessageSquare, PanelLeft, ChevronDown, X, Trash2, AlertTriangle,
  LifeBuoy, Sparkles, Layers, Upload
} from 'lucide-react'
import { useApp, errMsg } from '../context/AppContext'
import { chatApi } from '../services/api'
import { StatusBadge, EmptyState, Modal, Spinner } from '../components/ui'

const ALLOWED = ['pdf', 'docx', 'txt', 'md']
const MAX_BYTES = 20 * 1024 * 1024

/* ---------- message formatting ---------- */
function renderInline(text) {
  const parts = text.split(/(\*\*[^*]+\*\*|`[^`]+`)/g)
  return parts.map((part, i) => {
    if (part.startsWith('**') && part.endsWith('**') && part.length > 4) {
      return <strong key={i} className="font-semibold text-stone-900 dark:text-stone-100">{part.slice(2, -2)}</strong>
    }
    if (part.startsWith('`') && part.endsWith('`') && part.length > 2) {
      return <code key={i} className="rounded bg-stone-100 px-1.5 py-0.5 font-mono text-xs text-teal-800 dark:bg-stone-800 dark:text-teal-300">{part.slice(1, -1)}</code>
    }
    return part
  })
}

function FormattedText({ text }) {
  if (!text) return null
  const segments = text.split(/(```[\s\S]*?```)/g)
  return (
    <div className="space-y-2.5 text-sm leading-relaxed text-stone-700 dark:text-stone-200">
      {segments.map((seg, idx) => {
        if (seg.startsWith('```') && seg.endsWith('```')) {
          const inner = seg.slice(3, -3)
          const nl = inner.indexOf('\n')
          const lang = nl > -1 ? inner.slice(0, nl).trim() : ''
          const code = nl > -1 ? inner.slice(nl + 1) : inner
          return (
            <div key={idx} className="overflow-hidden rounded-lg border border-stone-200 bg-stone-950 text-stone-100 dark:border-stone-700">
              {lang && <div className="border-b border-stone-800 px-3 py-1 text-[11px] font-medium uppercase tracking-wide text-stone-400">{lang}</div>}
              <pre className="overflow-x-auto p-3 font-mono text-xs leading-relaxed"><code>{code}</code></pre>
            </div>
          )
        }
        const blocks = seg.trim().split(/\n{2,}/)
        return blocks.filter(Boolean).map((block, bIdx) => {
          const lines = block.split('\n').filter((l) => l.trim() !== '')
          if (lines.every((l) => /^[-*]\s+/.test(l.trim()))) {
            return <ul key={`${idx}-${bIdx}`} className="list-disc space-y-1 pl-5">{lines.map((l, li) => <li key={li}>{renderInline(l.trim().replace(/^[-*]\s+/, ''))}</li>)}</ul>
          }
          if (lines.every((l) => /^\d+\.\s+/.test(l.trim()))) {
            return <ol key={`${idx}-${bIdx}`} className="list-decimal space-y-1 pl-5">{lines.map((l, li) => <li key={li}>{renderInline(l.trim().replace(/^\d+\.\s+/, ''))}</li>)}</ol>
          }
          if (lines.length === 1 && /^#{1,3}\s+/.test(lines[0])) {
            return <h4 key={`${idx}-${bIdx}`} className="pt-1 text-sm font-semibold text-stone-900 dark:text-stone-100">{renderInline(lines[0].replace(/^#{1,3}\s+/, ''))}</h4>
          }
          return (
            <p key={`${idx}-${bIdx}`} className="whitespace-pre-wrap">
              {lines.map((l, li) => <span key={li}>{li > 0 && '\n'}{renderInline(l)}</span>)}
            </p>
          )
        })
      })}
    </div>
  )
}

function SourceRef({ s }) {
  const [open, setOpen] = useState(false)
  const Icon = s.url ? Globe : FileText
  return (
    <div className="rounded-lg border border-stone-200 bg-stone-50/60 text-sm dark:border-stone-700/80 dark:bg-stone-800/40">
      <button type="button" onClick={() => setOpen(!open)} className="flex w-full items-center gap-2 px-3 py-2 text-left transition hover:bg-stone-100/70 dark:hover:bg-stone-800">
        <Icon className="h-3.5 w-3.5 shrink-0 text-teal-700 dark:text-teal-400" />
        <span className="flex-1 truncate font-medium text-stone-700 dark:text-stone-200">{s.title}{s.page ? ` · p. ${s.page}` : ''}</span>
        <ChevronDown className={`h-4 w-4 shrink-0 text-stone-400 transition-transform ${open ? 'rotate-180' : ''}`} />
      </button>
      {open && (
        <div className="border-t border-stone-200 px-3 py-2 text-xs dark:border-stone-700">
          <p className="italic leading-relaxed text-stone-600 dark:text-stone-300">“{s.snippet}”</p>
          {s.url && (
            <a href={s.url} target="_blank" rel="noreferrer" className="mt-2 inline-flex items-center gap-1 font-medium text-teal-700 hover:underline dark:text-teal-400">
              Open original <ExternalLink className="h-3 w-3" />
            </a>
          )}
        </div>
      )}
    </div>
  )
}

/* ---------- contact request (calls the API directly and shows real errors) ---------- */
function ContactForm({ question, convId, onClose }) {
  const { user } = useApp()
  const [f, setF] = useState({ name: `${user?.firstName || ''} ${user?.lastName || ''}`.trim(), email: user?.email || '', phone: '' })
  const [state, setState] = useState('idle') // idle | sending | done
  const [err, setErr] = useState('')
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value })

  const submit = async (e) => {
    e.preventDefault()
    setErr('')
    const name = f.name.trim()
    const email = f.email.trim()
    if (!name) return setErr('Please enter your name.')
    if (!/^\S+@\S+\.\S+$/.test(email)) return setErr('Please enter a valid email address.')
    setState('sending')
    try {
      await chatApi.contactRequest({
        conversation_id: convId ?? null,
        question: question || 'General query',
        name,
        email,
        phone: f.phone.trim() || null,
      })
      setState('done')
    } catch (error) {
      setErr(`${errMsg(error)} (${error.response?.status ?? 'no response'})`)
      setState('idle')
    }
  }

  if (state === 'done') {
    return (
      <p className="mt-3 flex items-center gap-2 rounded-lg bg-emerald-50 px-3 py-2 text-xs font-medium text-emerald-700 dark:bg-emerald-500/10 dark:text-emerald-400">
        <Check className="h-4 w-4 shrink-0" />Thanks! Our team will reach out to you shortly.
      </p>
    )
  }
  return (
    <form onSubmit={submit} noValidate className="mt-3 space-y-2.5 rounded-lg border border-stone-200 bg-stone-50/70 p-3 dark:border-stone-700 dark:bg-stone-800/40">
      <div className="flex items-center justify-between gap-2">
        <p className="text-xs font-medium text-stone-600 dark:text-stone-300">Leave your contact details and our team will follow up</p>
        <button type="button" className="icon-btn" aria-label="Close callback form" onClick={onClose}><X className="h-3.5 w-3.5" /></button>
      </div>
      <div className="grid gap-2 sm:grid-cols-2">
        <input className="input" placeholder="Your name" value={f.name} onChange={set('name')} />
        <input className="input" type="email" placeholder="Email" value={f.email} onChange={set('email')} />
      </div>
      <div className="flex flex-wrap gap-2">
        <input className="input min-w-[10rem] flex-1" placeholder="Phone (optional)" value={f.phone} onChange={set('phone')} />
        <button className="btn-primary shrink-0" disabled={state === 'sending'}>{state === 'sending' ? 'Sending…' : 'Send request'}</button>
      </div>
      {err && <p role="alert" className="text-xs text-red-600">{err}</p>}
    </form>
  )
}

function AiMessage({ m, question, convId }) {
  const { sendFeedback } = useApp()
  const [copied, setCopied] = useState(false)
  const [fb, setFb] = useState(null)
  const [showContact, setShowContact] = useState(m.status === 'NOT_FOUND')
  const [showSources, setShowSources] = useState(true)
  const rate = (v) => { setFb(v); sendFeedback(m.id, v === 'up') }
  const copy = () => { navigator.clipboard?.writeText(m.content); setCopied(true); setTimeout(() => setCopied(false), 1500) }

  return (
    <div className="flex gap-3">
      <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-teal-700 text-white shadow-sm"><Bot className="h-4 w-4" /></span>
      <div className="min-w-0 max-w-2xl flex-1">
        <div className="card px-4 py-3.5">
          {m.status && <div className="mb-2.5"><StatusBadge status={m.status} /></div>}
          <FormattedText text={m.content} />
          {m.sources?.length > 0 && (
            <div className="mt-3.5 border-t border-stone-100 pt-3 dark:border-stone-800">
              <button type="button" onClick={() => setShowSources(!showSources)} className="mb-2 flex items-center gap-1.5 text-xs font-medium text-stone-500 hover:text-stone-800 dark:hover:text-stone-200">
                <span>Sources ({m.sources.length})</span>
                <ChevronDown className={`h-3.5 w-3.5 transition-transform ${showSources ? 'rotate-180' : ''}`} />
              </button>
              {showSources && <div className="space-y-1.5">{m.sources.map((s, i) => <SourceRef key={i} s={s} />)}</div>}
            </div>
          )}
          {m.status === 'NOT_FOUND' && showContact && <ContactForm question={question} convId={convId} onClose={() => setShowContact(false)} />}
        </div>
        <div className="mt-1.5 flex flex-wrap items-center gap-1">
          <button type="button" className="icon-btn" aria-label="Copy response" onClick={copy}>
            {copied ? <Check className="h-3.5 w-3.5 text-emerald-600" /> : <Copy className="h-3.5 w-3.5" />}
          </button>
          <button type="button" className={`icon-btn ${fb === 'up' ? 'text-emerald-600' : ''}`} aria-label="Helpful" onClick={() => rate('up')}><ThumbsUp className="h-3.5 w-3.5" /></button>
          <button type="button" className={`icon-btn ${fb === 'down' ? 'text-red-600' : ''}`} aria-label="Not helpful" onClick={() => rate('down')}><ThumbsDown className="h-3.5 w-3.5" /></button>
          {fb && <span className="ml-1 text-xs text-stone-500">Thanks for the feedback</span>}
          {m.status === 'NOT_FOUND' && !showContact && (
            <button type="button" onClick={() => setShowContact(true)}
              className="ml-auto inline-flex items-center gap-1.5 rounded-md px-2 py-1 text-xs font-medium text-stone-500 transition hover:bg-stone-100 hover:text-teal-700 dark:hover:bg-stone-800 dark:hover:text-teal-300">
              <LifeBuoy className="h-3.5 w-3.5" />Request callback
            </button>
          )}
        </div>
      </div>
    </div>
  )
}

/* ---------- composer pieces ---------- */
function AttachmentChip({ c, onRemove }) {
  const Icon = c.kind === 'url' ? Globe : FileText
  const tone = c.state === 'ready' ? 'text-emerald-600' : c.state === 'failed' ? 'text-red-600' : 'text-amber-600'
  return (
    <div className="flex max-w-[15rem] items-center gap-2.5 rounded-xl border border-stone-200 bg-stone-50 py-1.5 pl-1.5 pr-1 dark:border-stone-700 dark:bg-stone-800">
      <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-teal-700 text-white"><Icon className="h-4 w-4" /></span>
      <div className="min-w-0 flex-1">
        <p className="truncate text-xs font-medium text-stone-800 dark:text-stone-100">{c.name}</p>
        <p className={`flex items-center gap-1 text-[11px] ${tone}`}>
          {c.state === 'ready' ? <Check className="h-3 w-3" /> : c.state === 'failed' ? <AlertTriangle className="h-3 w-3" /> : <Spinner className="h-3 w-3" />}
          {c.label}
        </p>
      </div>
      <button type="button" className="icon-btn" aria-label={`Remove ${c.name}`} onClick={onRemove}><X className="h-3.5 w-3.5" /></button>
    </div>
  )
}

function UrlModal({ open, onClose, onAdd }) {
  const [url, setUrl] = useState('')
  const [err, setErr] = useState('')
  const [busy, setBusy] = useState(false)
  const close = () => { setUrl(''); setErr(''); setBusy(false); onClose() }

  const submit = async (e) => {
    e.preventDefault()
    setErr('')
    const clean = url.trim()
    let u
    try { u = new URL(clean); if (!/^https?:$/.test(u.protocol)) throw 0 } catch { return setErr('Enter a full URL starting with http:// or https://') }
    setBusy(true)
    const ok = await onAdd(clean, u.hostname)
    setBusy(false)
    if (ok) close()
  }

  return (
    <Modal open={open} onClose={close} title="Add website URL"
      footer={<><button type="button" className="btn-ghost" onClick={close}>Cancel</button><button type="submit" form="url-form" className="btn-primary" disabled={busy}>{busy && <Spinner />}Add website</button></>}>
      <form id="url-form" onSubmit={submit} noValidate>
        <input className="input" placeholder="https://example.com/docs/" value={url} onChange={(e) => setUrl(e.target.value)} autoFocus />
        {err && <p className="mt-2 text-sm text-red-600">{err}</p>}
        <p className="mt-3 text-xs text-stone-500">The site is read and indexed in the background. End the URL with a slash to stay inside one section.</p>
      </form>
    </Modal>
  )
}

function SourcesModal({ open, onClose, items, onAdd }) {
  return (
    <Modal open={open} onClose={onClose} title="Your sources"
      footer={<><button className="btn-ghost" onClick={onClose}>Close</button><button className="btn-primary" onClick={() => { onClose(); onAdd() }}><Plus className="h-4 w-4" />Add website</button></>}>
      {items.length === 0 ? (
        <p className="text-sm text-stone-500">Nothing added yet.</p>
      ) : (
        <ul className="max-h-72 space-y-2 overflow-y-auto">
          {items.map((s) => (
            <li key={s.id} className="flex items-center justify-between gap-3 rounded-lg border border-stone-200 px-3 py-2 text-sm dark:border-stone-800">
              <div className="flex min-w-0 items-center gap-2.5">
                {s.type === 'website' ? <Globe className="h-4 w-4 shrink-0 text-stone-400" /> : <FileText className="h-4 w-4 shrink-0 text-stone-400" />}
                <div className="min-w-0">
                  <p className="truncate font-medium">{s.name}</p>
                  {s.url && <p className="truncate text-xs text-stone-500">{s.url}</p>}
                </div>
              </div>
              <StatusBadge status={s.status} />
            </li>
          ))}
        </ul>
      )}
    </Modal>
  )
}

const STARTERS = [
  'What topics are covered in my sources?',
  'Summarize the key points from my sources.',
  'What websites or documents have I added?',
]

/* ---------- page ---------- */
export default function Chat() {
  const { kbs, addKb, convs, ask, deleteConv, sources, addSource, uploadDocument, deleteSource, notify } = useApp()
  const [params, setParams] = useSearchParams()
  const [activeId, setActiveId] = useState(() => Number(params.get('c')) || null)
  const [text, setText] = useState('')
  const [typing, setTyping] = useState(false)
  const [pending, setPending] = useState(null)
  const [side, setSide] = useState(false)
  const [menu, setMenu] = useState(false)
  const [urlOpen, setUrlOpen] = useState(false)
  const [sourcesOpen, setSourcesOpen] = useState(false)
  const [attachments, setAttachments] = useState([])
  const end = useRef()
  const textareaRef = useRef()
  const fileRef = useRef()
  const menuRef = useRef()
  const keySeq = useRef(0)
  const chatKb = useRef(null) // id of the hidden "Chat uploads" knowledge base

  const active = convs.find((c) => c.id === activeId)
  const indexedSources = sources.filter((s) => s.status === 'indexed')
  const indexing = sources.filter((s) => ['pending', 'indexing'].includes(s.status))

  // chips: live status comes from the sources list, which refreshes while indexing
  const chips = attachments.map((a) => {
    if (a.phase === 'uploading') return { ...a, state: 'uploading', label: `Uploading ${a.progress}%` }
    if (a.phase === 'error') return { ...a, state: 'failed', label: 'Upload failed' }
    const s = sources.find((x) => x.id === a.sourceId)
    if (!s) return { ...a, state: 'failed', label: 'Removed' }
    if (s.status === 'indexed') return { ...a, state: 'ready', label: 'Ready' }
    if (s.status === 'failed') return { ...a, state: 'failed', label: 'Indexing failed' }
    return { ...a, state: 'indexing', label: `Indexing ${s.progress}%` }
  })
  const processing = chips.some((c) => c.state === 'uploading' || c.state === 'indexing')

  useEffect(() => {
    const paramConv = Number(params.get('c')) || null
    if (paramConv && paramConv !== activeId) setActiveId(paramConv)
  }, [params]) // eslint-disable-line

  useEffect(() => { end.current?.scrollIntoView({ behavior: 'smooth' }) }, [activeId, active?.messages.length, pending, typing])

  useEffect(() => {
    if (!menu) return
    const onDown = (e) => { if (menuRef.current && !menuRef.current.contains(e.target)) setMenu(false) }
    const onKey = (e) => { if (e.key === 'Escape') setMenu(false) }
    document.addEventListener('mousedown', onDown)
    document.addEventListener('keydown', onKey)
    return () => { document.removeEventListener('mousedown', onDown); document.removeEventListener('keydown', onKey) }
  }, [menu])

  const resizeTextarea = (el) => {
    if (!el) return
    el.style.height = 'auto'
    el.style.height = `${Math.min(el.scrollHeight, 200)}px`
  }

  const pick = (id) => { setActiveId(id); setParams(id ? { c: id } : {}); setSide(false) }

  const removeConv = async (e, id) => {
    e.stopPropagation()
    await deleteConv(id)
    if (id === activeId) pick(null)
  }

  // Uploads always go into a hidden "Chat uploads" knowledge base, created on first use.
  const resolveKb = async () => {
    if (chatKb.current) return chatKb.current
    const existing = kbs.find((k) => k.name === 'Chat uploads')
    if (existing) return (chatKb.current = existing.id)
    const created = await addKb({ name: 'Chat uploads', description: 'Websites and files added from the chat' })
    return (chatKb.current = created?.id ?? null)
  }

  const addFiles = async (files) => {
    const kb = await resolveKb()
    if (!kb) return
    for (const file of files) {
      const ext = file.name.split('.').pop().toLowerCase()
      if (!ALLOWED.includes(ext)) { notify(`${file.name}: only PDF, DOCX, TXT and MD files are supported.`); continue }
      if (file.size > MAX_BYTES) { notify(`${file.name} is larger than 20 MB.`); continue }
      const key = ++keySeq.current
      setAttachments((a) => [...a, { key, name: file.name, kind: 'file', phase: 'uploading', progress: 0 }])
      const src = await uploadDocument(file, kb, (p) => setAttachments((a) => a.map((x) => (x.key === key ? { ...x, progress: p } : x))))
      setAttachments((a) => a.map((x) => (x.key === key ? (src ? { ...x, phase: 'processing', sourceId: src.id } : { ...x, phase: 'error' }) : x)))
    }
  }

  const addUrl = async (url, host) => {
    const kb = await resolveKb()
    if (!kb) return false
    const src = await addSource({ name: host, url, kbId: kb })
    if (!src) return false
    setAttachments((a) => [...a, { key: ++keySeq.current, name: host, kind: 'url', phase: 'processing', sourceId: src.id }])
    return true
  }

  const removeChip = (c) => {
    if (c.sourceId) deleteSource(c.sourceId)
    setAttachments((a) => a.filter((x) => x.key !== c.key))
  }

  const sendQuestion = async (raw) => {
    const q = raw.trim()
    if (!q || typing || processing) return
    setText('')
    setAttachments([])
    if (textareaRef.current) textareaRef.current.style.height = 'auto'
    setPending(q)
    setTyping(true)
    // kbId 0 = search all of the user's sources (also moves older chats out of a single knowledge base)
    const conv = await ask({ kbId: 0, conversationId: activeId, question: q })
    setTyping(false)
    setPending(null)
    if (conv) pick(conv.id)
    else setText(q)
  }

  const send = (e) => { e?.preventDefault(); sendQuestion(text) }
  const canSend = text.trim() && !typing && !processing

  return (
    <div className="relative flex h-full overflow-hidden">
      {side && <div className="fixed inset-0 z-10 bg-black/40 md:hidden" onClick={() => setSide(false)} />}

      <aside className={`absolute inset-y-0 left-0 z-20 flex w-72 flex-col border-r border-stone-200 bg-white transition-transform dark:border-stone-800 dark:bg-stone-900 md:static md:translate-x-0 ${side ? 'translate-x-0' : '-translate-x-full'}`}>
        <div className="flex items-center gap-2 border-b border-stone-100 p-3 dark:border-stone-800">
          <button type="button" className="btn-primary flex-1" onClick={() => pick(null)}><Plus className="h-4 w-4" />New chat</button>
          <button type="button" className="icon-btn md:hidden" aria-label="Close sidebar" onClick={() => setSide(false)}><X className="h-4 w-4" /></button>
        </div>
        <div className="px-3 pb-1 pt-3 text-[11px] font-semibold uppercase tracking-wider text-stone-400">Conversations</div>
        <ul className="flex-1 space-y-1 overflow-y-auto px-2 pb-3">
          {convs.map((c) => {
            const selected = c.id === activeId
            return (
              <li key={c.id} className="group relative flex items-center">
                <button type="button" onClick={() => pick(c.id)}
                  className={`w-full rounded-lg px-3 py-2 pr-8 text-left transition ${selected ? 'bg-teal-50 text-teal-900 dark:bg-teal-500/15 dark:text-teal-200' : 'hover:bg-stone-100 dark:hover:bg-stone-800/70'}`}>
                  <p className={`truncate text-sm ${selected ? 'font-medium' : ''}`}>{c.title}</p>
                  <p className="truncate text-[11px] text-stone-400">{c.messages.length} messages</p>
                </button>
                <button type="button" onClick={(e) => removeConv(e, c.id)} aria-label="Delete conversation"
                  className="icon-btn absolute right-1.5 opacity-0 transition focus:opacity-100 group-hover:opacity-100 hover:text-red-600">
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </li>
            )
          })}
          {convs.length === 0 && <li className="px-3 py-4 text-center text-xs text-stone-500">No conversations yet.</li>}
        </ul>
      </aside>

      <section className="flex min-w-0 flex-1 flex-col bg-stone-50/50 dark:bg-stone-950">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-stone-200 bg-white px-4 py-2.5 dark:border-stone-800 dark:bg-stone-900">
          <div className="flex items-center gap-2.5">
            <button type="button" className="icon-btn md:hidden" aria-label="Conversations" onClick={() => setSide(!side)}><PanelLeft className="h-5 w-5" /></button>
            <span className="text-sm font-medium text-stone-600 dark:text-stone-300">Searching all your sources</span>
          </div>
          <button type="button" onClick={() => setSourcesOpen(true)}
            className="inline-flex items-center gap-1.5 rounded-lg border border-stone-200 bg-stone-50 px-2.5 py-1.5 text-xs font-medium text-stone-600 transition hover:bg-stone-100 dark:border-stone-700 dark:bg-stone-800 dark:text-stone-300 dark:hover:bg-stone-700">
            <Layers className="h-3.5 w-3.5 text-teal-700 dark:text-teal-400" />
            <span>{indexedSources.length} indexed</span>
            {indexing.length > 0 && <span className="text-amber-600 dark:text-amber-400">· {indexing.length} indexing</span>}
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-4 py-6">
          {!active && !pending ? (
            <div className="flex min-h-full flex-col items-center justify-center">
              {sources.length === 0 ? (
                <EmptyState
                  icon={MessageSquare}
                  title="Add something to ask about"
                  text="Add a website URL or upload a PDF, DOCX, TXT or Markdown file. Answers come only from what you add."
                  action={
                    <div className="flex flex-wrap justify-center gap-2">
                      <button type="button" className="btn-primary" onClick={() => setUrlOpen(true)}><Globe className="h-4 w-4" />Add website URL</button>
                      <button type="button" className="btn-ghost" onClick={() => fileRef.current?.click()}><Upload className="h-4 w-4" />Upload document</button>
                    </div>
                  }
                />
              ) : (
                <div className="flex w-full max-w-2xl flex-col items-center text-center">
                  <div className="mb-3 rounded-2xl bg-teal-50 p-3.5 text-teal-700 dark:bg-teal-500/10 dark:text-teal-300"><Sparkles className="h-6 w-6" /></div>
                  <h2 className="text-lg font-semibold">What would you like to know?</h2>
                  <p className="mt-1 max-w-md text-sm text-stone-500 dark:text-stone-400">
                    Searching {indexedSources.length} indexed {indexedSources.length === 1 ? 'source' : 'sources'}. Use + to add more.
                  </p>
                  <div className="mt-6 grid w-full gap-2 sm:grid-cols-3">
                    {STARTERS.map((q) => (
                      <button key={q} type="button" onClick={() => sendQuestion(q)}
                        className="card p-3 text-left text-xs font-medium text-stone-600 transition hover:border-teal-500 hover:text-teal-800 dark:text-stone-300 dark:hover:border-teal-500 dark:hover:text-teal-300">
                        {q}
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>
          ) : (
            <div className="mx-auto max-w-3xl space-y-6">
              {active?.messages.map((m, i) => (
                m.role === 'user' ? (
                  <div key={m.id} className="flex justify-end">
                    <div className="max-w-xl whitespace-pre-wrap rounded-2xl rounded-br-sm bg-teal-700 px-4 py-2.5 text-sm leading-relaxed text-white shadow-sm">{m.content}</div>
                  </div>
                ) : (
                  <AiMessage key={m.id} m={m} question={active.messages[i - 1]?.content || ''} convId={active.id} />
                )
              ))}
              {pending && (
                <div className="flex justify-end">
                  <div className="max-w-xl whitespace-pre-wrap rounded-2xl rounded-br-sm bg-teal-700 px-4 py-2.5 text-sm leading-relaxed text-white shadow-sm">{pending}</div>
                </div>
              )}
              {typing && (
                <div className="flex items-center gap-3">
                  <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-teal-700 text-white"><Bot className="h-4 w-4" /></span>
                  <div className="card flex gap-1.5 px-4 py-3.5" aria-label="AI is typing">
                    {[0, 1, 2].map((i) => <span key={i} className="dot h-2 w-2 rounded-full bg-stone-400" style={{ animationDelay: `${i * 0.2}s` }} />)}
                  </div>
                </div>
              )}
              <div ref={end} />
            </div>
          )}
        </div>

        {/* ChatGPT-style composer */}
        <form onSubmit={send} className="px-4 pb-3 pt-1">
          <div className="mx-auto max-w-3xl">
            <div className="rounded-3xl border border-stone-300 bg-white shadow-sm transition focus-within:border-teal-600 focus-within:ring-2 focus-within:ring-teal-600/20 dark:border-stone-700 dark:bg-stone-900">
              {chips.length > 0 && (
                <div className="flex flex-wrap gap-2 px-3 pt-3">
                  {chips.map((c) => <AttachmentChip key={c.key} c={c} onRemove={() => removeChip(c)} />)}
                </div>
              )}
              <div className="flex items-end gap-1.5 p-2">
                <div ref={menuRef} className="relative shrink-0">
                  <button type="button" aria-label="Add website or document" aria-haspopup="menu" aria-expanded={menu} onClick={() => setMenu(!menu)}
                    className="flex h-9 w-9 items-center justify-center rounded-full text-stone-600 transition hover:bg-stone-100 dark:text-stone-300 dark:hover:bg-stone-800">
                    <Plus className={`h-5 w-5 transition-transform ${menu ? 'rotate-45' : ''}`} />
                  </button>
                  {menu && (
                    <div role="menu" className="absolute bottom-12 left-0 z-30 w-64 rounded-2xl border border-stone-200 bg-white p-1.5 shadow-lg dark:border-stone-700 dark:bg-stone-900">
                      <button type="button" role="menuitem" onClick={() => { setMenu(false); setUrlOpen(true) }}
                        className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left text-sm hover:bg-stone-100 dark:hover:bg-stone-800">
                        <Globe className="h-4 w-4 text-teal-700 dark:text-teal-400" />
                        <span><span className="block font-medium">Add website URL</span><span className="block text-xs text-stone-500">Read and index a site</span></span>
                      </button>
                      <button type="button" role="menuitem" onClick={() => { setMenu(false); fileRef.current?.click() }}
                        className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left text-sm hover:bg-stone-100 dark:hover:bg-stone-800">
                        <Upload className="h-4 w-4 text-teal-700 dark:text-teal-400" />
                        <span><span className="block font-medium">Upload document</span><span className="block text-xs text-stone-500">PDF, DOCX, TXT, MD</span></span>
                      </button>
                    </div>
                  )}
                </div>

                <input ref={fileRef} type="file" hidden multiple accept=".pdf,.docx,.txt,.md"
                  onChange={(e) => { addFiles(Array.from(e.target.files)); e.target.value = '' }} />

                <textarea ref={textareaRef} rows={1}
                  className="max-h-[200px] min-w-0 flex-1 resize-none bg-transparent px-1 py-2 text-sm placeholder:text-stone-400 focus:outline-none"
                  placeholder={processing ? 'Waiting for your files to finish indexing…' : 'Ask anything about your sources'}
                  value={text}
                  onChange={(e) => { setText(e.target.value); resizeTextarea(e.target) }}
                  onKeyDown={(e) => { if (e.key === 'Enter' && !e.shiftKey) send(e) }} />

                <button type="submit" aria-label="Send" disabled={!canSend}
                  className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-teal-700 text-white transition hover:bg-teal-800 disabled:cursor-not-allowed disabled:opacity-30">
                  <ArrowUp className="h-5 w-5" />
                </button>
              </div>
            </div>
            <p className="mt-1.5 text-center text-[11px] text-stone-400">
              {processing ? 'You can send once your files are ready.' : 'Answers come only from your indexed sources · Shift+Enter for a new line'}
            </p>
          </div>
        </form>
      </section>

      <UrlModal open={urlOpen} onClose={() => setUrlOpen(false)} onAdd={addUrl} />
      <SourcesModal open={sourcesOpen} onClose={() => setSourcesOpen(false)} items={sources} onAdd={() => setUrlOpen(true)} />
    </div>
  )
}