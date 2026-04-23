import { useAuth } from '../../firebase/useAuth'

export function useAuthedUid() {
  const { user } = useAuth()

  if (!user) {
    throw new Error('Authenticated user is required for this query.')
  }

  return user.uid
}
