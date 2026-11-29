import { eq } from "drizzle-orm";
import { db } from "../../db";
import { users } from "../../db/schema";
import type { AuthenticatedUser, JwtSigner } from "../../plugins/jwt";
import { ServiceError } from "../../utils/errors";
import type { ChangePasswordInput, LoginInput } from "./model";

export abstract class AuthService {
  static async login(
    input: LoginInput,
    jwtSigner: JwtSigner
  ): Promise<{ token: string; user: AuthenticatedUser }> {
    const email = input.email.trim().toLowerCase();
    const user = await db.query.users.findFirst({
      where: eq(users.email, email),
    });

    if (!user) {
      throw new ServiceError(401, "Invalid email or password");
    }

    const valid = await Bun.password.verify(input.password, user.passwordHash);
    if (!valid) {
      throw new ServiceError(401, "Invalid email or password");
    }

    const token = await jwtSigner.sign({
      sub: user.id,
      email: user.email,
      role: user.role,
    });

    return {
      token,
      user: {
        id: user.id,
        email: user.email,
        name: user.name,
        role: user.role,
        avatarUrl: user.avatarUrl,
      },
    };
  }

  static async changePassword(
    userId: string,
    input: ChangePasswordInput
  ): Promise<void> {
    const user = await db.query.users.findFirst({
      where: eq(users.id, userId),
    });

    if (!user) {
      throw new ServiceError(404, "User not found");
    }

    const valid = await Bun.password.verify(
      input.currentPassword,
      user.passwordHash
    );
    if (!valid) {
      throw new ServiceError(401, "Current password is incorrect");
    }

    if (input.currentPassword === input.newPassword) {
      throw new ServiceError(
        400,
        "New password must be different from the current password"
      );
    }

    const passwordHash = await Bun.password.hash(input.newPassword, {
      algorithm: "bcrypt",
      cost: 12,
    });

    await db
      .update(users)
      .set({ passwordHash, updatedAt: new Date() })
      .where(eq(users.id, userId));
  }
}
