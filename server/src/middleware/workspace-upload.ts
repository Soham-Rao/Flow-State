import type { RequestHandler } from "express";
import multer from "multer";
import { getWorkspaceContext, runWithWorkspaceContext } from "../utils/workspace-context.js";

const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: 15 * 1024 * 1024 } });

// Multipart stream callbacks can run on the socket's async resource, outside
// requireWorkspace. Capture only the already-authorized request context.
function scoped(parser: RequestHandler): RequestHandler {
  return (req, res, next) => {
    const context = getWorkspaceContext();
    parser(req, res, error => runWithWorkspaceContext(context, () => next(error)));
  };
}

export const uploadFiles = scoped(upload.array("files", 10));
export const uploadVoice = scoped(upload.single("voice"));
export const postMedia = scoped(upload.fields([
  { name: "files", maxCount: 10 }, { name: "voice", maxCount: 1 }
]));
