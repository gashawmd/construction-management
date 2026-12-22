export type RequestContext = {
  userId: string;
  organizationId: string | null; // null only for the Platform Administrator
  roles: string[];
  permissions: Set<string>;
};

declare global {
  // eslint-disable-next-line @typescript-eslint/no-namespace
  namespace Express {
    interface Request {
      requestId: string;
      userId?: string;
      ctx?: RequestContext;
    }
  }
}
