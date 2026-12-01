export type SudokuDifficulty = "easy" | "medium" | "hard" | "master"

export interface SudokuCellCoord {
  row: number
  col: number
}

export interface SudokuPuzzleData {
  puzzle: number[][]
  solution: number[][]
  givens: boolean[][]
  difficulty: SudokuDifficulty
  clueCount: number
}

export interface SudokuHintResult {
  row: number
  col: number
  value: number
  strategy: "naked_single" | "hidden_single" | "solution_reveal"
}

export const SUDOKU_DIFFICULTY_CONFIG: Record<
  SudokuDifficulty,
  { targetClues: number; scoreMultiplier: number; label: string; idLabel: string }
> = {
  easy: {
    targetClues: 42,
    scoreMultiplier: 1,
    label: "Easy",
    idLabel: "Mudah",
  },
  medium: {
    targetClues: 34,
    scoreMultiplier: 1.5,
    label: "Medium",
    idLabel: "Sedang",
  },
  hard: {
    targetClues: 28,
    scoreMultiplier: 2,
    label: "Hard",
    idLabel: "Sulit",
  },
  master: {
    targetClues: 23,
    scoreMultiplier: 3,
    label: "Master",
    idLabel: "Master",
  },
}

export function createEmptyGrid(): number[][] {
  return Array.from({ length: 9 }, () => Array<number>(9).fill(0))
}

export function cloneGrid(grid: number[][]): number[][] {
  return grid.map((row) => [...row])
}

export function createEmptyNotesGrid(): number[][][] {
  return Array.from({ length: 9 }, () =>
    Array.from({ length: 9 }, () => [] as number[]),
  )
}

export function cloneNotesGrid(notes: number[][][]): number[][][] {
  return notes.map((row) => row.map((cell) => [...cell]))
}

function shuffleArray<T>(items: T[]): T[] {
  const arr = [...items]
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    const tmp = arr[i]!
    arr[i] = arr[j]!
    arr[j] = tmp
  }
  return arr
}

export function isValidPlacement(
  grid: number[][],
  row: number,
  col: number,
  num: number,
): boolean {
  if (num < 1 || num > 9) return false
  for (let i = 0; i < 9; i++) {
    if (i !== col && grid[row]![i] === num) return false
    if (i !== row && grid[i]![col] === num) return false
  }
  const boxRow = Math.floor(row / 3) * 3
  const boxCol = Math.floor(col / 3) * 3
  for (let r = boxRow; r < boxRow + 3; r++) {
    for (let c = boxCol; c < boxCol + 3; c++) {
      if ((r !== row || c !== col) && grid[r]![c] === num) {
        return false
      }
    }
  }
  return true
}

function getCandidates(grid: number[][], row: number, col: number): number[] {
  if (grid[row]![col] !== 0) return []
  const candidates: number[] = []
  for (let n = 1; n <= 9; n++) {
    if (isValidPlacement(grid, row, col, n)) {
      candidates.push(n)
    }
  }
  return candidates
}

function findBestEmptyCell(
  grid: number[][],
): { row: number; col: number; candidates: number[] } | null {
  let best: { row: number; col: number; candidates: number[] } | null = null
  for (let r = 0; r < 9; r++) {
    for (let c = 0; c < 9; c++) {
      if (grid[r]![c] !== 0) continue
      const candidates = getCandidates(grid, r, c)
      if (candidates.length === 0) {
        return { row: r, col: c, candidates }
      }
      if (!best || candidates.length < best.candidates.length) {
        best = { row: r, col: c, candidates }
        if (candidates.length === 1) return best
      }
    }
  }
  return best
}

function fillSolvedBoard(grid: number[][]): boolean {
  const next = findBestEmptyCell(grid)
  if (!next) return true
  if (next.candidates.length === 0) return false

  const digits = shuffleArray(next.candidates)
  for (const num of digits) {
    grid[next.row]![next.col] = num
    if (fillSolvedBoard(grid)) return true
    grid[next.row]![next.col] = 0
  }
  return false
}

export function countSudokuSolutions(grid: number[][], limit = 2): number {
  const next = findBestEmptyCell(grid)
  if (!next) return 1
  if (next.candidates.length === 0) return 0

  let count = 0
  for (const num of next.candidates) {
    grid[next.row]![next.col] = num
    count += countSudokuSolutions(grid, limit - count)
    grid[next.row]![next.col] = 0
    if (count >= limit) return count
  }
  return count
}

function generateCompleteBoard(): number[][] {
  const grid = createEmptyGrid()
  // Pre-seed the 3 independent diagonal 3x3 boxes for instant generation
  for (let boxStart = 0; boxStart < 9; boxStart += 3) {
    const digits = shuffleArray([1, 2, 3, 4, 5, 6, 7, 8, 9])
    let idx = 0
    for (let r = boxStart; r < boxStart + 3; r++) {
      for (let c = boxStart; c < boxStart + 3; c++) {
        grid[r]![c] = digits[idx++]!
      }
    }
  }
  fillSolvedBoard(grid)
  return grid
}

export function generateSudokuPuzzle(
  difficulty: SudokuDifficulty,
): SudokuPuzzleData {
  const solution = generateCompleteBoard()
  const puzzle = cloneGrid(solution)
  const targetClues = SUDOKU_DIFFICULTY_CONFIG[difficulty].targetClues

  const positions = shuffleArray(
    Array.from({ length: 81 }, (_, index) => ({
      row: Math.floor(index / 9),
      col: index % 9,
    })),
  )

  let clues = 81
  const scratch = cloneGrid(puzzle)

  for (const pos of positions) {
    if (clues <= targetClues) break
    const backup = puzzle[pos.row]![pos.col]!
    if (backup === 0) continue

    puzzle[pos.row]![pos.col] = 0
    scratch[pos.row]![pos.col] = 0

    // Copy puzzle into scratch to verify uniqueness without modifying puzzle
    for (let r = 0; r < 9; r++) {
      for (let c = 0; c < 9; c++) {
        scratch[r]![c] = puzzle[r]![c]!
      }
    }

    if (countSudokuSolutions(scratch, 2) !== 1) {
      puzzle[pos.row]![pos.col] = backup
    } else {
      clues--
    }
  }

  const givens = puzzle.map((row) => row.map((val) => val !== 0))

  return {
    puzzle,
    solution,
    givens,
    difficulty,
    clueCount: clues,
  }
}

export function findSudokuConflicts(grid: number[][]): Set<string> {
  const conflicts = new Set<string>()

  // Check rows
  for (let r = 0; r < 9; r++) {
    const seen = new Map<number, number[]>()
    for (let c = 0; c < 9; c++) {
      const val = grid[r]![c]!
      if (val === 0) continue
      const cols = seen.get(val) ?? []
      cols.push(c)
      seen.set(val, cols)
    }
    for (const cols of seen.values()) {
      if (cols.length > 1) {
        for (const c of cols) conflicts.add(`${r}-${c}`)
      }
    }
  }

  // Check columns
  for (let c = 0; c < 9; c++) {
    const seen = new Map<number, number[]>()
    for (let r = 0; r < 9; r++) {
      const val = grid[r]![c]!
      if (val === 0) continue
      const rows = seen.get(val) ?? []
      rows.push(r)
      seen.set(val, rows)
    }
    for (const rows of seen.values()) {
      if (rows.length > 1) {
        for (const r of rows) conflicts.add(`${r}-${c}`)
      }
    }
  }

  // Check 3x3 boxes
  for (let boxR = 0; boxR < 9; boxR += 3) {
    for (let boxC = 0; boxC < 9; boxC += 3) {
      const seen = new Map<number, SudokuCellCoord[]>()
      for (let r = boxR; r < boxR + 3; r++) {
        for (let c = boxC; c < boxC + 3; c++) {
          const val = grid[r]![c]!
          if (val === 0) continue
          const coords = seen.get(val) ?? []
          coords.push({ row: r, col: c })
          seen.set(val, coords)
        }
      }
      for (const coords of seen.values()) {
        if (coords.length > 1) {
          for (const coord of coords) {
            conflicts.add(`${coord.row}-${coord.col}`)
          }
        }
      }
    }
  }

  return conflicts
}

export function getSmartSudokuHint(
  grid: number[][],
  solution: number[][],
): SudokuHintResult | null {
  // 1. Look for a Naked Single (empty cell with exactly 1 valid candidate matching solution)
  for (let r = 0; r < 9; r++) {
    for (let c = 0; c < 9; c++) {
      if (grid[r]![c] !== 0) continue
      const candidates = getCandidates(grid, r, c)
      if (candidates.length === 1 && candidates[0] === solution[r]![c]) {
        return {
          row: r,
          col: c,
          value: candidates[0]!,
          strategy: "naked_single",
        }
      }
    }
  }

  // 2. Look for a Hidden Single in any row, column, or 3x3 box
  for (let n = 1; n <= 9; n++) {
    // Rows
    for (let r = 0; r < 9; r++) {
      const possibleCols: number[] = []
      for (let c = 0; c < 9; c++) {
        if (grid[r]![c] === 0 && isValidPlacement(grid, r, c, n)) {
          possibleCols.push(c)
        }
      }
      if (possibleCols.length === 1) {
        const c = possibleCols[0]!
        if (solution[r]![c] === n) {
          return { row: r, col: c, value: n, strategy: "hidden_single" }
        }
      }
    }

    // Columns
    for (let c = 0; c < 9; c++) {
      const possibleRows: number[] = []
      for (let r = 0; r < 9; r++) {
        if (grid[r]![c] === 0 && isValidPlacement(grid, r, c, n)) {
          possibleRows.push(r)
        }
      }
      if (possibleRows.length === 1) {
        const r = possibleRows[0]!
        if (solution[r]![c] === n) {
          return { row: r, col: c, value: n, strategy: "hidden_single" }
        }
      }
    }

    // 3x3 Boxes
    for (let boxR = 0; boxR < 9; boxR += 3) {
      for (let boxC = 0; boxC < 9; boxC += 3) {
        const possibleCells: SudokuCellCoord[] = []
        for (let r = boxR; r < boxR + 3; r++) {
          for (let c = boxC; c < boxC + 3; c++) {
            if (grid[r]![c] === 0 && isValidPlacement(grid, r, c, n)) {
              possibleCells.push({ row: r, col: c })
            }
          }
        }
        if (possibleCells.length === 1) {
          const cell = possibleCells[0]!
          if (solution[cell.row]![cell.col] === n) {
            return {
              row: cell.row,
              col: cell.col,
              value: n,
              strategy: "hidden_single",
            }
          }
        }
      }
    }
  }

  // 3. Fallback: reveal any empty cell, or if board is full with mistakes, fix one mismatched cell
  for (let r = 0; r < 9; r++) {
    for (let c = 0; c < 9; c++) {
      if (grid[r]![c] === 0) {
        return {
          row: r,
          col: c,
          value: solution[r]![c]!,
          strategy: "solution_reveal",
        }
      }
    }
  }

  for (let r = 0; r < 9; r++) {
    for (let c = 0; c < 9; c++) {
      if (grid[r]![c] !== solution[r]![c]) {
        return {
          row: r,
          col: c,
          value: solution[r]![c]!,
          strategy: "solution_reveal",
        }
      }
    }
  }

  return null
}

export function isSudokuSolved(grid: number[][], solution: number[][]): boolean {
  for (let r = 0; r < 9; r++) {
    for (let c = 0; c < 9; c++) {
      if (grid[r]![c] !== solution[r]![c]) return false
    }
  }
  return findSudokuConflicts(grid).size === 0
}
