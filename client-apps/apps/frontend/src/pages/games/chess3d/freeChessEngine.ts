import type { PieceSymbol, Square } from "chess.js"

export type ChessColor = "w" | "b"

export interface BoardPiece {
  type: PieceSymbol
  color: ChessColor
}

export interface FreeChessMove {
  from: Square
  to: Square
  color: ChessColor
  piece: PieceSymbol
  captured?: PieceSymbol
  promotion?: PieceSymbol
  isCastling?: "k" | "q"
  isEnPassant?: boolean
  san: string
}

interface CastlingRights {
  wK: boolean
  wQ: boolean
  bK: boolean
  bQ: boolean
}

interface EngineSnapshot {
  board: (BoardPiece | null)[][]
  turn: ChessColor
  castling: CastlingRights
  enPassant: Square | null
  halfMoves: number
  fullMoves: number
  lastMoveObj: FreeChessMove
}

const FILES = ["a", "b", "c", "d", "e", "f", "g", "h"] as const
export const INITIAL_FEN =
  "rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1"

function squareToCoords(sq: Square): { r: number; c: number } {
  const c = FILES.indexOf(sq[0] as (typeof FILES)[number])
  const rank = Number(sq[1])
  const r = 8 - rank
  return { r, c }
}

function coordsToSquare(r: number, c: number): Square {
  return `${FILES[c]!}${8 - r}` as Square
}

function inBounds(r: number, c: number): boolean {
  return r >= 0 && r < 8 && c >= 0 && c < 8
}

function cloneBoard(board: (BoardPiece | null)[][]): (BoardPiece | null)[][] {
  return board.map((row) => row.map((cell) => (cell ? { ...cell } : null)))
}

export function parseFenPieces(fen: string): Map<Square, BoardPiece> {
  const map = new Map<Square, BoardPiece>()
  const placement = fen.trim().split(/\s+/)[0] ?? ""
  const rows = placement.split("/")
  for (let r = 0; r < Math.min(8, rows.length); r++) {
    const rowStr = rows[r]!
    let c = 0
    for (const ch of rowStr) {
      if (c >= 8) break
      if (ch >= "1" && ch <= "8") {
        c += Number(ch)
      } else {
        const lower = ch.toLowerCase() as PieceSymbol
        const color: ChessColor = ch === ch.toUpperCase() ? "w" : "b"
        map.set(coordsToSquare(r, c), { type: lower, color })
        c++
      }
    }
  }
  return map
}

export class FreeChessGame {
  private grid: (BoardPiece | null)[][] = []
  private activeColor: ChessColor = "w"
  private castling: CastlingRights = {
    wK: true,
    wQ: true,
    bK: true,
    bQ: true,
  }
  private enPassant: Square | null = null
  private halfMoves = 0
  private fullMoves = 1
  private snapshots: EngineSnapshot[] = []
  private moveHistory: string[] = []

  constructor(fen = INITIAL_FEN) {
    this.load(fen)
  }

  reset(): void {
    this.load(INITIAL_FEN)
  }

  load(fen: string, existingHistory?: string[]): void {
    const parts = fen.trim().split(/\s+/)
    const placement = parts[0] ?? INITIAL_FEN.split(" ")[0]!
    const nextGrid: (BoardPiece | null)[][] = Array.from({ length: 8 }, () =>
      Array<BoardPiece | null>(8).fill(null),
    )

    const rows = placement.split("/")
    for (let r = 0; r < 8; r++) {
      const rowStr = rows[r] ?? "8"
      let c = 0
      for (const ch of rowStr) {
        if (c >= 8) break
        if (ch >= "1" && ch <= "8") {
          c += Number(ch)
        } else {
          const lower = ch.toLowerCase() as PieceSymbol
          const color: ChessColor = ch === ch.toUpperCase() ? "w" : "b"
          nextGrid[r]![c] = { type: lower, color }
          c++
        }
      }
    }

    this.grid = nextGrid
    this.activeColor = parts[1] === "b" ? "b" : "w"

    const castleStr = parts[2] ?? "-"
    this.castling = {
      wK: castleStr.includes("K"),
      wQ: castleStr.includes("Q"),
      bK: castleStr.includes("k"),
      bQ: castleStr.includes("q"),
    }

    const ep = parts[3]
    this.enPassant = ep && ep !== "-" ? (ep as Square) : null
    this.halfMoves = Number(parts[4] ?? 0) || 0
    this.fullMoves = Number(parts[5] ?? 1) || 1
    this.snapshots = []
    this.moveHistory = existingHistory ? [...existingHistory] : []
  }

  fen(): string {
    const rows: string[] = []
    for (let r = 0; r < 8; r++) {
      let rowStr = ""
      let empty = 0
      for (let c = 0; c < 8; c++) {
        const cell = this.grid[r]![c]
        if (!cell) {
          empty++
        } else {
          if (empty > 0) {
            rowStr += String(empty)
            empty = 0
          }
          rowStr +=
            cell.color === "w" ? cell.type.toUpperCase() : cell.type
        }
      }
      if (empty > 0) rowStr += String(empty)
      rows.push(rowStr)
    }

    let castle = ""
    if (this.castling.wK) castle += "K"
    if (this.castling.wQ) castle += "Q"
    if (this.castling.bK) castle += "k"
    if (this.castling.bQ) castle += "q"
    if (!castle) castle = "-"

    const ep = this.enPassant ?? "-"
    return `${rows.join("/")} ${this.activeColor} ${castle} ${ep} ${this.halfMoves} ${this.fullMoves}`
  }

  turn(): ChessColor {
    return this.activeColor
  }

  history(): string[] {
    return [...this.moveHistory]
  }

  getMoveInputs(): { from: Square; to: Square; promotion?: PieceSymbol }[] {
    return this.snapshots.map((s) => ({
      from: s.lastMoveObj.from,
      to: s.lastMoveObj.to,
      promotion: s.lastMoveObj.promotion,
    }))
  }

  replayMoveInputs(
    inputs: { from: Square; to: Square; promotion?: PieceSymbol }[],
  ): boolean {
    this.reset()
    for (const item of inputs) {
      if (!this.move(item)) return false
    }
    return true
  }

  get(sq: Square): BoardPiece | undefined {
    const { r, c } = squareToCoords(sq)
    if (!inBounds(r, c)) return undefined
    const p = this.grid[r]![c]
    return p ? { ...p } : undefined
  }

  board(): ({ type: PieceSymbol; color: ChessColor; square: Square } | null)[][] {
    return this.grid.map((row, r) =>
      row.map((cell, c) =>
        cell
          ? {
              type: cell.type,
              color: cell.color,
              square: coordsToSquare(r, c),
            }
          : null,
      ),
    )
  }

  findKingSquare(color: ChessColor): Square | null {
    for (let r = 0; r < 8; r++) {
      for (let c = 0; c < 8; c++) {
        const cell = this.grid[r]![c]
        if (cell && cell.type === "k" && cell.color === color) {
          return coordsToSquare(r, c)
        }
      }
    }
    return null
  }

  kingCapturedWinner(): ChessColor | null {
    const hasWhiteKing = this.findKingSquare("w") !== null
    const hasBlackKing = this.findKingSquare("b") !== null
    if (!hasWhiteKing && hasBlackKing) return "b"
    if (!hasBlackKing && hasWhiteKing) return "w"
    return null
  }

  isSquareAttackedBy(sq: Square, attackerColor: ChessColor): boolean {
    const { r: tr, c: tc } = squareToCoords(sq)

    // Pawn attacks
    const pawnSourceRow = attackerColor === "w" ? tr + 1 : tr - 1
    for (const dc of [-1, 1]) {
      const pc = tc + dc
      if (inBounds(pawnSourceRow, pc)) {
        const p = this.grid[pawnSourceRow]![pc]
        if (p && p.color === attackerColor && p.type === "p") return true
      }
    }

    // Knight attacks
    const knightOffsets = [
      [-2, -1],
      [-2, 1],
      [-1, -2],
      [-1, 2],
      [1, -2],
      [1, 2],
      [2, -1],
      [2, 1],
    ] as const
    for (const [dr, dc] of knightOffsets) {
      const nr = tr + dr
      const nc = tc + dc
      if (inBounds(nr, nc)) {
        const p = this.grid[nr]![nc]
        if (p && p.color === attackerColor && p.type === "n") return true
      }
    }

    // King adjacent attacks
    for (let dr = -1; dr <= 1; dr++) {
      for (let dc = -1; dc <= 1; dc++) {
        if (dr === 0 && dc === 0) continue
        const kr = tr + dr
        const kc = tc + dc
        if (inBounds(kr, kc)) {
          const p = this.grid[kr]![kc]
          if (p && p.color === attackerColor && p.type === "k") return true
        }
      }
    }

    // Orthogonal rays (Rook / Queen)
    const orthoDirs = [
      [-1, 0],
      [1, 0],
      [0, -1],
      [0, 1],
    ] as const
    for (const [dr, dc] of orthoDirs) {
      let nr = tr + dr
      let nc = tc + dc
      while (inBounds(nr, nc)) {
        const p = this.grid[nr]![nc]
        if (p) {
          if (
            p.color === attackerColor &&
            (p.type === "r" || p.type === "q")
          ) {
            return true
          }
          break
        }
        nr += dr
        nc += dc
      }
    }

    // Diagonal rays (Bishop / Queen)
    const diagDirs = [
      [-1, -1],
      [-1, 1],
      [1, -1],
      [1, 1],
    ] as const
    for (const [dr, dc] of diagDirs) {
      let nr = tr + dr
      let nc = tc + dc
      while (inBounds(nr, nc)) {
        const p = this.grid[nr]![nc]
        if (p) {
          if (
            p.color === attackerColor &&
            (p.type === "b" || p.type === "q")
          ) {
            return true
          }
          break
        }
        nr += dr
        nc += dc
      }
    }

    return false
  }

  isKingInCheck(color: ChessColor): boolean {
    const kingSq = this.findKingSquare(color)
    if (!kingSq) return false
    return this.isSquareAttackedBy(kingSq, color === "w" ? "b" : "w")
  }

  inCheck(): boolean {
    return this.isKingInCheck(this.activeColor)
  }

  hasEscapeFromCheck(): boolean {
    const defender = this.activeColor
    const currentlyInCheck = this.isKingInCheck(defender)
    const candidates = this.moves()
    for (const m of candidates) {
      if (m.isCastling && currentlyInCheck) continue
      const moved = this.move(m)
      if (!moved) continue
      const stillInCheck = this.isKingInCheck(defender)
      this.undo()
      if (!stillInCheck) {
        return true
      }
    }
    return false
  }

  isCheckmate(): boolean {
    if (this.kingCapturedWinner() !== null) return false
    if (!this.inCheck()) return false
    return !this.hasEscapeFromCheck()
  }

  isInsufficientMaterial(): boolean {
    const pieces: BoardPiece[] = []
    for (let r = 0; r < 8; r++) {
      for (let c = 0; c < 8; c++) {
        const p = this.grid[r]![c]
        if (p && p.type !== "k") pieces.push(p)
      }
    }
    if (pieces.length === 0) return true
    if (
      pieces.length === 1 &&
      (pieces[0]!.type === "n" || pieces[0]!.type === "b")
    ) {
      return true
    }
    return false
  }

  isDraw(): boolean {
    if (this.kingCapturedWinner() !== null) return false
    if (this.halfMoves >= 100) return true
    if (this.isInsufficientMaterial()) return true
    return this.moves().length === 0
  }

  isGameOver(): boolean {
    return (
      this.kingCapturedWinner() !== null ||
      this.isCheckmate() ||
      this.isDraw()
    )
  }

  private generatePieceMoves(r: number, c: number): FreeChessMove[] {
    const piece = this.grid[r]![c]
    if (!piece || piece.color !== this.activeColor) return []

    const from = coordsToSquare(r, c)
    const color = piece.color
    const enemy: ChessColor = color === "w" ? "b" : "w"
    const list: FreeChessMove[] = []

    const addMove = (
      tr: number,
      tc: number,
      extra?: Partial<FreeChessMove>,
    ) => {
      const to = coordsToSquare(tr, tc)
      const target = this.grid[tr]![tc]
      const isPromo =
        piece.type === "p" && (tr === 0 || tr === 7)
      const promoPiece: PieceSymbol | undefined = isPromo
        ? (extra?.promotion ?? "q")
        : undefined
      const captured = extra?.isEnPassant
        ? ("p" as PieceSymbol)
        : target?.type

      let san: string
      if (extra?.isCastling === "k") {
        san = "O-O"
      } else if (extra?.isCastling === "q") {
        san = "O-O-O"
      } else if (piece.type === "p") {
        san = captured ? `${from[0]}x${to}` : to
        if (promoPiece) san += `=${promoPiece.toUpperCase()}`
      } else {
        san = `${piece.type.toUpperCase()}${captured ? "x" : ""}${to}`
      }

      list.push({
        from,
        to,
        color,
        piece: piece.type,
        captured,
        promotion: promoPiece,
        isCastling: extra?.isCastling,
        isEnPassant: extra?.isEnPassant,
        san,
      })
    }

    if (piece.type === "p") {
      const dir = color === "w" ? -1 : 1
      const startRow = color === "w" ? 6 : 1

      // 1-step forward
      if (inBounds(r + dir, c) && !this.grid[r + dir]![c]) {
        addMove(r + dir, c)
        // 2-step forward
        if (r === startRow && !this.grid[r + 2 * dir]![c]) {
          addMove(r + 2 * dir, c)
        }
      }

      // Captures & en passant
      for (const dc of [-1, 1]) {
        const nr = r + dir
        const nc = c + dc
        if (!inBounds(nr, nc)) continue
        const target = this.grid[nr]![nc]
        const targetSq = coordsToSquare(nr, nc)
        if (target && target.color === enemy) {
          addMove(nr, nc)
        } else if (this.enPassant && this.enPassant === targetSq) {
          addMove(nr, nc, { isEnPassant: true })
        }
      }
      return list
    }

    if (piece.type === "n") {
      const jumps = [
        [-2, -1],
        [-2, 1],
        [-1, -2],
        [-1, 2],
        [1, -2],
        [1, 2],
        [2, -1],
        [2, 1],
      ] as const
      for (const [dr, dc] of jumps) {
        const nr = r + dr
        const nc = c + dc
        if (!inBounds(nr, nc)) continue
        const target = this.grid[nr]![nc]
        if (!target || target.color === enemy) {
          addMove(nr, nc)
        }
      }
      return list
    }

    if (piece.type === "b" || piece.type === "r" || piece.type === "q") {
      const dirs: (readonly [number, number])[] = []
      if (piece.type === "b" || piece.type === "q") {
        dirs.push([-1, -1], [-1, 1], [1, -1], [1, 1])
      }
      if (piece.type === "r" || piece.type === "q") {
        dirs.push([-1, 0], [1, 0], [0, -1], [0, 1])
      }
      for (const [dr, dc] of dirs) {
        let nr = r + dr
        let nc = c + dc
        while (inBounds(nr, nc)) {
          const target = this.grid[nr]![nc]
          if (!target) {
            addMove(nr, nc)
          } else {
            if (target.color === enemy) addMove(nr, nc)
            break
          }
          nr += dr
          nc += dc
        }
      }
      return list
    }

    if (piece.type === "k") {
      for (let dr = -1; dr <= 1; dr++) {
        for (let dc = -1; dc <= 1; dc++) {
          if (dr === 0 && dc === 0) continue
          const nr = r + dr
          const nc = c + dc
          if (!inBounds(nr, nc)) continue
          const target = this.grid[nr]![nc]
          if (!target || target.color === enemy) {
            addMove(nr, nc)
          }
        }
      }

      // Castling
      const homeRow = color === "w" ? 7 : 0
      if (r === homeRow && c === 4) {
        const canKingSide =
          color === "w" ? this.castling.wK : this.castling.bK
        const canQueenSide =
          color === "w" ? this.castling.wQ : this.castling.bQ

        if (
          canKingSide &&
          !this.grid[homeRow]![5] &&
          !this.grid[homeRow]![6] &&
          this.grid[homeRow]![7]?.type === "r" &&
          this.grid[homeRow]![7]?.color === color
        ) {
          addMove(homeRow, 6, { isCastling: "k" })
        }

        if (
          canQueenSide &&
          !this.grid[homeRow]![3] &&
          !this.grid[homeRow]![2] &&
          !this.grid[homeRow]![1] &&
          this.grid[homeRow]![0]?.type === "r" &&
          this.grid[homeRow]![0]?.color === color
        ) {
          addMove(homeRow, 2, { isCastling: "q" })
        }
      }
    }

    return list
  }

  moves(opts?: { square?: Square; verbose?: boolean }): FreeChessMove[] {
    if (this.kingCapturedWinner() !== null) return []

    if (opts?.square) {
      const { r, c } = squareToCoords(opts.square)
      if (!inBounds(r, c)) return []
      return this.generatePieceMoves(r, c)
    }

    const all: FreeChessMove[] = []
    for (let r = 0; r < 8; r++) {
      for (let c = 0; c < 8; c++) {
        if (this.grid[r]![c]?.color === this.activeColor) {
          all.push(...this.generatePieceMoves(r, c))
        }
      }
    }
    return all
  }

  move(input: {
    from: Square
    to: Square
    promotion?: PieceSymbol
  }): FreeChessMove | null {
    if (this.kingCapturedWinner() !== null) return null
    const candidates = this.moves({ square: input.from, verbose: true })
    const found = candidates.find((m) => m.to === input.to)
    if (!found) return null

    const moveObj: FreeChessMove = {
      ...found,
      promotion: found.promotion ? (input.promotion ?? "q") : undefined,
    }

    // Save snapshot before mutating
    this.snapshots.push({
      board: cloneBoard(this.grid),
      turn: this.activeColor,
      castling: { ...this.castling },
      enPassant: this.enPassant,
      halfMoves: this.halfMoves,
      fullMoves: this.fullMoves,
      lastMoveObj: moveObj,
    })

    const { r: fr, c: fc } = squareToCoords(moveObj.from)
    const { r: tr, c: tc } = squareToCoords(moveObj.to)
    const movingPiece = this.grid[fr]![fc]!

    // En passant capture removal
    if (moveObj.isEnPassant) {
      const capRow = movingPiece.color === "w" ? tr + 1 : tr - 1
      this.grid[capRow]![tc] = null
    }

    // Move piece (or promote)
    this.grid[fr]![fc] = null
    this.grid[tr]![tc] = {
      color: movingPiece.color,
      type: moveObj.promotion ?? movingPiece.type,
    }

    // Move Rook if castling
    if (moveObj.isCastling === "k") {
      this.grid[tr]![5] = this.grid[tr]![7]!
      this.grid[tr]![7] = null
    } else if (moveObj.isCastling === "q") {
      this.grid[tr]![3] = this.grid[tr]![0]!
      this.grid[tr]![0] = null
    }

    // Update castling rights
    if (movingPiece.type === "k") {
      if (movingPiece.color === "w") {
        this.castling.wK = false
        this.castling.wQ = false
      } else {
        this.castling.bK = false
        this.castling.bQ = false
      }
    }
    if (moveObj.from === "h1" || moveObj.to === "h1") this.castling.wK = false
    if (moveObj.from === "a1" || moveObj.to === "a1") this.castling.wQ = false
    if (moveObj.from === "h8" || moveObj.to === "h8") this.castling.bK = false
    if (moveObj.from === "a8" || moveObj.to === "a8") this.castling.bQ = false

    // Update en passant square
    if (movingPiece.type === "p" && Math.abs(tr - fr) === 2) {
      this.enPassant = coordsToSquare((fr + tr) / 2, fc)
    } else {
      this.enPassant = null
    }

    // Clocks & turn
    if (movingPiece.type === "p" || moveObj.captured) {
      this.halfMoves = 0
    } else {
      this.halfMoves++
    }
    if (this.activeColor === "b") {
      this.fullMoves++
    }
    this.activeColor = this.activeColor === "w" ? "b" : "w"

    // Annotate SAN with # (king captured) or + (check)
    let finalSan = moveObj.san
    if (moveObj.promotion) {
      finalSan = finalSan.replace(/=[QRBN]$/, `=${moveObj.promotion.toUpperCase()}`)
    }
    if (moveObj.captured === "k") {
      finalSan += "#"
    } else if (this.inCheck()) {
      finalSan += "+"
    }
    moveObj.san = finalSan
    this.moveHistory.push(finalSan)

    return moveObj
  }

  undo(): FreeChessMove | null {
    const snap = this.snapshots.pop()
    if (!snap) return null
    this.grid = snap.board
    this.activeColor = snap.turn
    this.castling = snap.castling
    this.enPassant = snap.enPassant
    this.halfMoves = snap.halfMoves
    this.fullMoves = snap.fullMoves
    this.moveHistory.pop()
    return snap.lastMoveObj
  }
}
