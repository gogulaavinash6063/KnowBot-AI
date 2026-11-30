import { Bot } from 'lucide-react'
export default function AuthShell({ title, subtitle, children }) {
  return (
    <div className="flex min-h-screen items-center justify-center p-4">
      <div className="w-full max-w-md">
        <div className="mb-6 flex items-center justify-center gap-2 text-lg font-semibold">
          <span className="rounded-lg bg-teal-700 p-1.5 text-white"><Bot className="h-5 w-5" /></span> KnowBot AI
        </div>
        <div className="card p-6 sm:p-8">
          <h1 className="text-xl font-semibold">{title}</h1>
          <p className="mb-6 mt-1 text-sm text-stone-500 dark:text-stone-400">{subtitle}</p>
          {children}
        </div>
      </div>
    </div>
  )
}
