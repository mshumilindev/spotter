import { doc, getDoc, setDoc, type DocumentData } from 'firebase/firestore'
import { db } from '../firebase/firebase'

export async function getTypedDoc<T extends DocumentData>(path: string, fallback: T): Promise<T> {
  const snapshot = await getDoc(doc(db, path))

  if (!snapshot.exists()) {
    return fallback
  }

  return { ...fallback, ...snapshot.data() } as T
}

export async function setTypedDoc<T extends DocumentData>(path: string, data: T): Promise<void> {
  await setDoc(doc(db, path), data, { merge: true })
}
