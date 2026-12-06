import type { NextConfig } from "next";
import { resolve } from "node:path";
import { loadRootEnvironment } from "@naila/config";

loadRootEnvironment(resolve(__dirname, "../.."), process.env.NODE_ENV === "production" ? "production" : "development");

const nextConfig: NextConfig = { reactStrictMode: true };
export default nextConfig;
