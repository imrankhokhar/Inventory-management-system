import { handleAiRequest } from "@/lib/ai/connection";

/** For AI apps that only accept a link, such as ChatGPT. */
async function handle(request: Request, { params }: { params: Promise<{ key: string }> }) {
  return handleAiRequest(request, (await params).key);
}

export { handle as DELETE, handle as GET, handle as POST };
