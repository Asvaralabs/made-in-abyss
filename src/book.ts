import { useState, useEffect } from 'react'

type Journal = { saved: string[]; notes: Record<string, string>; story: number; seen: string[] }
const initial: Journal = { saved: [], notes: {}, story: 0, seen: [] }
export function useBook() {
  const [book, setBook] = useState(initial),
    [db, setDb] = useState<IDBDatabase>(),
    [error, setError] = useState(false)
  useEffect(() => {
    try {
      const request = indexedDB.open('atlas-orth', 1)
      request.onupgradeneeded = () => request.result.createObjectStore('book')
      request.onerror = () => setError(true)
      request.onsuccess = () => {
        const db = request.result,
          read = db.transaction('book').objectStore('book').get(1)
        read.onsuccess = () => {
          if (read.result) setBook((b) => (b === initial ? { ...initial, ...read.result } : b))
          setDb(db)
        }
        read.onerror = () => setError(true)
      }
    } catch {
      setError(true)
    }
  }, [])
  useEffect(() => {
    if (!db) return
    try {
      const tx = db.transaction('book', 'readwrite')
      tx.onerror = () => setError(true)
      tx.objectStore('book').put(book, 1)
    } catch {
      setError(true)
    }
  }, [book, db])
  return { book, setBook, error, ready: !!db || error }
}
