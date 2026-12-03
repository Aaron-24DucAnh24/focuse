import path from "node:path";
import type { NextConfig } from "next";

const config: NextConfig = {
  output: "standalone",
  // Trace files from the monorepo root so the standalone build includes workspace packages.
  outputFileTracingRoot: path.resolve(process.cwd(), "../.."),
  transpilePackages: ["@focuse/core", "@focuse/db"],
  poweredByHeader: false,
};

export default config;
