
import type { NextConfig } from "next";

import { basePath } from "./src/config/paths";

const nextConfig: NextConfig = {
  output: "export",
  basePath: basePath || undefined,
};

export default nextConfig;