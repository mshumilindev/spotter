import { useAuth } from '../firebase/useAuth'

export function AuthScreen() {
  const { signInWithGoogle, isAuthLoading } = useAuth()

  return (
    <main className="auth-screen">
      <section className="auth-panel">
        <p className="eyebrow">SPOTTER</p>
        <h1>Adaptive training system</h1>
        <p>
          Sign in to save your profile, gym setup, habits, program versions, and workout
          sessions.
        </p>
        <button
          className="primary-action"
          type="button"
          disabled={isAuthLoading}
          onClick={signInWithGoogle}
        >
          Continue with Google
        </button>
      </section>
    </main>
  )
}
