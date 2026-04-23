import {
  collection,
  doc,
  getDocs,
  limit,
  orderBy,
  query,
  setDoc,
  updateDoc,
  where,
} from 'firebase/firestore'
import type { SetLog, WorkoutSession } from '../../domain/models'
import { db } from '../../lib/firebase/firebase'
import { sessionPath, sessionSetPath, sessionSetsPath, sessionsPath } from '../../lib/firestore/paths'

const fromDoc = <T,>(id: string, data: unknown) => ({ id, ...(data as Omit<T, 'id'>) }) as T

const normalizeSession = (session: WorkoutSession): WorkoutSession => ({
  ...session,
  summary: {
    totalSets: session.summary?.totalSets ?? 0,
    totalReps: session.summary?.totalReps ?? 0,
    totalVolume: session.summary?.totalVolume ?? 0,
    averageRpe: session.summary?.averageRpe ?? null,
    adherence: session.summary?.adherence ?? 0,
    failureCount: session.summary?.failureCount ?? 0,
    feedback: session.summary?.feedback ?? null,
    exerciseSummaries: session.summary?.exerciseSummaries ?? [],
  },
})

const normalizeSet = (set: SetLog): SetLog => ({
  ...set,
  actualLoad: set.actualLoad ?? set.prescribedLoad,
  userOverride: set.userOverride ?? false,
  overrideReason: set.overrideReason ?? '',
  substitutedFromExerciseId: set.substitutedFromExerciseId ?? null,
})

export const sessionRepository = {
  async getRecent(uid: string, max = 5): Promise<WorkoutSession[]> {
    const snapshot = await getDocs(
      query(collection(db, sessionsPath(uid)), orderBy('startedAtIso', 'desc'), limit(max)),
    )

    return snapshot.docs.map((item) => normalizeSession(fromDoc<WorkoutSession>(item.id, item.data())))
  },

  async getActive(uid: string): Promise<WorkoutSession | null> {
    const snapshot = await getDocs(
      query(collection(db, sessionsPath(uid)), where('status', '==', 'active'), limit(1)),
    )
    const active = snapshot.docs[0]

    return active ? normalizeSession(fromDoc<WorkoutSession>(active.id, active.data())) : null
  },

  async create(uid: string, session: WorkoutSession): Promise<WorkoutSession> {
    await setDoc(doc(db, sessionPath(uid, session.id)), session)
    return session
  },

  async complete(uid: string, session: WorkoutSession): Promise<void> {
    await updateDoc(doc(db, sessionPath(uid, session.id)), {
      status: 'completed',
      completedAtIso: new Date().toISOString(),
      summary: session.summary,
    })
  },

  async getSets(uid: string, sessionId: string): Promise<SetLog[]> {
    const snapshot = await getDocs(
      query(collection(db, sessionSetsPath(uid, sessionId)), orderBy('createdAtIso', 'asc')),
    )

    return snapshot.docs.map((item) => normalizeSet(fromDoc<SetLog>(item.id, item.data())))
  },

  async addSet(uid: string, sessionId: string, set: SetLog): Promise<SetLog> {
    await setDoc(doc(db, sessionSetPath(uid, sessionId, set.id)), set)
    return set
  },
}
