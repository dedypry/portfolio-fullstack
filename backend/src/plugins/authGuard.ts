import { Elysia } from "elysia";
import { getAuthenticatedUser } from "./jwt";
import { jwtPlugin } from "./jwt";

export const authGuard = new Elysia({ name: "auth-guard" })
  .use(jwtPlugin)
  .resolve({ as: "scoped" }, async ({ cookie, jwt }) => {
    const adminUser = await getAuthenticatedUser(cookie, jwt);
    return { adminUser };
  })
  .onBeforeHandle({ as: "scoped" }, ({ adminUser, set }) => {
    if (!adminUser) {
      set.status = 401;
      return { error: "Unauthorized" };
    }
  });
