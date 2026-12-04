
/** @type {import('next').NextConfig} */

const isProd = process.env.NODE_ENV === "production";

const nextConfig = {
  reactStrictMode: true,
  output: "export",
  trailingSlash: true,
  basePath: isProd ? "/legacy-system1" : "",
  images: {
    unoptimized: true,
  },
};

module.exports = nextConfig;
