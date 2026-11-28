const API = process.env.DEMO_API || "http://127.0.0.1:8090";

export default {
  agentRules: false,
  async rewrites() {
    return [{ source: "/demo/:path*", destination: `${API}/demo/:path*` }];
  },
  // forgetting and replies can take two model calls
  experimental: { proxyTimeout: 90000 },
};
