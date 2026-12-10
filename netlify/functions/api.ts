import serverless from "serverless-http";
import { app } from "../../src/server";

const serverlessHandler = serverless(app);

export const handler = async (event: any, context: any) => {
  if (event.path && event.path.startsWith("/.netlify/functions/api")) {
    event.path = event.path.replace("/.netlify/functions/api", "/api") || "/api";
  }
  if (event.rawUrl && event.rawUrl.includes("/.netlify/functions/api")) {
    event.rawUrl = event.rawUrl.replace("/.netlify/functions/api", "/api");
  }
  return serverlessHandler(event, context);
};