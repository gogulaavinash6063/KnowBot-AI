import { Link } from 'react-router-dom'
import { Database, Globe, FileText, MessageSquare, Plus, UploadCloud, Bot } from 'lucide-react'
import { useApp } from '../context/AppContext'
import { PageHeader, StatusBadge, formatDate } from '../components/ui'

const icons = { globe: Globe, chat: MessageSquare, file: FileText, db: Database }

export default function Dashboard() {
  const { user, kbs, sources, convs, activity } = useApp()
  const websites = sources.filter((s) => s.type === 'website').length
  const docs = sources.filter((s) => s.type === 'document').length
  const questions = convs.reduce((n, c) => n + c.messages.filter((m) => m.role === 'user').length, 0)
  const stats = [
    ['Knowledge bases', kbs.length, Database], ['Websites', websites, Globe],
    ['Documents', docs, FileText], ['Questions asked', questions, MessageSquare],
  ]
  const actions = [
    ['/knowledge-bases', 'Create knowledge base', Plus], ['/add-website', 'Add a website', Globe],
    ['/upload', 'Upload documents', UploadCloud], ['/chat', 'Start a chat', Bot],
  ]

  return (
    <>
      <PageHeader title={`Good to see you, ${user.firstName}`} subtitle="Here is what is happening across your knowledge bases." />
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        {stats.map(([label, n, Icon]) => (
          <div key={label} className="card p-4">
            <div className="flex items-center justify-between text-stone-500"><span className="text-sm">{label}</span><Icon className="h-4 w-4" /></div>
            <p className="mt-2 text-3xl font-semibold">{n}</p>
          </div>
        ))}
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-3">
        <section className="card lg:col-span-2">
          <h2 className="border-b border-stone-200 px-5 py-3 font-medium dark:border-stone-800">Recently added sources</h2>
          <ul className="divide-y divide-stone-100 dark:divide-stone-800">
            {sources.slice(0, 5).map((s) => (
              <li key={s.id} className="flex items-center gap-3 px-5 py-3">
                {s.type === 'website' ? <Globe className="h-4 w-4 shrink-0 text-stone-400" /> : <FileText className="h-4 w-4 shrink-0 text-stone-400" />}
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-medium">{s.name}</p>
                  <p className="truncate text-xs text-stone-500">{kbs.find((k) => k.id === s.kbId)?.name} · {formatDate(s.date)}</p>
                </div>
                <StatusBadge status={s.status} />
              </li>
            ))}
          </ul>
        </section>

        <div className="space-y-6">
          <section className="card p-5">
            <h2 className="mb-3 font-medium">Quick actions</h2>
            <div className="space-y-2">
              {actions.map(([to, label, Icon]) => (
                <Link key={to} to={to} className="btn-ghost w-full justify-start"><Icon className="h-4 w-4" />{label}</Link>
              ))}
            </div>
          </section>
          <section className="card p-5">
            <h2 className="mb-3 font-medium">Recent activity</h2>
            <ul className="space-y-3">
              {activity.slice(0, 5).map((a) => {
                const Icon = icons[a.icon] || Globe
                return (
                  <li key={a.id} className="flex gap-3 text-sm">
                    <Icon className="mt-0.5 h-4 w-4 shrink-0 text-teal-700 dark:text-teal-400" />
                    <div><p>{a.text}</p><p className="text-xs text-stone-500">{a.time}</p></div>
                  </li>
                )
              })}
            </ul>
          </section>
        </div>
      </div>
    </>
  )
}
