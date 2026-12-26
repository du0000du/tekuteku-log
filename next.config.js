/** @type {import('next').NextConfig} */
const nextConfig = {
  eslint: { ignoreDuringBuilds: true },
  // API が実行時に読むデータファイルをデプロイに含める
  outputFileTracingIncludes: { '/api/cafes': ['./data/cafes.json'] },
}
module.exports = nextConfig
