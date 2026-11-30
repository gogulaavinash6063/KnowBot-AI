import { useRef, useState } from 'react'
import { UploadCloud, FileText, X, Trash2, RefreshCw } from 'lucide-react'
import { useApp } from '../context/AppContext'
import { PageHeader, Field, StatusBadge, ProgressBar, EmptyState, formatSize, formatDate } from '../components/ui'

const ALLOWED = ['pdf', 'docx', 'txt', 'md']
const MAX = 20 * 1024 * 1024

export default function UploadDocuments() {
  const { kbs, sources, addSource, deleteSource, reindex } = useApp()
  const [files, setFiles] = useState([])
  const [kbId, setKbId] = useState('')
  const [drag, setDrag] = useState(false)
  const [err, setErr] = useState('')
  const [uploading, setUploading] = useState(false)
  const input = useRef()
  const docs = sources.filter((s) => s.type === 'document')

  const pick = (list) => {
    const ok = [], bad = []
    Array.from(list).forEach((f) => {
      const ext = f.name.split('.').pop().toLowerCase()
      ALLOWED.includes(ext) && f.size <= MAX ? ok.push({ file: f, progress: 0 }) : bad.push(f.name)
    })
    setFiles((p) => [...p, ...ok])
    setErr(bad.length ? `Skipped ${bad.join(', ')}. Use PDF, DOCX, TXT or MD files up to 20 MB.` : '')
  }

  const upload = () => {
    if (!kbId) return setErr('Choose a knowledge base first.')
    setErr(''); setUploading(true)
    const t = setInterval(() => {
      setFiles((p) => {
        const next = p.map((x) => ({ ...x, progress: Math.min(100, x.progress + 20) }))
        if (next.every((x) => x.progress >= 100)) {
          clearInterval(t)
          setTimeout(() => { next.forEach((x) => addSource({ type: 'document', name: x.file.name, size: x.file.size, kbId: Number(kbId) })); setFiles([]); setUploading(false) }, 300)
        }
        return next
      })
    }, 300)
  }

  return (
    <>
      <PageHeader title="Upload documents" subtitle="Add PDF, DOCX, TXT or Markdown files. Text is extracted and indexed automatically." />
      <div className="card p-5">
        <div onDragOver={(e) => { e.preventDefault(); setDrag(true) }} onDragLeave={() => setDrag(false)}
          onDrop={(e) => { e.preventDefault(); setDrag(false); pick(e.dataTransfer.files) }} onClick={() => input.current.click()}
          role="button" tabIndex={0} onKeyDown={(e) => e.key === 'Enter' && input.current.click()}
          className={`flex cursor-pointer flex-col items-center rounded-xl border-2 border-dashed px-6 py-10 text-center transition ${drag ? 'border-teal-600 bg-teal-50 dark:bg-teal-500/10' : 'border-stone-300 hover:border-teal-600 dark:border-stone-700'}`}>
          <UploadCloud className="mb-2 h-8 w-8 text-teal-700 dark:text-teal-400" />
          <p className="font-medium">Drag files here or click to browse</p>
          <p className="mt-1 text-sm text-stone-500">PDF, DOCX, TXT, MD · up to 20 MB each</p>
          <input ref={input} type="file" multiple hidden accept=".pdf,.docx,.txt,.md" onChange={(e) => { pick(e.target.files); e.target.value = '' }} />
        </div>
        {err && <p className="mt-3 text-sm text-red-600">{err}</p>}

        {files.length > 0 && (
          <div className="mt-5 space-y-4">
            <ul className="space-y-2">
              {files.map((x, i) => (
                <li key={i} className="flex items-center gap-3 rounded-lg border border-stone-200 px-3 py-2 dark:border-stone-800">
                  <FileText className="h-4 w-4 shrink-0 text-stone-400" />
                  <div className="min-w-0 flex-1">
                    <div className="flex justify-between text-sm"><span className="truncate">{x.file.name}</span><span className="ml-2 text-stone-500">{formatSize(x.file.size)}</span></div>
                    {uploading && <div className="mt-1.5"><ProgressBar value={x.progress} /></div>}
                  </div>
                  {!uploading && <button className="icon-btn" aria-label="Remove" onClick={() => setFiles(files.filter((_, j) => j !== i))}><X className="h-4 w-4" /></button>}
                </li>
              ))}
            </ul>
            <div className="flex flex-wrap items-end gap-3">
              <div className="w-64"><Field label="Knowledge base">
                <select className="input" value={kbId} onChange={(e) => setKbId(e.target.value)}>
                  <option value="">Select a knowledge base</option>{kbs.map((k) => <option key={k.id} value={k.id}>{k.name}</option>)}
                </select></Field></div>
              <button className="btn-primary" disabled={uploading} onClick={upload}>{uploading ? 'Uploading…' : `Upload ${files.length} file${files.length > 1 ? 's' : ''}`}</button>
            </div>
          </div>
        )}
      </div>

      <section className="card mt-6">
        <h2 className="border-b border-stone-200 px-5 py-3 font-medium dark:border-stone-800">Documents</h2>
        {docs.length === 0 ? <EmptyState icon={FileText} title="No documents uploaded" text="Uploaded files and their processing status will appear here." /> : (
          <ul className="divide-y divide-stone-100 dark:divide-stone-800">
            {docs.map((d) => (
              <li key={d.id} className="flex flex-wrap items-center gap-4 px-5 py-4">
                <FileText className="h-5 w-5 shrink-0 text-stone-400" />
                <div className="min-w-0 flex-1 basis-48">
                  <p className="truncate font-medium">{d.name}</p>
                  <p className="text-xs text-stone-500">{formatSize(d.size)} · {kbs.find((k) => k.id === d.kbId)?.name ?? 'Unassigned'} · {formatDate(d.date)}</p>
                </div>
                <div className="w-36">
                  <div className="mb-1.5"><StatusBadge status={d.status === 'indexing' ? 'indexing' : d.status} /></div>
                  {d.status === 'indexing' && <ProgressBar value={d.progress} />}
                </div>
                <div className="flex">
                  <button className="icon-btn" aria-label="Re-process" disabled={d.status === 'indexing'} onClick={() => reindex(d.id)}><RefreshCw className="h-4 w-4" /></button>
                  <button className="icon-btn hover:text-red-600" aria-label="Delete" onClick={() => deleteSource(d.id)}><Trash2 className="h-4 w-4" /></button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>
    </>
  )
}
