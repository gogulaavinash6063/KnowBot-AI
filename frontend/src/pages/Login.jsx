import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import AuthShell from './AuthShell'
import { Field, Spinner } from '../components/ui'
import { useApp } from '../context/AppContext'

export default function Login() {
  const { authenticate } = useApp()
  const navigate = useNavigate()
  const [f, setF] = useState({ email: '', password: '' })
  const [err, setErr] = useState({})
  const [loading, setLoading] = useState(false)
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value })

  const submit = async (e) => {
    e.preventDefault()
    const er = {}
    if (!/^\S+@\S+\.\S+$/.test(f.email)) er.email = 'Enter a valid email address.'
    if (f.password.length < 6) er.password = 'Password must be at least 6 characters.'
    setErr(er)
    if (Object.keys(er).length) return
    setLoading(true)
    const m = await authenticate('login', f)
    setLoading(false)
    m ? setErr({ form: m }) : navigate('/')
  }

  return (
    <AuthShell title="Welcome back" subtitle="Log in to ask questions about your websites and documents.">
      <form onSubmit={submit} className="space-y-4" noValidate>
        <Field label="Email" error={err.email}><input className="input" type="email" placeholder="you@company.com" value={f.email} onChange={set('email')} /></Field>
        <Field label="Password" error={err.password}><input className="input" type="password" placeholder="••••••••" value={f.password} onChange={set('password')} /></Field>
        <div className="text-right"><Link to="/login" onClick={(e) => { e.preventDefault(); alert('Password reset will be available with the backend in Milestone 2.') }} className="text-sm text-teal-700 hover:underline dark:text-teal-400">Forgot password?</Link></div>
        {err.form && <p className="text-sm text-red-600">{err.form}</p>}
        <button className="btn-primary w-full" disabled={loading}>{loading && <Spinner />}Log in</button>
      </form>
      <p className="mt-5 text-center text-sm text-stone-500">New to KnowBot AI? <Link to="/signup" className="font-medium text-teal-700 hover:underline dark:text-teal-400">Create an account</Link></p>
    </AuthShell>
  )
}
