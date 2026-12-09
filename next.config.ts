import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // The script library's PDFs (lib/library.ts) are read from disk by /api/library/[slug].
  outputFileTracingIncludes: { "/api/library/*": ["./library/**"], "/api/library/[slug]": ["./library/**"], "/api/preflight/report/*": ["./preflight/**"], "/api/preflight/report/[no]": ["./preflight/**"] },
};

export default nextConfig;
