import express, { type RequestHandler } from "express";
import request from "supertest";
import { expect, it, vi } from "vitest";
import { threadsRouter } from "../src/modules/threads/threads.route.js";
import { requireWorkspace } from "../src/middleware/require-workspace.js";
import { requireAuth } from "../src/middleware/require-auth.js";
import { boardsAttachmentsRouter } from "../src/modules/boards/boards.routes.attachments.js";
import { getWorkspaceContext } from "../src/utils/workspace-context.js";

vi.mock("../src/middleware/require-auth.js", () => ({
  requireAuth: ((req, _res, next) => {
    Object.assign(req, { auth: { userId: "tester" } });
    next();
  }) satisfies RequestHandler
}));
vi.mock("../src/modules/workspaces/workspaces.service.js", () => ({
  resolveWorkspaceForUser: async (_user: string, id: string) => ({ id: "resolved-" + id })
}));
vi.mock("../src/modules/threads/threads.service.js", () => ({
  createThreadMessage: () => getWorkspaceContext(),
  createThreadReply: () => getWorkspaceContext()
}));
vi.mock("../src/modules/boards/boards.service.lookups.js", () => ({
  getCardBoardContext: () => ({boardId:"board"})
}));
vi.mock("../src/utils/access-control.js", () => ({assertBoardPermission: vi.fn()}));
vi.mock("../src/modules/boards/boards.service.js", () => ({
  createAttachments: () => getWorkspaceContext()
}));
const app = express();
app.use("/threads",threadsRouter);
app.use("/boards",requireAuth,requireWorkspace,boardsAttachmentsRouter);

it("preserves each resolved workspace across concurrent multipart streams", async () => {
  const paths = ["/threads/conversations/c/messages", "/threads/messages/m/replies", "/boards/cards/c/attachments"];
  await Promise.all(paths.flatMap(path => ["files", "voice"].map(async field => {
    if (path.startsWith("/boards") && field === "voice") return;
    const id = path + field;
    const res = await request(app).post(path).set("X-Workspace-Id",id)
      .field("payload", '{"body":""}').field("durationSec","3")
      .attach(field, Buffer.alloc(256 * 1024), field === "voice"
        ? {filename:"note.webm",contentType:"audio/webm"} : "report.txt");
    expect(res.status).toBe(201);
    expect(res.body.data).toEqual({workspaceId:"resolved-" + id,userId:"tester"});
  })));
});
