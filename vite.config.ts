import { defineConfig, type Plugin } from "vite";
import vinext from "vinext";
import { cloudflare } from "@cloudflare/vite-plugin";
import { cdnAdapter } from "@vinext/cloudflare/cache/cdn-adapter";
import path from "node:path";

/**
 * App code imports the Prisma client from "@/generated/prisma/...".
 * tsconfig paths point that at the Node runtime (used by `next build`/`next dev`);
 * for the Cloudflare Worker build we must use the workerd (WASM) runtime instead.
 * This runs before vinext's own tsconfig-path resolution, which is why a plain
 * `resolve.alias` is not enough.
 */
function prismaWorkerdClient(): Plugin {
  const nodeDir = "/generated/prisma-node/";
  const workerdDir = "/generated/prisma-workerd/";
  return {
    name: "my-tv-list:prisma-workerd-client",
    enforce: "pre",
    async resolveId(source, importer, options) {
      // Let the normal pipeline (aliases, tsconfig paths) resolve the import,
      // then swap the Node client for the workerd one.
      const resolved = await this.resolve(source, importer, { ...options, skipSelf: true });
      if (!resolved) return null;
      const normalized = resolved.id.replace(/\\/g, "/");
      if (!normalized.includes(nodeDir)) return resolved;
      return { ...resolved, id: normalized.replace(nodeDir, workerdDir) };
    },
  };
}

export default defineConfig({
  plugins: [
    prismaWorkerdClient(),
    vinext({
      cache: { cdn: cdnAdapter() },
    }),
    cloudflare({
      viteEnvironment: {
        name: "rsc",
        childEnvironments: ["ssr"],
      },
    }),
  ],
  resolve: {
    alias: {
      sharp: path.resolve(process.cwd(), "empty-stub.js"),
    },
  },
});
