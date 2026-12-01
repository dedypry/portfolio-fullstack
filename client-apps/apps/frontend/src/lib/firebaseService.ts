import { get, onValue, ref, set, update } from "firebase/database"
import { rtdb } from "./firebase.ts"

export const FIREBASE_DB_URL =
  "https://portfolio-864d7-default-rtdb.asia-southeast1.firebasedatabase.app"

const PLAYER_ID_STORAGE_KEY = "dedypry:fb_player_id"

export type GameSessionKey = "chess" | "chess3d" | "sudoku" | "quiz"
export type ChessRoomCollection = "chess_rooms" | "chess3d_rooms"

export interface FirebasePlayer {
  id: string
  name: string
  color: "w" | "b"
}

export interface FirebaseChessRoom {
  code: string
  fen: string
  history?: string[]
  movesJson?: string
  lastMove?: { from: string; to: string } | null
  whiteScore?: number
  blackScore?: number
  whiteTime?: number
  blackTime?: number
  timeControl?: number
  isGameOver?: boolean
  winnerColor?: "w" | "b" | null
  players?: Record<string, FirebasePlayer>
  updatedAt?: number
}

export interface FirebaseQuizPlayer {
  id: string
  name: string
  score: number
  currentIndex: number
  updatedAt: number
}

export interface FirebaseQuizRoom {
  code: string
  category: string
  questionsJson: string
  players?: Record<string, FirebaseQuizPlayer>
  updatedAt?: number
}

function sanitizeForFirebase<T>(value: T): T {
  return JSON.parse(JSON.stringify(value)) as T
}

export function getOrCreateFirebasePlayerId(): string {
  if (typeof window === "undefined") return "guest"
  try {
    const existing = window.localStorage.getItem(PLAYER_ID_STORAGE_KEY)?.trim()
    if (existing) return existing
    const created = `p_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`
    window.localStorage.setItem(PLAYER_ID_STORAGE_KEY, created)
    return created
  } catch {
    return `p_${Math.random().toString(36).slice(2, 9)}`
  }
}

// ============================================================================
// Per-Player Game Session Persistence (survives browser refresh via RTDB)
// ============================================================================

export async function loadFirebaseGameSession<T>(
  gameKey: GameSessionKey,
  playerId = getOrCreateFirebasePlayerId(),
): Promise<T | null> {
  const path = `game_sessions/${gameKey}/${playerId}`
  try {
    const res = await fetch(`${FIREBASE_DB_URL}/${path}.json`)
    if (res.ok) {
      const data = (await res.json()) as T | null
      if (data) return data
    }
  } catch {
    // fallback to SDK get
  }

  try {
    const snap = await get(ref(rtdb, path))
    if (snap.exists()) {
      return snap.val() as T
    }
  } catch {
    // ignore
  }
  return null
}

export async function saveFirebaseGameSession<T extends object>(
  gameKey: GameSessionKey,
  payload: T,
  playerId = getOrCreateFirebasePlayerId(),
): Promise<void> {
  const path = `game_sessions/${gameKey}/${playerId}`
  const cleanPayload = sanitizeForFirebase({
    ...payload,
    updatedAt: Date.now(),
  })

  try {
    await set(ref(rtdb, path), cleanPayload)
    return
  } catch {
    // fallback to REST PUT
  }

  try {
    await fetch(`${FIREBASE_DB_URL}/${path}.json`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(cleanPayload),
    })
  } catch {
    // ignore network failure
  }
}

// ============================================================================
// Online Chess & 3D Chess Rooms
// ============================================================================

export function ensureUniquePlayerName(
  desiredName: string,
  existingPlayers: FirebasePlayer[],
  myPlayerId: string,
): string {
  const cleanDesired = desiredName.trim() || "Player"

  const existingSelf = existingPlayers.find((p) => p.id === myPlayerId)
  if (existingSelf && existingSelf.name === cleanDesired) {
    return existingSelf.name
  }

  const otherNames = existingPlayers
    .filter((p) => p.id !== myPlayerId)
    .map((p) => p.name)

  if (!otherNames.includes(cleanDesired)) {
    return cleanDesired
  }

  let counter = 2
  while (otherNames.includes(`${cleanDesired} #${counter}`)) {
    counter++
  }
  return `${cleanDesired} #${counter}`
}

export async function getFirebaseChessRoom(
  roomCode: string,
  collection: ChessRoomCollection = "chess_rooms",
): Promise<FirebaseChessRoom | null> {
  const cleanCode = roomCode.trim().toLowerCase()
  if (!cleanCode) return null

  try {
    const res = await fetch(`${FIREBASE_DB_URL}/${collection}/${cleanCode}.json`)
    if (res.ok) {
      const data = (await res.json()) as FirebaseChessRoom | null
      if (data) return data
    }
  } catch {
    // fallback to SDK
  }

  try {
    const snap = await get(ref(rtdb, `${collection}/${cleanCode}`))
    if (snap.exists()) return snap.val() as FirebaseChessRoom
  } catch {
    // ignore
  }
  return null
}

export async function updateFirebaseChessRoom(
  roomCode: string,
  payload: Partial<FirebaseChessRoom>,
  collection: ChessRoomCollection = "chess_rooms",
): Promise<boolean> {
  const cleanCode = roomCode.trim().toLowerCase()
  if (!cleanCode) return false

  const cleanPayload = sanitizeForFirebase({
    ...payload,
    updatedAt: Date.now(),
  })

  try {
    await update(ref(rtdb, `${collection}/${cleanCode}`), cleanPayload)
    return true
  } catch {
    // fallback to REST PATCH
  }

  try {
    const res = await fetch(`${FIREBASE_DB_URL}/${collection}/${cleanCode}.json`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(cleanPayload),
    })
    return res.ok
  } catch {
    return false
  }
}

export async function registerFirebaseChessPlayer(
  roomCode: string,
  myPlayerId: string,
  desiredName: string,
  preferredColor: "w" | "b",
  collection: ChessRoomCollection = "chess_rooms",
): Promise<{
  assignedColor: "w" | "b"
  uniqueName: string
  room: FirebaseChessRoom | null
}> {
  const cleanCode = roomCode.trim().toLowerCase()
  const currentRoom = await getFirebaseChessRoom(cleanCode, collection)

  const existingPlayers = currentRoom?.players
    ? Object.values(currentRoom.players)
    : []

  const existingSelf = existingPlayers.find((p) => p.id === myPlayerId)
  let assignedColor: "w" | "b" = existingSelf?.color ?? preferredColor

  if (!existingSelf) {
    const others = existingPlayers.filter((p) => p.id !== myPlayerId)
    if (others.length >= 1 && others[0]) {
      assignedColor = others[0].color === "w" ? "b" : "w"
    }
  }

  const uniqueName = ensureUniquePlayerName(
    desiredName,
    existingPlayers,
    myPlayerId,
  )

  const playerPayload: FirebasePlayer = {
    id: myPlayerId,
    name: uniqueName,
    color: assignedColor,
  }

  const playerPath = `${collection}/${cleanCode}/players/${myPlayerId}`
  try {
    await set(ref(rtdb, playerPath), playerPayload)
  } catch {
    try {
      await fetch(`${FIREBASE_DB_URL}/${playerPath}.json`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(playerPayload),
      })
    } catch {
      // ignore
    }
  }

  if (!currentRoom?.fen) {
    const initialFen =
      "rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1"
    await updateFirebaseChessRoom(
      cleanCode,
      {
        code: cleanCode,
        fen: initialFen,
        history: [],
        lastMove: null,
        whiteScore: 0,
        blackScore: 0,
      },
      collection,
    )
  }

  const updatedRoom = await getFirebaseChessRoom(cleanCode, collection)
  return { assignedColor, uniqueName, room: updatedRoom }
}

export function subscribeFirebaseChessRoom(
  roomCode: string,
  onUpdate: (room: FirebaseChessRoom) => void,
  collection: ChessRoomCollection = "chess_rooms",
): () => void {
  const cleanCode = roomCode.trim().toLowerCase()
  const roomRef = ref(rtdb, `${collection}/${cleanCode}`)

  const unsubscribeSdk = onValue(roomRef, (snapshot) => {
    const data = snapshot.val() as FirebaseChessRoom | null
    if (data) {
      onUpdate(data)
    }
  })

  return () => {
    unsubscribeSdk()
  }
}

// ============================================================================
// Online Quiz Duel Rooms
// ============================================================================

export async function getFirebaseQuizRoom(
  roomCode: string,
): Promise<FirebaseQuizRoom | null> {
  const cleanCode = roomCode.trim().toLowerCase()
  if (!cleanCode) return null

  try {
    const res = await fetch(`${FIREBASE_DB_URL}/quiz_rooms/${cleanCode}.json`)
    if (res.ok) {
      const data = (await res.json()) as FirebaseQuizRoom | null
      if (data) return data
    }
  } catch {
    // fallback to SDK
  }

  try {
    const snap = await get(ref(rtdb, `quiz_rooms/${cleanCode}`))
    if (snap.exists()) return snap.val() as FirebaseQuizRoom
  } catch {
    // ignore
  }
  return null
}

export async function joinOrCreateFirebaseQuizRoom(
  roomCode: string,
  myPlayerId: string,
  playerName: string,
  category: string,
  defaultQuestionsJson: string,
): Promise<FirebaseQuizRoom> {
  const cleanCode = roomCode.trim().toLowerCase()
  const existing = await getFirebaseQuizRoom(cleanCode)

  const existingSelf = existing?.players?.[myPlayerId]
  const playerEntry: FirebaseQuizPlayer = {
    id: myPlayerId,
    name: playerName.trim() || "Player",
    score: existingSelf?.score ?? 0,
    currentIndex: existingSelf?.currentIndex ?? 0,
    updatedAt: Date.now(),
  }

  if (!existing || !existing.questionsJson) {
    const created: FirebaseQuizRoom = {
      code: cleanCode,
      category,
      questionsJson: defaultQuestionsJson,
      players: {
        ...(existing?.players ?? {}),
        [myPlayerId]: playerEntry,
      },
      updatedAt: Date.now(),
    }
    try {
      await set(ref(rtdb, `quiz_rooms/${cleanCode}`), sanitizeForFirebase(created))
    } catch {
      await fetch(`${FIREBASE_DB_URL}/quiz_rooms/${cleanCode}.json`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(sanitizeForFirebase(created)),
      }).catch(() => {})
    }
    return created
  }

  const playerPath = `quiz_rooms/${cleanCode}/players/${myPlayerId}`
  try {
    await set(ref(rtdb, playerPath), playerEntry)
  } catch {
    await fetch(`${FIREBASE_DB_URL}/${playerPath}.json`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(playerEntry),
    }).catch(() => {})
  }

  return {
    ...existing,
    players: {
      ...(existing.players ?? {}),
      [myPlayerId]: playerEntry,
    },
  }
}

export async function updateFirebaseQuizPlayerScore(
  roomCode: string,
  myPlayerId: string,
  playerName: string,
  score: number,
  currentIndex: number,
): Promise<void> {
  const cleanCode = roomCode.trim().toLowerCase()
  if (!cleanCode) return

  const playerEntry: FirebaseQuizPlayer = {
    id: myPlayerId,
    name: playerName.trim() || "Player",
    score,
    currentIndex,
    updatedAt: Date.now(),
  }

  const playerPath = `quiz_rooms/${cleanCode}/players/${myPlayerId}`
  try {
    await set(ref(rtdb, playerPath), playerEntry)
  } catch {
    await fetch(`${FIREBASE_DB_URL}/${playerPath}.json`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(playerEntry),
    }).catch(() => {})
  }
}

export function subscribeFirebaseQuizRoom(
  roomCode: string,
  onUpdate: (room: FirebaseQuizRoom) => void,
): () => void {
  const cleanCode = roomCode.trim().toLowerCase()
  const roomRef = ref(rtdb, `quiz_rooms/${cleanCode}`)
  const unsub = onValue(roomRef, (snapshot) => {
    const val = snapshot.val() as FirebaseQuizRoom | null
    if (val) onUpdate(val)
  })
  return () => unsub()
}
