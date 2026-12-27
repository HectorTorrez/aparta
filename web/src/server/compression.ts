import { Readable } from "node:stream";
import type { ReadableStream as NodeReadableStream } from "node:stream/web";
import { constants, createGzip } from "node:zlib";

const COMPRESSIBLE = /^(text\/|application\/(json|x-ndjson|javascript))/i;
const GZIP_LEVEL = 5;

const acceptsGzip = (accepted: string | null) =>
  (accepted ?? "").split(",").some((entry) => {
    const [name, ...params] = entry.trim().toLowerCase().split(";");
    return name === "gzip" && !params.some((item) => /^\s*q=0(\.0+)?$/.test(item));
  });

export function compressResponse(request: Request, response: Response): Response {
  const { headers, body, status, statusText } = response;
  if (
    !body ||
    request.method === "HEAD" ||
    headers.has("Content-Encoding") ||
    !COMPRESSIBLE.test(headers.get("Content-Type") ?? "") ||
    !acceptsGzip(request.headers.get("Accept-Encoding"))
  )
    return response;
  const source = Readable.fromWeb(body as NodeReadableStream);
  const gzip = createGzip({
    level: GZIP_LEVEL,
    flush: constants.Z_SYNC_FLUSH,
  });
  source.on("error", (cause) => gzip.destroy(cause));
  gzip.on("close", () => source.destroy());
  const compressed = new Headers(headers);
  compressed.set("Content-Encoding", "gzip");
  compressed.append("Vary", "Accept-Encoding");
  compressed.delete("Content-Length");
  return new Response(
    Readable.toWeb(source.pipe(gzip)) as unknown as ReadableStream,
    { status, statusText, headers: compressed },
  );
}
