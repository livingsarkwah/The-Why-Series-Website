'use client'

import { useActionState } from 'react'
import { signInEditor, type LoginState } from '../actions'

const initialState: LoginState = {}

export function LoginForm() {
  const [state, action, pending] = useActionState(signInEditor, initialState)

  return (
    <form action={action} className="editor-login-form">
      <label>
        Email
        <input name="email" type="email" autoComplete="email" required />
      </label>
      <label>
        Password
        <input name="password" type="password" autoComplete="current-password" required />
      </label>
      {state.error && <p className="form-status error" role="alert">{state.error}</p>}
      <button className="button lime" type="submit" disabled={pending}>
        {pending ? 'Signing in…' : 'Sign in'}
      </button>
    </form>
  )
}
