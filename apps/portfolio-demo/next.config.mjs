/** @type {import('next').NextConfig} */
const config = {
  output: 'export',
  reactStrictMode: true,
  trailingSlash: true,
  basePath: '/cs2-integrity-hub',
  experimental: { externalDir: true },
};
export default config;
