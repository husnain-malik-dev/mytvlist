export default function unsupportedNativeModule() {
  throw new Error("This native module is not available in the Cloudflare Workers runtime");
}
