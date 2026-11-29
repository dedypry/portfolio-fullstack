import { Elysia } from "elysia";
import {
  getAuthenticatedUser,
  jwtPlugin,
  SESSION_COOKIE,
  SESSION_COOKIE_OPTIONS,
} from "../../plugins/jwt";
import { authGuard } from "../../plugins/authGuard";
import { parseInput } from "../../utils/errors";
import { changePasswordSchema, loginSchema } from "./model";
import { AuthService } from "./service";

export const authModule = new Elysia({ prefix: "/auth" })
  .use(jwtPlugin)
  .post("/login", async ({ body, cookie, jwt }) => {
    const input = parseInput(loginSchema, body);
    const { token, user } = await AuthService.login(input, jwt);

    cookie[SESSION_COOKIE]?.set({
      value: token,
      ...SESSION_COOKIE_OPTIONS,
    });

    return { user };
  })
  .post("/logout", ({ cookie }) => {
    cookie[SESSION_COOKIE]?.set({
      value: "",
      ...SESSION_COOKIE_OPTIONS,
      maxAge: 0,
    });
    return { ok: true };
  })
  .get("/me", async ({ cookie, jwt, set }) => {
    const user = await getAuthenticatedUser(cookie, jwt);
    if (!user) {
      set.status = 401;
      return { error: "Unauthorized" };
    }
    return { user };
  })
  .use(authGuard)
  .post("/change-password", async ({ body, adminUser }) => {
    const input = parseInput(changePasswordSchema, body);
    await AuthService.changePassword(adminUser.id, input);
    return { ok: true };
  });
