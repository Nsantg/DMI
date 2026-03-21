import { initializeDatabase } from "./database";

// Solo corre en runtime, no durante el build de Next.js
if (
  typeof window === "undefined" &&
  process.env.NODE_ENV !== "test" &&
  process.env.NEXT_PHASE !== "phase-production-build" // ← esto lo excluye del build
) {
  initializeDatabase().catch(console.error);
}