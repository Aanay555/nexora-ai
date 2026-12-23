import { withWorkflow } from "workflow/next";
import type { NextConfig } from 'next';
import path from 'path';

const nextConfig: NextConfig = {
  outputFileTracingIncludes: {'/api/brand':['./brand-media/*']},
  turbopack: {
    root: path.resolve(__dirname),
  },
};

export default withWorkflow(nextConfig);
