/*
  The extras that show only in super mode (see lib/superMode.ts). Plain
  module so the middleware can use it too.
*/

/** Pages that only exist in super mode. */
// Master Your Craft and the Thursday meeting are always on for the sales side (no super mode needed).
// Rotation and Deal Clip are always on for sales managers and admins (Dec 2026); the rest wait for super mode.
export const EXTRA_PATHS = ["/admin/coaching", "/admin/reports"];
export const isExtraPath = (path: string) => EXTRA_PATHS.some((p) => path.startsWith(p));
