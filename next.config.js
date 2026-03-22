/** @type {import('next').NextConfig} */
const nextConfig = {
  pageExtensions: ['tsx', 'ts', 'jsx', 'js'],
  output: 'export',
  images: {
    unoptimized: true
  }
};

module.exports = nextConfig;