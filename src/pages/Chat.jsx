import { useEffect, useRef, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { Plus, Send, Copy, Check, ThumbsUp, ThumbsDown, Bot, ExternalLink, Globe, FileText, MessageSquare, PanelLeft, ChevronDown } from 'lucide-react'
import { useApp } from '../context/AppContext'
import { StatusBadge, EmptyState } from '../components/ui'
import { sampleReplies } from '../data/mock'

const pickReply = (q) => {
  const t = q.toLowerCase()
  if (/ruby|php|rust|golang/.test(t)) return sampleReplies.notFound
  if (/retry|webhook|partial|carry/.test(t)) return sampleReplies.partial
  return sampleReplies.answered
}

function SourceRef({ s }) {
  const [open, setOpen] = useState(false)
  const Icon = s.url ? Globe : FileText
  return (
    <div className="rounded-lg border border-stone-200 text-sm dark:border-stone-700">
      <button onClick={() => setOpen(!open)} className="flex w-full items-center gap-2 px-3 py-2 text-left">
        <Icon className="h-3.5 w-3.5 shrink-0 text-teal-700 dark:text-teal-400" />
        <span className="flex-1 truncate font-medium">{s.title}{s.page ? ` · p. ${s.page}` : ''}</span>
        <ChevronDown className={`h-4 w-4 text-stone-400 transition ${open ? 'rotate-180' : ''}`} />
      </button>
      {open && (
        <div className="border-t border-stone-200 px-3 py-2 dark:border-stone-700">
          <p className="italic text-stone-600 dark:text-stone-300">“{s.snippet}”</p>
          {s.url && <a href={s.url} target="_blank" rel="noreferrer" className="mt-2 inline-flex items-center gap-1 text-xs text-teal-700 hover:underline dark:text-teal-400">Open original <ExternalLink className="h-3 w-3" /></a>}
        </div>
      )}
    </div>
  )
}

function AiMessage({ m }) {
  const [copied, setCopied] = useState(false)
  const [fb, setFb] = useState(null)
  const copy = () => { navigator.clipboard?.writeText(m.content); setCopied(true); setTimeout(() => setCopied(false), 1500) }
  return (
    <div className="flex gap-3">
      <span className="mt-1 flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-teal-700 text-white"><Bot className="h-4 w-4" /></span>
      <div className="min-w-0 max-w-2xl flex-1">
        <div className="card px-4 py-3">
          <div className="mb-2"><StatusBadge status={m.status} /></div>
          <p className="whitespace-pre-wrap text-sm leading-relaxed">{m.content}</p>
          {m.sources?.length > 0 && (
            <div className="mt-3 space-y-2"><p className="text-xs font-medium text-stone-500">Sources</p>{m.sources.map((s, i) => <SourceRef key={i} s={s} />)}</div>
          )}
        </div>
        <div className="mt-1.5 flex items-center gap-0.5">
          <button className="icon-btn" aria-label="Copy response" onClick={copy}>{copied ? <Check className="h-4 w-4 text-emerald-600" /> : <Copy className="h-4 w-4" />}</button>
          <button className={`icon-btn ${fb === 'up' ? 'text-emerald-600' : ''}`} aria-label="Helpful" onClick={() => setFb('up')}><ThumbsUp className="h-4 w-4" /></button>
          <button className={`icon-btn ${fb === 'down' ? 'text-red-600' : ''}`} aria-label="Not helpful" onClick={() => setFb('down')}><ThumbsDown className="h-4 w-4" /></button>
          {fb && <span className="ml-2 text-xs text-stone-500">Thanks for the feedback</span>}
        </div>
      </div>
    </div>
  )
}

export default function Chat() {
  const { kbs, convs, setConvs, log } = useApp()
  const [params, setParams] = useSearchParams()
  const [activeId, setActiveId] = useState(Number(params.get('c')) || null)
  const [kbId, setKbId] = useState(kbs[0]?.id ?? '')
  const [text, setText] = useState('')
  const [typing, setTyping] = useState(false)
  const [side, setSide] = useState(false)
  const end = useRef()
  const active = convs.find((c) => c.id === activeId)
  useEffect(() => { if (active) setKbId(active.kbId) }, [activeId]) // eslint-disable-line
  useEffect(() => { end.current?.scrollIntoView({ behavior: 'smooth' }) }, [active?.messages.length, typing])
  const pick = (id) => { setActiveId(id); setParams(id ? { c: id } : {}); setSide(false) }

  const send = (e) => {
    e?.preventDefault()
    const q = text.trim()
    if (!q || typing || !kbId) return
    let id = activeId
    const userMsg = { id: Date.now(), role: 'user', content: q }
    if (!active) {
      id = Date.now()
      setConvs((l) => [{ id, title: q.slice(0, 40), kbId: Number(kbId), updated: new Date().toISOString().slice(0, 10), messages: [userMsg] }, ...l])
      pick(id)
    } else setConvs((l) => l.map((c) => (c.id === id ? { ...c, messages: [...c.messages, userMsg] } : c)))
    setText(''); setTyping(true); log(`Asked "${q.slice(0, 40)}"`, 'chat')
    setTimeout(() => {
      setConvs((l) => l.map((c) => (c.id === id ? { ...c, messages: [...c.messages, { id: Date.now() + 1, role: 'ai', ...pickReply(q) }] } : c)))
      setTyping(false)
    }, 1400)
  }

  return (
    <div className="relative flex h-full">
      <aside className={`absolute inset-y-0 left-0 z-20 flex w-72 flex-col border-r border-stone-200 bg-white transition-transform dark:border-stone-800 dark:bg-stone-900 md:static md:translate-x-0 ${side ? 'translate-x-0' : '-translate-x-full'}`}>
        <div className="p-3"><button className="btn-ghost w-full" onClick={() => pick(null)}><Plus className="h-4 w-4" />New chat</button></div>
        <ul className="flex-1 space-y-0.5 overflow-y-auto px-2 pb-3">
          {convs.map((c) => (
            <li key={c.id}>
              <button onClick={() => pick(c.id)} className={`w-full truncate rounded-lg px-3 py-2 text-left text-sm ${c.id === activeId ? 'bg-teal-50 font-medium text-teal-800 dark:bg-teal-500/10 dark:text-teal-300' : 'hover:bg-stone-100 dark:hover:bg-stone-800'}`}>{c.title}</button>
            </li>
          ))}
          {convs.length === 0 && <li className="px-3 py-2 text-sm text-stone-500">No conversations yet.</li>}
        </ul>
      </aside>

      <section className="flex min-w-0 flex-1 flex-col">
        <div className="flex items-center gap-2 border-b border-stone-200 px-4 py-2.5 dark:border-stone-800">
          <button className="icon-btn md:hidden" aria-label="Conversations" onClick={() => setSide(!side)}><PanelLeft className="h-5 w-5" /></button>
          <span className="text-sm text-stone-500">Knowledge base</span>
          <select className="input w-auto max-w-[14rem]" value={kbId} disabled={!!active} onChange={(e) => setKbId(e.target.value)}>
            {kbs.map((k) => <option key={k.id} value={k.id}>{k.name}</option>)}
          </select>
        </div>

        <div className="flex-1 overflow-y-auto px-4 py-6">
          {!active ? (
            <EmptyState icon={MessageSquare} title="Ask about your knowledge base" text="Answers come only from your indexed sources. Try “What is the authentication process?” or “Does this platform support Ruby?”" />
          ) : (
            <div className="mx-auto max-w-3xl space-y-6">
              {active.messages.map((m) => m.role === 'user' ? (
                <div key={m.id} className="flex justify-end"><div className="max-w-xl rounded-2xl rounded-br-sm bg-teal-700 px-4 py-2.5 text-sm text-white">{m.content}</div></div>
              ) : <AiMessage key={m.id} m={m} />)}
              {typing && (
                <div className="flex items-center gap-3">
                  <span className="flex h-8 w-8 items-center justify-center rounded-full bg-teal-700 text-white"><Bot className="h-4 w-4" /></span>
                  <div className="card flex gap-1 px-4 py-3" aria-label="AI is typing">{[0, 1, 2].map((i) => <span key={i} className="dot h-2 w-2 rounded-full bg-stone-400" style={{ animationDelay: `${i * 0.2}s` }} />)}</div>
                </div>
              )}
              <div ref={end} />
            </div>
          )}
        </div>

        <form onSubmit={send} className="border-t border-stone-200 p-4 dark:border-stone-800">
          <div className="mx-auto flex max-w-3xl items-end gap-2">
            <textarea rows={1} className="input max-h-40 resize-none" placeholder={kbId ? 'Ask a question about your sources…' : 'Create a knowledge base first'} value={text}
              onChange={(e) => setText(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter' && !e.shiftKey) send(e) }} />
            <button className="btn-primary h-[38px]" disabled={!text.trim() || typing || !kbId} aria-label="Send"><Send className="h-4 w-4" /></button>
          </div>
          <p className="mx-auto mt-2 max-w-3xl text-xs text-stone-500">Demo mode: replies are sample data. Real AI answers arrive in Milestone 3.</p>
        </form>
      </section>
    </div>
  )
}
