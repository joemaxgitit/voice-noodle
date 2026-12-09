import type { ReactNode } from "react";
import RepShell from "../RepShell";

export default function VideosLayout({ children }: { children: ReactNode }) {
  return <RepShell>{children}</RepShell>;
}
