/** @type {import('next').NextConfig} */
const nextConfig = {
  // The app has no next/image, so keep its public optimizer endpoint off.
  images: { unoptimized: true },
};

export default nextConfig;
