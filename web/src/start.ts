import {
  createCsrfMiddleware,
  createMiddleware,
  createStart,
} from "@tanstack/react-start";
import { setResponseHeader } from "@tanstack/react-start/server";

const sameOriginOnly = createCsrfMiddleware({
  filter: ({ handlerType }) => handlerType === "serverFn",
});

const securityHeaders = createMiddleware().server(({ next, handlerType }) => {
  setResponseHeader("X-Content-Type-Options", "nosniff");
  setResponseHeader("X-Frame-Options", "DENY");
  setResponseHeader("Referrer-Policy", "strict-origin-when-cross-origin");
  if (handlerType === "serverFn")
    setResponseHeader("Cache-Control", "private, no-store");
  return next();
});

export const startInstance = createStart(() => ({
  requestMiddleware: [sameOriginOnly, securityHeaders],
}));
