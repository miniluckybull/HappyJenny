import { createRouter, publicQuery } from "./middleware";
import { progressRouter } from "./progressRouter";

export const appRouter = createRouter({
  ping: publicQuery.query(() => ({ ok: true, ts: Date.now() })),
  progress: progressRouter,
});

export type AppRouter = typeof appRouter;
