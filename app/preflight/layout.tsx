import type { ReactNode } from "react";
import RepShell from "../RepShell";

export default function PreflightLayout({ children }: { children: ReactNode }) {
  return <RepShell>{children}</RepShell>;
}
