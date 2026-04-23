import { Link, Outlet, useRouterState } from '@tanstack/react-router'
import { AuthScreen } from './AuthScreen'
import { ControlFieldBackground } from './ControlFieldBackground'
import { useAuth } from '../firebase/useAuth'
import { PageSkeleton } from './ui'
import { useT } from '../i18n/useT'

const navItems = [
  { to: '/', label: 'navDashboard' },
  { to: '/onboarding', label: 'navOnboarding' },
  { to: '/gym', label: 'navGym' },
  { to: '/program', label: 'navProgram' },
  { to: '/workout', label: 'navWorkout' },
  { to: '/body', label: 'navBody' },
  { to: '/insights', label: 'navInsights' },
] as const

export function AppLayout() {
  const t = useT()
  const { user, signOutUser, isAuthLoading } = useAuth()
  const pathname = useRouterState({ select: (state) => state.location.pathname })

  if (isAuthLoading) {
    return <main className="loading-screen"><PageSkeleton /></main>
  }

  if (!user) {
    return <AuthScreen />
  }

  return (
    <main className="app-shell">
      <ControlFieldBackground />
      <header className="app-header">
        <div>
          <p className="eyebrow">SPOTTER</p>
          <h1>{t('appTitle')}</h1>
        </div>
        <div className="auth-row">
          <span>{user.displayName ?? user.email}</span>
          <button className="primary-action secondary" type="button" onClick={signOutUser}>
            {t('signOut')}
          </button>
        </div>
      </header>

      <nav className="app-nav" aria-label="Spotter sections">
        {navItems.map((item) => (
          <Link
            className={pathname === item.to ? 'active' : undefined}
            key={item.to}
            to={item.to}
          >
            {t(item.label)}
          </Link>
        ))}
      </nav>

      <section className="page-shell">
        <Outlet />
      </section>
    </main>
  )
}
