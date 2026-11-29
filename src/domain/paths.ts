/**
 * Progress paths ("Mein Weg") in the sticker album: milestones of long courses that the
 * family ticks off, e.g. the German swimming badges (Seepferdchen → Bronze → Silber → Gold).
 * Kept on the device only, per child ("who" = child id, or "all" without profiles).
 */
export const PROGRESS_PATHS = {
  swimming: ["water", "seepferdchen", "bronze", "silver", "gold"],
  music: ["firstSong", "playForFamily", "firstConcert"],
  team: ["firstTraining", "firstGoal", "firstMatch"],
  stage: ["firstRehearsal", "firstPiece", "firstShow"],
} as const;
export type PathId = keyof typeof PROGRESS_PATHS;
export const PATH_IDS = Object.keys(PROGRESS_PATHS) as PathId[];

export const pathKey = (who: string, path: PathId, step: string) => `${who}|${path}|${step}`;

/** Steps reached on one path for one child, in path order, and the next step to aim for. */
export function pathProgress(keys: readonly string[], who: string, path: PathId): { reached: string[]; next: string | null; done: boolean } {
  const have = new Set(keys);
  const steps = PROGRESS_PATHS[path] as readonly string[];
  const reached = steps.filter((s) => have.has(pathKey(who, path, s)));
  const next = steps.find((s) => !have.has(pathKey(who, path, s))) ?? null;
  return { reached, next, done: next === null };
}
