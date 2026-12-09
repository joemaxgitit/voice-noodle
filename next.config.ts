import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // The script library's PDFs (lib/library.ts) are read from disk by /api/library/[slug].
  outputFileTracingIncludes: { "/api/library/*": ["./library/**"], "/api/library/[slug]": ["./library/**"] },
};

export default nextConfig;
