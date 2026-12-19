/**
 * Simulated AI for automated read-throughs only (SIMULIERTE_KI=1, never in production).
 * The answers still go through the whole safety pipeline.
 */
import type { AiDeps } from "./pipeline";

export const mockDeps: AiDeps = {
  moderate: async () => "ok",
  generate: async (_system, user) => {
    const said = (user.split("Das Kind sagt jetzt:").pop() ?? "").toLowerCase();
    if (said.includes("taschenlampe")) return { antwort: "Eine Taschenlampe ist eine tolle Idee! Damit sieht Fenna den Weg. Was nimmt sie noch mit?", fertig: false };
    if (said.includes("warum")) return { antwort: "Der Mond hat sich im höchsten Baum verfangen. Darum ist es so dunkel. Gleich finden Fenna und Olli ihn.", fertig: true };
    if (said.includes("plan") || said.includes("ziehen") || said.includes("leiter")) return { antwort: "Oh, das ist ein guter Plan. Danke, kleine Fenna!", fertig: true };
    return { antwort: "Oh, wie schön! Das gefällt Fenna bestimmt.", fertig: true };
  },
  judge: async () => true,
  sign: () => null,
};
