/** @type {import('next').NextConfig} */
const nextConfig = {
  eslint:     { ignoreDuringBuilds: true },
  typescript: { ignoreBuildErrors:  true },
  images:     { unoptimized: true },

  // Expose selected env vars to client components
  env: {
    NEXT_PUBLIC_AUTH_REQUIRED: process.env.NEXT_PUBLIC_AUTH_REQUIRED ?? "false",
    NEXT_PUBLIC_APP_NAME:      process.env.NEXT_PUBLIC_APP_NAME      ?? "Sycon Energy Intelligence Platform",
  },
}

export default nextConfig
