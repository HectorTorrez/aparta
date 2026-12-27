import {
  createCsrfMiddleware,
  createMiddleware,
  createStart,
} from "@tanstack/react-start";
import { setResponseHeader } from "@tanstack/react-start/server";
import { compressResponse } from "@/server/compression";
import { contentSecurityPolicy } from "@/server/securityHeaders";

const sameOriginOnly = createCsrfMiddleware({
  filter: ({ handlerType }) => handlerType === "serverFn",
});

const compression = createMiddleware().server(async ({ next, request }) => {
  const result = await next();
  return { ...result, response: compressResponse(request, result.response) };
});

const securityHeaders = createMiddleware().server(({ next, handlerType }) => {
  const nonce = import.meta.env.PROD ? crypto.randomUUID() : undefined;
  if (nonce)
    setResponseHeader("Content-Security-Policy", contentSecurityPolicy(nonce));
  setResponseHeader(
    "Cache-Control",
    handlerType === "serverFn" ? "private, no-store" : "private, no-cache",
  );
  return next({ context: { nonce } });
});

export const startInstance = createStart(() => ({
  requestMiddleware: [sameOriginOnly, compression, securityHeaders],
}));
