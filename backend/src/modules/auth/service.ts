import { eq } from "drizzle-orm"
import { db } from "../../db"
import { users } from "../../db/schema"
import type { AuthenticatedUser, JwtSigner } from "../../plugins/jwt"
import { ServiceError } from "../../utils/errors"
import type { ChangePasswordInput, Login2faInput, LoginInput } from "./model"
import {
  createLoginChallenge,
  consumeLoginChallenge,
  generateOtpCode,
  getLoginChallenge,
  hashOtpCode,
  recordFailedAttempt,
  verifyOtpCode,
} from "./twoFactorStore"
import {
  getAdmin2faTelegramChatId,
  sendTelegramMessage,
} from "../../utils/telegram"

function toAuthUser(user: {
  id: string
  email: string
  name: string
  role: string
  avatarUrl: string | null
}): AuthenticatedUser {
  return {
    id: user.id,
    email: user.email,
    name: user.name,
    role: user.role,
    avatarUrl: user.avatarUrl,
  }
}

async function issueSession(
  userId: string,
  jwtSigner: JwtSigner
): Promise<{ token: string; user: AuthenticatedUser }> {
  const user = await db.query.users.findFirst({
    where: eq(users.id, userId),
  })
  if (!user) {
    throw new ServiceError(401, "Invalid session")
  }

  const token = await jwtSigner.sign({
    sub: user.id,
    email: user.email,
    role: user.role,
  })

  return { token, user: toAuthUser(user) }
}

export abstract class AuthService {
  static async startLogin(input: LoginInput): Promise<{ challengeId: string }> {
    const email = input.email.trim().toLowerCase()
    const user = await db.query.users.findFirst({
      where: eq(users.email, email),
    })

    if (!user) {
      throw new ServiceError(401, "Invalid email or password")
    }

    const valid = await Bun.password.verify(input.password, user.passwordHash)
    if (!valid) {
      throw new ServiceError(401, "Invalid email or password")
    }

    const code = generateOtpCode()
    const challengeId = crypto.randomUUID()
    const codeHash = await hashOtpCode(code)
    createLoginChallenge(challengeId, user.id, codeHash)

    const chatId = getAdmin2faTelegramChatId()
    const lines = [
      "dedypry Admin — login verification",
      "",
      `Code: ${code}`,
      "",
      `Account: ${user.email}`,
      "Expires in 10 minutes.",
    ]

    try {
      await sendTelegramMessage(chatId, lines.join("\n"))
    } catch (err) {
      consumeLoginChallenge(challengeId)
      console.error("[2fa] Telegram send failed:", err)
      throw new ServiceError(
        503,
        "Could not send verification code. Check Telegram bot configuration."
      )
    }

    return { challengeId }
  }

  static async completeLogin(
    input: Login2faInput,
    jwtSigner: JwtSigner
  ): Promise<{ token: string; user: AuthenticatedUser }> {
    const challenge = getLoginChallenge(input.challengeId)
    if (!challenge) {
      throw new ServiceError(401, "Verification expired. Please sign in again.")
    }

    const codeOk = await verifyOtpCode(input.code, challenge.codeHash)
    if (!codeOk) {
      const retry = recordFailedAttempt(input.challengeId)
      if (!retry) {
        throw new ServiceError(
          429,
          "Too many invalid attempts. Please sign in again."
        )
      }
      throw new ServiceError(401, "Invalid verification code")
    }

    consumeLoginChallenge(input.challengeId)
    return issueSession(challenge.userId, jwtSigner)
  }

  static async changePassword(
    userId: string,
    input: ChangePasswordInput
  ): Promise<void> {
    const user = await db.query.users.findFirst({
      where: eq(users.id, userId),
    })

    if (!user) {
      throw new ServiceError(404, "User not found")
    }

    const valid = await Bun.password.verify(
      input.currentPassword,
      user.passwordHash
    )
    if (!valid) {
      throw new ServiceError(401, "Current password is incorrect")
    }

    if (input.currentPassword === input.newPassword) {
      throw new ServiceError(
        400,
        "New password must be different from the current password"
      )
    }

    const passwordHash = await Bun.password.hash(input.newPassword, {
      algorithm: "bcrypt",
      cost: 12,
    })

    await db
      .update(users)
      .set({ passwordHash, updatedAt: new Date() })
      .where(eq(users.id, userId))
  }
}
