import serverless from "serverless-http";
import { app } from "../../src/server";

const serverlessHandler = serverless(app);

function normalizeApiPath(rawPath: string): string {
  if (!rawPath) return "/api";
  let cleaned = rawPath.replace(/^\/\.netlify\/functions\/api/, "");
  if (!cleaned.startsWith("/")) cleaned = "/" + cleaned;
  if (!cleaned.startsWith("/api/") && cleaned !== "/api") {
    cleaned = "/api" + cleaned;
  }
  return cleaned;
}

export const handler = async (event: any, context: any) => {
  if (event.path) {
    event.path = normalizeApiPath(event.path);
  }
  if (event.rawPath) {
    event.rawPath = normalizeApiPath(event.rawPath);
  }
  if (event.rawUrl) {
    try {
      const u = new URL(event.rawUrl);
      u.pathname = normalizeApiPath(u.pathname);
      event.rawUrl = u.toString();
    } catch {}
  }
  return serverlessHandler(event, context);
};