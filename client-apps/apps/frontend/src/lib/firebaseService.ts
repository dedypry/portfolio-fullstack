import { rtdb, ref, onValue } from "./firebase.ts"

const FIREBASE_DB_URL = "https://portfolio-864d7-default-rtdb.asia-southeast1.firebasedatabase.app"

export interface FirebasePlayer {
  id: string
  name: string
  color: "w" | "b"
}

export interface FirebaseChessRoom {
  code: string
  fen: string
  history?: string[]
  lastMove?: { from: string; to: string } | null
  players?: Record<string, FirebasePlayer>
  updatedAt?: number
}

// Ensure unique player name inside room
export function ensureUniquePlayerName(
  desiredName: string,
  existingPlayers: FirebasePlayer[],
  myPlayerId: string
): string {
  const cleanDesired = desiredName.trim() || "Player"
  
  // If player is already registered in room, keep their existing name
  const existingSelf = existingPlayers.find((p) => p.id === myPlayerId)
  if (existingSelf) return existingSelf.name

  // Check if name is taken by someone else
  const otherNames = existingPlayers.filter((p) => p.id !== myPlayerId).map((p) => p.name)

  if (!otherNames.includes(cleanDesired)) {
    return cleanDesired
  }

  // If duplicate, append unique suffix e.g. "Dedy Pry #2"
  let counter = 2
  while (otherNames.includes(`${cleanDesired} #${counter}`)) {
    counter++
  }
  return `${cleanDesired} #${counter}`
}

// Fetch room state via REST API (Fast & Reliable)
export async function getFirebaseChessRoom(roomCode: string): Promise<FirebaseChessRoom | null> {
  const cleanCode = roomCode.trim().toLowerCase()
  try {
    const res = await fetch(`${FIREBASE_DB_URL}/chess_rooms/${cleanCode}.json`)
    if (res.ok) {
      const data = await res.json()
      return data as FirebaseChessRoom
    }
  } catch {
    // fallback
  }
  return null
}

// Update room state via REST API
export async function updateFirebaseChessRoom(
  roomCode: string,
  payload: Partial<FirebaseChessRoom>
): Promise<boolean> {
  const cleanCode = roomCode.trim().toLowerCase()
  try {
    const res = await fetch(`${FIREBASE_DB_URL}/chess_rooms/${cleanCode}.json`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        ...payload,
        updatedAt: Date.now(),
      }),
    })
    return res.ok
  } catch {
    return false
  }
}

// Register or update player in room with unique name guarantee
export async function registerFirebaseChessPlayer(
  roomCode: string,
  myPlayerId: string,
  desiredName: string,
  preferredColor: "w" | "b"
): Promise<{ assignedColor: "w" | "b"; uniqueName: string }> {
  const cleanCode = roomCode.trim().toLowerCase()
  const currentRoom = await getFirebaseChessRoom(cleanCode)

  const existingPlayers = currentRoom?.players ? Object.values(currentRoom.players) : []
  
  let assignedColor: "w" | "b" = preferredColor
  if (existingPlayers.length === 1 && existingPlayers[0]?.id !== myPlayerId) {
    assignedColor = existingPlayers[0].color === "w" ? "b" : "w"
  }

  const uniqueName = ensureUniquePlayerName(desiredName, existingPlayers, myPlayerId)

  const playerPayload: FirebasePlayer = {
    id: myPlayerId,
    name: uniqueName,
    color: assignedColor,
  }

  try {
    await fetch(`${FIREBASE_DB_URL}/chess_rooms/${cleanCode}/players/${myPlayerId}.json`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(playerPayload),
    })

    // If room has no FEN yet, initialize standard starting FEN
    if (!currentRoom?.fen) {
      await updateFirebaseChessRoom(cleanCode, {
        code: cleanCode,
        fen: "rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1",
        history: [],
      })
    }
  } catch {
    // fallback
  }

  return { assignedColor, uniqueName }
}

// Subscribe to room updates with SDK onValue + Polling fallback
export function subscribeFirebaseChessRoom(
  roomCode: string,
  onUpdate: (room: FirebaseChessRoom) => void
): () => void {
  const cleanCode = roomCode.trim().toLowerCase()

  // 1. Firebase SDK Listener
  const roomRef = ref(rtdb, `chess_rooms/${cleanCode}`)
  const unsubscribeSdk = onValue(roomRef, (snapshot) => {
    const data = snapshot.val()
    if (data) {
      onUpdate(data as FirebaseChessRoom)
    }
  })

  // 2. Fallback polling every 1.5s
  const intervalId = setInterval(async () => {
    const roomData = await getFirebaseChessRoom(cleanCode)
    if (roomData) {
      onUpdate(roomData)
    }
  }, 1500)

  return () => {
    unsubscribeSdk()
    clearInterval(intervalId)
  }
}
