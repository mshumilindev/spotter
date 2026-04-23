import { createRootRoute, createRoute, createRouter } from '@tanstack/react-router'
import { AppError } from './components/AppError'
import { AppLayout } from './components/AppLayout'
import { BodyPage } from './pages/BodyPage'
import { DashboardPage } from './pages/DashboardPage'
import { GymPage } from './pages/GymPage'
import { InsightsPage } from './pages/InsightsPage'
import { OnboardingPage } from './pages/OnboardingPage'
import { ProgramPage } from './pages/ProgramPage'
import { WorkoutPage } from './pages/WorkoutPage'

const rootRoute = createRootRoute({
  component: AppLayout,
  errorComponent: ({ error }) => <AppError error={error} />,
})

const indexRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/',
  component: DashboardPage,
})

const onboardingRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/onboarding',
  component: OnboardingPage,
})

const gymRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/gym',
  component: GymPage,
})

const programRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/program',
  component: ProgramPage,
})

const workoutRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/workout',
  component: WorkoutPage,
})

const bodyRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/body',
  component: BodyPage,
})

const insightsRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/insights',
  component: InsightsPage,
})

const routeTree = rootRoute.addChildren([
  indexRoute,
  onboardingRoute,
  gymRoute,
  programRoute,
  workoutRoute,
  bodyRoute,
  insightsRoute,
])

export const router = createRouter({ routeTree })

declare module '@tanstack/react-router' {
  interface Register {
    router: typeof router
  }
}
