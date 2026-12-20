import type { IncomingMessage, ServerResponse } from "node:http";

declare module "helmet" {
  interface HelmetOptions {
    contentSecurityPolicy?: boolean | Record<string, unknown>;
    crossOriginEmbedderPolicy?: boolean | Record<string, unknown>;
    crossOriginOpenerPolicy?: boolean | Record<string, unknown>;
    crossOriginResourcePolicy?: boolean | Record<string, unknown>;
    originAgentCluster?: boolean;
    referrerPolicy?: boolean | Record<string, unknown>;
    strictTransportSecurity?: boolean | Record<string, unknown>;
    xContentTypeOptions?: boolean;
    xDnsPrefetchControl?: boolean | Record<string, unknown>;
    xDownloadOptions?: boolean;
    xFrameOptions?: boolean | Record<string, unknown>;
    xPermittedCrossDomainPolicies?: boolean | Record<string, unknown>;
    xPoweredBy?: boolean;
    xXssProtection?: boolean;
  }

  const helmet: (
    options?: Readonly<HelmetOptions>
  ) => (
    req: IncomingMessage,
    res: ServerResponse,
    next: (err?: unknown) => void
  ) => void;

  export default helmet;
}
