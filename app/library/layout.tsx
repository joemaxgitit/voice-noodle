import type { ReactNode } from "react";
import RepShell from "../RepShell";

export default function LibraryLayout({ children }: { children: ReactNode }) {
  return <RepShell>{children}</RepShell>;
}
