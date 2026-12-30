import { handleAiRequest } from "@/lib/ai/connection";

/** For AI apps that can send a key in a header, such as Claude. */
const handle = (request: Request) => handleAiRequest(request);

export { handle as DELETE, handle as GET, handle as POST };
