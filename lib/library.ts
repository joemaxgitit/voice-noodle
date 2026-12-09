/*
  The script library: the official PDFs, exactly as written, for reps to read
  and print. Files live in /library (not public); /api/library/[slug] serves
  them only to someone signed in on that department (or a manager/admin).
  To add one: drop the PDF in /library and add a row here.
*/
export type LibraryDoc = { slug: string; title: string; note: string; pages: number; file: string; dept: "sales" | "service" | "openers" };

export const LIBRARY: LibraryDoc[] = [
  { slug: "options-script", title: "Options Script (Sept 2026)", note: "The main sales script", pages: 9, file: "options-script.pdf", dept: "sales" },
  { slug: "loop-1", title: "The Loop", note: "Loop 1", pages: 1, file: "loop-1.pdf", dept: "sales" },
  { slug: "loop-2", title: "Loop 2", note: "Loop 2", pages: 1, file: "loop-2.pdf", dept: "sales" },
  { slug: "loop-3", title: "Loop 3", note: "Loop 3", pages: 1, file: "loop-3.pdf", dept: "sales" },
  { slug: "renew-not-dqd", title: "Renew-Options Script (Not DQ'd for Loan)", note: "Lead in Attempted Contact / not DQ'd for a loan", pages: 9, file: "renew-not-dqd.pdf", dept: "sales" },
  { slug: "renew-dqd", title: "Renew-Options Script (DQ'd for Loan Already)", note: "Lead already DQ'd for a loan", pages: 8, file: "renew-dqd.pdf", dept: "sales" },
];

export const deptOfTeam = (team: string | null | undefined): LibraryDoc["dept"] => (team === "ams" ? "service" : team === "openers" ? "openers" : "sales");
