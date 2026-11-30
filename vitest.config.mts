import { defineConfig } from "vitest/config";
import tsconfigPaths from "vite-tsconfig-paths";

// Node environment only: everything under test in lib/ is pure date and
// arithmetic logic, so there is no DOM to stand up.
//
// The suite runs under a fixed non-UTC timezone west of Greenwich, because the
// week/month boundaries are defined in *local* time while sessions are stored
// as UTC-midnight timestamps. Under TZ=UTC that distinction is invisible and
// an off-by-one-day bug would pass silently.
export default defineConfig({
  plugins: [tsconfigPaths()],
  test: {
    environment: "node",
    include: ["tests/**/*.test.ts"],
    env: { TZ: "America/Los_Angeles" },
  },
});
