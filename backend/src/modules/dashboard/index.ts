import { Elysia } from "elysia";
import { authGuard } from "../../plugins/authGuard";
import { DashboardService } from "./service";

export const dashboardModule = new Elysia({ prefix: "/admin" })
  .use(authGuard)
  .get("/dashboard", () => DashboardService.getDashboard())
  .get("/notifications", () => DashboardService.getNotifications());
