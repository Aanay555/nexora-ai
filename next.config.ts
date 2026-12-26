import { withWorkflow } from "workflow/next";
import type { NextConfig } from 'next';
import path from 'path';

const nextConfig: NextConfig = {
  async headers() {
    return [{
      source: '/:path*',
      headers: [
        { key: 'X-Content-Type-Options', value: 'nosniff' },
        { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
        // The owner dashboard uses a same-origin frame for its mobile preview.
        { key: 'X-Frame-Options', value: 'SAMEORIGIN' },
        { key: 'Content-Security-Policy', value: "frame-ancestors 'self'; base-uri 'self'; object-src 'none'" },
      ],
    }];
  },
  outputFileTracingIncludes: {'/api/brand':['./brand-media/*']},
  turbopack: {
    root: path.resolve(__dirname),
  },
};

export default withWorkflow(nextConfig);
