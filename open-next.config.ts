import { defineCloudflareConfig } from "@opennextjs/cloudflare";

// Every page is built on request, so no page cache is set up.
export default defineCloudflareConfig();
