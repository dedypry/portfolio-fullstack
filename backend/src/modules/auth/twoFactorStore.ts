const CHALLENGE_TTL_MS = 10 * 60 * 1000
const MAX_ATTEMPTS = 5

interface LoginChallenge {
  userId: string
  codeHash: string
  expiresAt: number
  attempts: number
}

const challenges = new Map<string, LoginChallenge>()

function purgeExpired(): void {
  const now = Date.now()
  for (const [id, entry] of challenges) {
    if (entry.expiresAt <= now) {
      challenges.delete(id)
    }
  }
}

export async function hashOtpCode(code: string): Promise<string> {
  return Bun.password.hash(code, { algorithm: "bcrypt", cost: 10 })
}

export async function verifyOtpCode(
  code: string,
  codeHash: string
): Promise<boolean> {
  return Bun.password.verify(code, codeHash)
}

export function createLoginChallenge(
  challengeId: string,
  userId: string,
  codeHash: string
): void {
  purgeExpired()
  challenges.set(challengeId, {
    userId,
    codeHash,
    expiresAt: Date.now() + CHALLENGE_TTL_MS,
    attempts: 0,
  })
}

export function getLoginChallenge(
  challengeId: string
): LoginChallenge | undefined {
  purgeExpired()
  const entry = challenges.get(challengeId)
  if (!entry) return undefined
  if (entry.expiresAt <= Date.now()) {
    challenges.delete(challengeId)
    return undefined
  }
  return entry
}

export function consumeLoginChallenge(challengeId: string): void {
  challenges.delete(challengeId)
}

export function recordFailedAttempt(challengeId: string): boolean {
  const entry = challenges.get(challengeId)
  if (!entry) return false
  entry.attempts += 1
  if (entry.attempts >= MAX_ATTEMPTS) {
    challenges.delete(challengeId)
    return false
  }
  return true
}

export function generateOtpCode(): string {
  const n = crypto.getRandomValues(new Uint32Array(1))[0]! % 1_000_000
  return n.toString().padStart(6, "0")
}
