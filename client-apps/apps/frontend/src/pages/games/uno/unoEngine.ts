export type UnoColor = "red" | "yellow" | "green" | "blue"
export type UnoCardColor = UnoColor | "wild"

export type UnoCardValue =
  | "0"
  | "1"
  | "2"
  | "3"
  | "4"
  | "5"
  | "6"
  | "7"
  | "8"
  | "9"
  | "skip"
  | "reverse"
  | "draw2"
  | "wild"
  | "wild4"

export interface UnoCard {
  id: string
  color: UnoCardColor
  value: UnoCardValue
}

export type UnoBotDifficulty = "easy" | "normal" | "hard"

export interface UnoPlayer {
  id: string
  name: string
  isBot: boolean
  hand: UnoCard[]
  saidUno: boolean
  score: number
}

export interface UnoActionMessage {
  id: string
  en: string
}

export interface UnoGameState {
  players: UnoPlayer[]
  drawPile: UnoCard[]
  discardPile: UnoCard[]
  currentPlayerIndex: number
  direction: 1 | -1
  activeColor: UnoColor
  pendingDrawCount: number
  pendingDrawType: "draw2" | "wild4" | null
  stackingEnabled: boolean
  status: "waiting" | "playing" | "finished"
  winnerId: string | null
  lastAction: UnoActionMessage
  drawnCardId: string | null
  turnCount: number
}

export const UNO_COLORS: UnoColor[] = ["red", "yellow", "green", "blue"]

export const UNO_COLOR_NAMES: Record<UnoColor, { id: string; en: string }> = {
  red: { id: "Merah", en: "Red" },
  yellow: { id: "Kuning", en: "Yellow" },
  green: { id: "Hijau", en: "Green" },
  blue: { id: "Biru", en: "Blue" },
}

export function createUnoDeck(): UnoCard[] {
  const deck: UnoCard[] = []
  let seq = 1

  for (const color of UNO_COLORS) {
    deck.push({ id: `c_${seq++}_${color}_0`, color, value: "0" })

    const repeatedValues: UnoCardValue[] = [
      "1",
      "2",
      "3",
      "4",
      "5",
      "6",
      "7",
      "8",
      "9",
      "skip",
      "reverse",
      "draw2",
    ]

    for (const value of repeatedValues) {
      deck.push({ id: `c_${seq++}_${color}_${value}_a`, color, value })
      deck.push({ id: `c_${seq++}_${color}_${value}_b`, color, value })
    }
  }

  for (let i = 0; i < 4; i++) {
    deck.push({ id: `c_${seq++}_wild_${i}`, color: "wild", value: "wild" })
    deck.push({ id: `c_${seq++}_wild4_${i}`, color: "wild", value: "wild4" })
  }

  return deck
}

export function shuffleCards<T>(items: T[]): T[] {
  const arr = [...items]
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    const tmp = arr[i]!
    arr[i] = arr[j]!
    arr[j] = tmp
  }
  return arr
}

export function getCardPoints(card: UnoCard): number {
  if (card.value === "wild" || card.value === "wild4") return 50
  if (
    card.value === "skip" ||
    card.value === "reverse" ||
    card.value === "draw2"
  ) {
    return 20
  }
  return Number(card.value) || 0
}

export function getCardLabel(card: UnoCard): string {
  switch (card.value) {
    case "skip":
      return "Skip"
    case "reverse":
      return "Reverse"
    case "draw2":
      return "+2"
    case "wild":
      return "Wild"
    case "wild4":
      return "Wild +4"
    default:
      return card.value
  }
}

function getNextIndex(
  current: number,
  direction: 1 | -1,
  count: number,
  steps = 1,
): number {
  return (((current + direction * steps) % count) + count) % count
}

function ensureDrawPile(
  drawPile: UnoCard[],
  discardPile: UnoCard[],
  needed: number,
): { drawPile: UnoCard[]; discardPile: UnoCard[] } {
  let nextDraw = [...drawPile]
  let nextDiscard = [...discardPile]

  if (nextDraw.length < needed && nextDiscard.length > 1) {
    const topCard = nextDiscard[nextDiscard.length - 1]!
    const recyclable = nextDiscard.slice(0, -1)
    nextDraw = [...nextDraw, ...shuffleCards(recyclable)]
    nextDiscard = [topCard]
  }

  return { drawPile: nextDraw, discardPile: nextDiscard }
}

export function createInitialUnoState(
  participants: { id: string; name: string; isBot: boolean; score?: number }[],
  options?: { stackingEnabled?: boolean },
): UnoGameState {
  const deck = shuffleCards(createUnoDeck())
  const players: UnoPlayer[] = participants.map((p) => ({
    id: p.id,
    name: p.name,
    isBot: p.isBot,
    hand: deck.splice(0, 7),
    saidUno: false,
    score: p.score ?? 0,
  }))

  // Pick a clean numeric starting card for the discard pile
  let startCardIdx = deck.findIndex(
    (c) =>
      c.color !== "wild" &&
      c.value !== "skip" &&
      c.value !== "reverse" &&
      c.value !== "draw2",
  )
  if (startCardIdx < 0) startCardIdx = 0
  const [firstCard] = deck.splice(startCardIdx, 1)
  const safeFirstCard = firstCard ?? {
    id: "fallback_red_0",
    color: "red" as const,
    value: "0" as const,
  }
  const activeColor: UnoColor =
    safeFirstCard.color === "wild" ? "red" : safeFirstCard.color

  return {
    players,
    drawPile: deck,
    discardPile: [safeFirstCard],
    currentPlayerIndex: 0,
    direction: 1,
    activeColor,
    pendingDrawCount: 0,
    pendingDrawType: null,
    stackingEnabled: options?.stackingEnabled ?? true,
    status: "playing",
    winnerId: null,
    lastAction: {
      id: `Permainan dimulai! Giliran ${players[0]?.name ?? "Pemain"}.`,
      en: `Game started! ${players[0]?.name ?? "Player"}'s turn.`,
    },
    drawnCardId: null,
    turnCount: 1,
  }
}

export function getTopDiscard(state: UnoGameState): UnoCard | null {
  if (!state.discardPile.length) return null
  return state.discardPile[state.discardPile.length - 1] ?? null
}

export function canPlayCard(card: UnoCard, state: UnoGameState): boolean {
  if (state.status !== "playing") return false

  if (state.drawnCardId && card.id !== state.drawnCardId) {
    return false
  }

  if (state.pendingDrawCount > 0) {
    if (!state.stackingEnabled) return false
    if (state.pendingDrawType === "draw2") {
      return card.value === "draw2" || card.value === "wild4"
    }
    if (state.pendingDrawType === "wild4") {
      return card.value === "wild4"
    }
    return false
  }

  if (card.color === "wild") return true
  if (card.color === state.activeColor) return true

  const top = getTopDiscard(state)
  if (top && card.value === top.value) return true

  return false
}

export function playUnoCard(
  state: UnoGameState,
  playerId: string,
  cardId: string,
  chosenColor?: UnoColor,
): UnoGameState {
  if (state.status !== "playing") return state
  const playerIdx = state.players.findIndex((p) => p.id === playerId)
  if (playerIdx !== state.currentPlayerIndex) return state

  const player = state.players[playerIdx]
  if (!player) return state

  const cardIndex = player.hand.findIndex((c) => c.id === cardId)
  if (cardIndex < 0) return state

  const card = player.hand[cardIndex]!
  if (!canPlayCard(card, state)) return state

  const newHand = player.hand.filter((c) => c.id !== cardId)
  const newDiscardPile = [...state.discardPile, card]
  let newDrawPile = [...state.drawPile]
  let direction = state.direction
  let pendingDrawCount = state.pendingDrawCount
  let pendingDrawType = state.pendingDrawType
  let nextActiveColor: UnoColor =
    card.color === "wild" ? (chosenColor ?? state.activeColor) : card.color

  if (card.color !== "wild") {
    nextActiveColor = card.color
  }

  const nextPlayers: UnoPlayer[] = state.players.map((p, idx) =>
    idx === playerIdx
      ? {
          ...p,
          hand: newHand,
          saidUno: newHand.length === 1 ? p.saidUno : false,
        }
      : { ...p, hand: [...p.hand] },
  )

  // Check victory
  if (newHand.length === 0) {
    const roundPoints = nextPlayers.reduce((sum, p, idx) => {
      if (idx === playerIdx) return sum
      return sum + p.hand.reduce((s, c) => s + getCardPoints(c), 0)
    }, 0)

    const updatedPlayers = nextPlayers.map((p, idx) =>
      idx === playerIdx ? { ...p, score: p.score + Math.max(roundPoints, 10) } : p,
    )

    return {
      ...state,
      players: updatedPlayers,
      drawPile: newDrawPile,
      discardPile: newDiscardPile,
      activeColor: nextActiveColor,
      pendingDrawCount: 0,
      pendingDrawType: null,
      status: "finished",
      winnerId: player.id,
      drawnCardId: null,
      turnCount: state.turnCount + 1,
      lastAction: {
        id: `🎉 ${player.name} menghabiskan semua kartu dan MENANG (+${Math.max(roundPoints, 10)} poin)!`,
        en: `🎉 ${player.name} played their last card and WINS (+${Math.max(roundPoints, 10)} pts)!`,
      },
    }
  }

  const playerCount = nextPlayers.length
  let steps = 1
  let lastAction: UnoActionMessage = {
    id: `${player.name} memainkan ${UNO_COLOR_NAMES[nextActiveColor].id} ${getCardLabel(card)}.`,
    en: `${player.name} played ${UNO_COLOR_NAMES[nextActiveColor].en} ${getCardLabel(card)}.`,
  }

  if (card.value === "reverse") {
    if (playerCount === 2) {
      steps = 2
      lastAction = {
        id: `${player.name} memainkan Reverse (Skip 2 pemain)!`,
        en: `${player.name} played Reverse (acts as Skip in 2P)!`,
      }
    } else {
      direction = direction === 1 ? -1 : 1
      lastAction = {
        id: `${player.name} membalik arah giliran (Reverse)!`,
        en: `${player.name} reversed the turn direction!`,
      }
    }
  } else if (card.value === "skip") {
    const skippedIdx = getNextIndex(playerIdx, direction, playerCount, 1)
    const skippedName = nextPlayers[skippedIdx]?.name ?? "Pemain"
    steps = 2
    lastAction = {
      id: `${player.name} melewati giliran ${skippedName} (Skip)!`,
      en: `${player.name} skipped ${skippedName}'s turn!`,
    }
  } else if (card.value === "draw2") {
    if (state.stackingEnabled) {
      pendingDrawCount += 2
      pendingDrawType = "draw2"
      lastAction = {
        id: `${player.name} menumpuk +2! Total penalti sekarang +${pendingDrawCount}.`,
        en: `${player.name} played +2! Pending draw is now +${pendingDrawCount}.`,
      }
    } else {
      const victimIdx = getNextIndex(playerIdx, direction, playerCount, 1)
      const ensured = ensureDrawPile(newDrawPile, newDiscardPile, 2)
      newDrawPile = ensured.drawPile
      const drawn = newDrawPile.splice(0, 2)
      nextPlayers[victimIdx]!.hand.push(...drawn)
      nextPlayers[victimIdx]!.saidUno = false
      steps = 2
      lastAction = {
        id: `${player.name} memberi +2 ke ${nextPlayers[victimIdx]!.name}!`,
        en: `${player.name} hit ${nextPlayers[victimIdx]!.name} with +2!`,
      }
    }
  } else if (card.value === "wild") {
    lastAction = {
      id: `${player.name} memainkan Wild dan memilih warna ${UNO_COLOR_NAMES[nextActiveColor].id}.`,
      en: `${player.name} played Wild and chose ${UNO_COLOR_NAMES[nextActiveColor].en}.`,
    }
  } else if (card.value === "wild4") {
    if (state.stackingEnabled) {
      pendingDrawCount += 4
      pendingDrawType = "wild4"
      lastAction = {
        id: `${player.name} memainkan Wild +4 (${UNO_COLOR_NAMES[nextActiveColor].id})! Total penalti +${pendingDrawCount}.`,
        en: `${player.name} played Wild +4 (${UNO_COLOR_NAMES[nextActiveColor].en})! Pending draw +${pendingDrawCount}.`,
      }
    } else {
      const victimIdx = getNextIndex(playerIdx, direction, playerCount, 1)
      const ensured = ensureDrawPile(newDrawPile, newDiscardPile, 4)
      newDrawPile = ensured.drawPile
      const drawn = newDrawPile.splice(0, 4)
      nextPlayers[victimIdx]!.hand.push(...drawn)
      nextPlayers[victimIdx]!.saidUno = false
      steps = 2
      lastAction = {
        id: `${player.name} memberi Wild +4 (${UNO_COLOR_NAMES[nextActiveColor].id}) ke ${nextPlayers[victimIdx]!.name}!`,
        en: `${player.name} hit ${nextPlayers[victimIdx]!.name} with Wild +4 (${UNO_COLOR_NAMES[nextActiveColor].en})!`,
      }
    }
  }

  const nextPlayerIndex = getNextIndex(playerIdx, direction, playerCount, steps)

  return {
    ...state,
    players: nextPlayers,
    drawPile: newDrawPile,
    discardPile: newDiscardPile,
    currentPlayerIndex: nextPlayerIndex,
    direction,
    activeColor: nextActiveColor,
    pendingDrawCount,
    pendingDrawType,
    drawnCardId: null,
    turnCount: state.turnCount + 1,
    lastAction,
  }
}

export function drawUnoCard(state: UnoGameState, playerId: string): UnoGameState {
  if (state.status !== "playing") return state
  const playerIdx = state.players.findIndex((p) => p.id === playerId)
  if (playerIdx !== state.currentPlayerIndex) return state
  if (state.drawnCardId) return state

  const player = state.players[playerIdx]!
  const drawCount = state.pendingDrawCount > 0 ? state.pendingDrawCount : 1
  const ensured = ensureDrawPile(state.drawPile, state.discardPile, drawCount)
  const newDrawPile = ensured.drawPile
  const newDiscardPile = ensured.discardPile
  const drawnCards = newDrawPile.splice(0, drawCount)

  const nextPlayers = state.players.map((p, idx) =>
    idx === playerIdx
      ? {
          ...p,
          hand: [...p.hand, ...drawnCards],
          saidUno: false,
        }
      : { ...p, hand: [...p.hand] },
  )

  // If taking a stacked draw penalty, turn immediately advances
  if (state.pendingDrawCount > 0) {
    const nextIdx = getNextIndex(
      playerIdx,
      state.direction,
      nextPlayers.length,
      1,
    )
    return {
      ...state,
      players: nextPlayers,
      drawPile: newDrawPile,
      discardPile: newDiscardPile,
      currentPlayerIndex: nextIdx,
      pendingDrawCount: 0,
      pendingDrawType: null,
      drawnCardId: null,
      turnCount: state.turnCount + 1,
      lastAction: {
        id: `${player.name} menarik ${drawnCards.length} kartu penalti.`,
        en: `${player.name} drew ${drawnCards.length} penalty cards.`,
      },
    }
  }

  // Single normal draw: if the drawn card is playable, let the player choose to play or pass
  const singleCard = drawnCards[0]
  const intermediateState: UnoGameState = {
    ...state,
    players: nextPlayers,
    drawPile: newDrawPile,
    discardPile: newDiscardPile,
    drawnCardId: null,
  }

  if (singleCard && canPlayCard(singleCard, intermediateState)) {
    return {
      ...intermediateState,
      drawnCardId: singleCard.id,
      lastAction: {
        id: `${player.name} menarik 1 kartu (bisa langsung dimainkan atau Pass).`,
        en: `${player.name} drew 1 card (playable now or Pass).`,
      },
    }
  }

  const nextIdx = getNextIndex(
    playerIdx,
    state.direction,
    nextPlayers.length,
    1,
  )
  return {
    ...intermediateState,
    currentPlayerIndex: nextIdx,
    drawnCardId: null,
    turnCount: state.turnCount + 1,
    lastAction: {
      id: `${player.name} menarik 1 kartu.`,
      en: `${player.name} drew 1 card.`,
    },
  }
}

export function passUnoTurn(state: UnoGameState, playerId: string): UnoGameState {
  if (state.status !== "playing") return state
  const playerIdx = state.players.findIndex((p) => p.id === playerId)
  if (playerIdx !== state.currentPlayerIndex || !state.drawnCardId) return state

  const player = state.players[playerIdx]!
  const nextIdx = getNextIndex(
    playerIdx,
    state.direction,
    state.players.length,
    1,
  )

  return {
    ...state,
    currentPlayerIndex: nextIdx,
    drawnCardId: null,
    turnCount: state.turnCount + 1,
    lastAction: {
      id: `${player.name} memilih Pass.`,
      en: `${player.name} passed their turn.`,
    },
  }
}

export function callUno(state: UnoGameState, playerId: string): UnoGameState {
  const playerIdx = state.players.findIndex((p) => p.id === playerId)
  if (playerIdx < 0) return state
  const player = state.players[playerIdx]!
  if (player.hand.length > 2) return state

  const nextPlayers = state.players.map((p, idx) =>
    idx === playerIdx ? { ...p, saidUno: true } : p,
  )

  return {
    ...state,
    players: nextPlayers,
    lastAction: {
      id: `🔥 ${player.name} berteriak UNO!`,
      en: `🔥 ${player.name} shouted UNO!`,
    },
  }
}

export function catchUnoPenalty(
  state: UnoGameState,
  catcherId: string,
  targetId: string,
): UnoGameState {
  if (state.status !== "playing") return state
  const catcher = state.players.find((p) => p.id === catcherId)
  const targetIdx = state.players.findIndex((p) => p.id === targetId)
  if (!catcher || targetIdx < 0) return state

  const target = state.players[targetIdx]!
  if (target.hand.length !== 1 || target.saidUno) return state

  const ensured = ensureDrawPile(state.drawPile, state.discardPile, 2)
  const newDrawPile = ensured.drawPile
  const drawn = newDrawPile.splice(0, 2)

  const nextPlayers = state.players.map((p, idx) =>
    idx === targetIdx
      ? { ...p, hand: [...p.hand, ...drawn], saidUno: false }
      : p,
  )

  return {
    ...state,
    players: nextPlayers,
    drawPile: newDrawPile,
    discardPile: ensured.discardPile,
    lastAction: {
      id: `🚨 ${catcher.name} menangkap ${target.name} yang lupa bilang UNO! Penalti +2 kartu.`,
      en: `🚨 ${catcher.name} caught ${target.name} forgetting UNO! +2 penalty cards.`,
    },
  }
}

export function pickBestColorForHand(hand: UnoCard[]): UnoColor {
  const counts: Record<UnoColor, number> = {
    red: 0,
    yellow: 0,
    green: 0,
    blue: 0,
  }
  for (const card of hand) {
    if (card.color !== "wild") {
      counts[card.color] += 1
    }
  }
  let best: UnoColor = "red"
  let max = -1
  for (const color of UNO_COLORS) {
    if (counts[color] > max) {
      max = counts[color]
      best = color
    }
  }
  return best
}

export type BotMoveDecision =
  | { action: "play"; cardId: string; chosenColor?: UnoColor; shoutUno: boolean }
  | { action: "draw" }
  | { action: "pass" }

export function chooseBotMove(
  state: UnoGameState,
  botId: string,
  difficulty: UnoBotDifficulty,
): BotMoveDecision {
  const bot = state.players.find((p) => p.id === botId)
  if (!bot) return { action: "draw" }

  const playable = bot.hand.filter((c) => canPlayCard(c, state))

  if (playable.length === 0) {
    return state.drawnCardId ? { action: "pass" } : { action: "draw" }
  }

  let selected: UnoCard
  if (difficulty === "easy") {
    selected = playable[Math.floor(Math.random() * playable.length)]!
  } else {
    // Prefer non-wild cards first, save wilds for when needed; in hard mode prefer action/high-point cards
    const nonWild = playable.filter((c) => c.color !== "wild")
    const pool = nonWild.length > 0 ? nonWild : playable

    if (difficulty === "hard") {
      const nextIdx = getNextIndex(
        state.currentPlayerIndex,
        state.direction,
        state.players.length,
        1,
      )
      const nextPlayer = state.players[nextIdx]
      const nextPlayerDanger = (nextPlayer?.hand.length ?? 7) <= 2

      if (nextPlayerDanger) {
        const offensive = playable.find(
          (c) =>
            c.value === "draw2" ||
            c.value === "wild4" ||
            c.value === "skip" ||
            c.value === "reverse",
        )
        if (offensive) {
          selected = offensive
        } else {
          selected = [...pool].sort(
            (a, b) => getCardPoints(b) - getCardPoints(a),
          )[0]!
        }
      } else {
        selected = [...pool].sort(
          (a, b) => getCardPoints(b) - getCardPoints(a),
        )[0]!
      }
    } else {
      selected = pool[0]!
    }
  }

  const remainingHand = bot.hand.filter((c) => c.id !== selected.id)
  const chosenColor =
    selected.color === "wild"
      ? difficulty === "easy"
        ? UNO_COLORS[Math.floor(Math.random() * UNO_COLORS.length)]!
        : pickBestColorForHand(remainingHand)
      : undefined

  // In easy mode, bot occasionally forgets to shout UNO (25% chance) so player can Catch!
  const shoutUno =
    remainingHand.length === 1
      ? difficulty === "easy"
        ? Math.random() > 0.25
        : true
      : false

  return {
    action: "play",
    cardId: selected.id,
    chosenColor,
    shoutUno,
  }
}
