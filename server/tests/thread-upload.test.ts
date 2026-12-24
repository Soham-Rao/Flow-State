import { describe, expect, it, vi } from "vitest";
import express from "express";
import multer from "multer";
import request from "supertest";
import { parseThreadPost, withThreadUpload } from "../src/modules/threads/threads.upload.js";
import { createThreadMessageSchema, createThreadReplySchema } from "../src/modules/threads/threads.schema.js";

const cleanup = vi.hoisted(() => vi.fn().mockResolvedValue(undefined));
vi.mock("node:fs/promises", () => ({ default: { unlink: cleanup } }));
vi.mock("../src/db/connection.js", () => ({
  db: { transaction: (save: (tx: object) => Promise<unknown>) => save({}) }
}));

describe("thread media", () => {
  const app = express();
  app.post("/", multer().fields([{name:"files"}, {name:"voice"}]), (req,res) => {
    try {
      const { input, upload } = parseThreadPost(req);
      const message = createThreadMessageSchema.parse(input);
      const reply = createThreadReplySchema.parse(input);
      res.json({ message, reply, count: upload?.files.length, duration: upload?.durationSec });
    } catch {
      res.sendStatus(400);
    }
  });

  it("accepts file-only posts and derives flags from actual files", async () => {
    const result = await request(app).post("/").field("payload", '{"body":""}')
      .attach("files", Buffer.from("sample"), "sample.txt").expect(200);
    expect(result.body.count).toBe(1);
    expect(result.body.message.hasAttachments).toBe(true);
    expect(result.body.reply.hasAttachments).toBe(true);
  });

  it("accepts voice frames with duration and rejects empty multipart posts", async () => {
    const result = await request(app).post("/").field("payload", '{"body":""}').field("durationSec", "7")
      .attach("voice", Buffer.from("fixture"), {filename:"note.webm",contentType:"audio/webm"}).expect(200);
    expect(result.body.duration).toBe(7);
    expect(result.body.reply.hasVoiceNote).toBe(true);
    await request(app).post("/").field("payload", '{"body":"","hasVoiceNote":true}').expect(400);
  });

  it("propagates a failed transaction and cleans up only files created for the post", async () => {
    await expect(withThreadUpload(async (_, paths) => {
      paths.push("test-upload");
      throw new Error("write failed");
    })).rejects.toThrow("write failed");
    expect(cleanup).toHaveBeenCalledTimes(1);
    expect(cleanup).toHaveBeenCalledWith("test-upload");
  });
});
