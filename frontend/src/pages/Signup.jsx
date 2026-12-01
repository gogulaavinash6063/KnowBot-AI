import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import AuthShell from './AuthShell'
import { Field, Spinner } from '../components/ui'
import { useApp } from '../context/AppContext'

export default function Signup() {
  const { authenticate } = useApp()
  const navigate = useNavigate()
  const [f, setF] = useState({ firstName: '', lastName: '', email: '', password: '', confirm: '' })
  const [err, setErr] = useState({})
  const [loading, setLoading] = useState(false)
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value })

  const submit = async (e) => {
    e.preventDefault()
    const er = {}
    if (!f.firstName.trim()) er.firstName = 'Enter your first name.'
    if (!f.lastName.trim()) er.lastName = 'Enter your last name.'
    if (!/^\S+@\S+\.\S+$/.test(f.email)) er.email = 'Enter a valid email address.'
    if (f.password.length < 8) er.password = 'Use at least 8 characters.'
    if (f.confirm !== f.password) er.confirm = 'Passwords do not match.'
    setErr(er)
    if (Object.keys(er).length) return
    setLoading(true)
    const m = await authenticate('register', { first_name: f.firstName, last_name: f.lastName, email: f.email, password: f.password })
    setLoading(false)
    m ? setErr({ form: m }) : navigate('/')
  }

  return (
    <AuthShell title="Create your account" subtitle="Start turning websites and documents into answers.">
      <form onSubmit={submit} className="space-y-4" noValidate>
        <div className="grid grid-cols-2 gap-3">
          <Field label="First name" error={err.firstName}><input className="input" value={f.firstName} onChange={set('firstName')} /></Field>
          <Field label="Last name" error={err.lastName}><input className="input" value={f.lastName} onChange={set('lastName')} /></Field>
        </div>
        <Field label="Email" error={err.email}><input className="input" type="email" value={f.email} onChange={set('email')} /></Field>
        <Field label="Password" error={err.password}><input className="input" type="password" value={f.password} onChange={set('password')} /></Field>
        <Field label="Confirm password" error={err.confirm}><input className="input" type="password" value={f.confirm} onChange={set('confirm')} /></Field>
        {err.form && <p className="text-sm text-red-600">{err.form}</p>}
        <button className="btn-primary w-full" disabled={loading}>{loading && <Spinner />}Register</button>
      </form>
      <p className="mt-5 text-center text-sm text-stone-500">Already registered? <Link to="/login" className="font-medium text-teal-700 hover:underline dark:text-teal-400">Log in</Link></p>
    </AuthShell>
  )
}
