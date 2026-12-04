import { build } from "esbuild";
import { globSync, rmSync } from "node:fs";
import path from "node:path";

const TEST_ROOT = "test/renderer";
const OUTPUT_DIRECTORY = "dist/test-renderer";
const VENDOR_IMPORT = /\/vendor\/(preact|marked|shiki)\.js$/;

// In the app the vendor files are bundled on their own; here they are bundled straight into each test.
const useVendorEntries = {
  name: "use-vendor-entries",
  setup(buildContext) {
    buildContext.onResolve({ filter: VENDOR_IMPORT }, (args) => ({
      path: path.resolve(args.resolveDir, args.path.replace(/\.js$/, ".entry.js")),
    }));
  },
};

// Output of removed tests would otherwise keep running.
rmSync(OUTPUT_DIRECTORY, { recursive: true, force: true });

await build({
  entryPoints: [...globSync(`${TEST_ROOT}/**/*.test.{ts,tsx}`), `${TEST_ROOT}/support/registerDom.ts`],
  outdir: OUTPUT_DIRECTORY,
  outbase: TEST_ROOT,
  outExtension: { ".js": ".mjs" },
  bundle: true,
  splitting: true,
  format: "esm",
  platform: "node",
  sourcemap: "inline",
  logLevel: "warning",
  external: ["@happy-dom/global-registrator"],
  plugins: [useVendorEntries],
});
