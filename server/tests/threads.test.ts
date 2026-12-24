import request from "supertest";
import type { Pool, RowDataPacket } from "mysql2/promise";

const testDbUrl = "mysql://root:root@localhost:3306/flowstate_test";

let app: import("express").Express;
let initializeDatabase: () => Promise<void>;
let clearDatabaseForTests: () => Promise<void>;
let closePool: () => Promise<void>;
let pool: Pool;

beforeAll(async () => {
  process.env.NODE_ENV = "test";
  process.env.MYSQL_URL = testDbUrl;
  process.env.JWT_SECRET = "test-secret-123456";
  process.env.JWT_EXPIRES_IN = "1h";
  process.env.CLIENT_ORIGIN = "http://localhost:5173";
  process.env.FLOWSTATE_DM_ENCRYPTION_KEY = "0123456789abcdef0123456789abcdef0123456789abcdef0123456789abcdef";

  const appModule = await import("../src/app.js");
  const dbInitModule = await import("../src/db/init.js");
  const dbModule = await import("../src/db/connection.js");

  app = appModule.app;
  initializeDatabase = dbInitModule.initializeDatabase;
  clearDatabaseForTests = dbInitModule.clearDatabaseForTests;
  closePool = dbModule.closePool;
  pool = dbModule.pool;

  await initializeDatabase();
});

beforeEach(async () => {
  await clearDatabaseForTests();
});

async function registerUser(name: string, email: string): Promise<{ token: string; id: string }> {
  const response = await request(app).post("/api/auth/register").send({
    name,
    email,
    password: "password123",
      acceptedLegalTerms: true
  });

  return { token: response.body.data.token as string, id: response.body.data.user.id as string };
}

async function assignSystemRole(userId: string, roleName: "Member" | "Guest" | "Admin"): Promise<void> {
  const [rows] = await pool.query<Array<RowDataPacket & { id: string; workspaceId: string }>>(
    `SELECT r.id, r.workspace_id AS workspaceId
       FROM roles r
       INNER JOIN workspace_memberships wm ON wm.workspace_id = r.workspace_id
      WHERE r.name = ? AND wm.user_id = ?
      LIMIT 1`,
    [roleName, userId]
  );
  const role = rows[0];
  if (!role) {
    throw new Error(`Role ${roleName} not found`);
  }
  await pool.query(
    "INSERT IGNORE INTO user_roles (workspace_id, user_id, role_id, created_at) VALUES (?, ?, ?, NOW(3))",
    [role.workspaceId, userId, role.id]
  );
  await pool.query(
    "UPDATE workspace_memberships SET role = ?, updated_at = NOW(3) WHERE workspace_id = ? AND user_id = ?",
    [roleName.toLowerCase(), role.workspaceId, userId]
  );
}

describe("Threads API", () => {
  it("creates encrypted DM messages and replies", async () => {
    const admin = await registerUser("Admin", "admin@example.com");
    const member = await registerUser("Member", "member@example.com");
    await assignSystemRole(member.id, "Member");

    const conversationResponse = await request(app)
      .post(`/api/threads/dms/${member.id}`)
      .set("Authorization", `Bearer ${admin.token}`);

    expect(conversationResponse.status).toBe(201);
    const conversationId = conversationResponse.body.data.id as string;

    const conversationsResponse = await request(app)
      .get("/api/threads/dms")
      .set("Authorization", `Bearer ${admin.token}`);

    expect(conversationsResponse.status).toBe(200);
    expect(conversationsResponse.body.data).toEqual(expect.arrayContaining([
      expect.objectContaining({
        id: conversationId,
        otherUser: expect.objectContaining({ id: member.id, role: "member" })
      })
    ]));

    const messageResponse = await request(app)
      .post(`/api/threads/conversations/${conversationId}/messages`)
      .set("Authorization", `Bearer ${admin.token}`)
      .send({
        body: "Hello there",
        mentions: [member.id]
      });

    expect(messageResponse.status).toBe(201);
    expect(messageResponse.body.data.body).toBe("Hello there");

    const messageId = messageResponse.body.data.id as string;
    const [rows] = await pool.query<Array<RowDataPacket & { body: string | null; body_encrypted: string | null }>>(
      "SELECT body, body_encrypted FROM thread_messages WHERE id = ?",
      [messageId]
    );
    const row = rows[0];

    expect(row.body).toBeNull();
    expect(row.body_encrypted).toBeTruthy();

    const replyResponse = await request(app)
      .post(`/api/threads/messages/${messageId}/replies`)
      .set("Authorization", `Bearer ${member.token}`)
      .send({
        body: "Replying",
        mentions: [admin.id]
      });

    expect(replyResponse.status).toBe(201);

    const repliesResponse = await request(app)
      .get(`/api/threads/messages/${messageId}/replies`)
      .set("Authorization", `Bearer ${admin.token}`);

    expect(repliesResponse.status).toBe(200);
    expect(repliesResponse.body.data.length).toBe(1);
  });

  it("returns reply context when replying to another reply", async () => {
    const admin = await registerUser("Admin", "admin@example.com");
    const member = await registerUser("Member", "member@example.com");
    await assignSystemRole(member.id, "Member");

    const conversationResponse = await request(app)
      .post(`/api/threads/dms/${member.id}`)
      .set("Authorization", `Bearer ${admin.token}`);

    const conversationId = conversationResponse.body.data.id as string;

    const messageResponse = await request(app)
      .post(`/api/threads/conversations/${conversationId}/messages`)
      .set("Authorization", `Bearer ${admin.token}`)
      .send({
        body: "Parent message",
        mentions: []
      });

    const messageId = messageResponse.body.data.id as string;

    const firstReplyResponse = await request(app)
      .post(`/api/threads/messages/${messageId}/replies`)
      .set("Authorization", `Bearer ${admin.token}`)
      .send({
        body: "First reply",
        mentions: []
      });

    expect(firstReplyResponse.status).toBe(201);
    const firstReplyId = firstReplyResponse.body.data.id as string;

    const secondReplyResponse = await request(app)
      .post(`/api/threads/messages/${messageId}/replies`)
      .set("Authorization", `Bearer ${member.token}`)
      .send({
        body: "Replying to the first reply",
        mentions: [],
        replyToReplyId: firstReplyId
      });

    expect(secondReplyResponse.status).toBe(201);
    expect(secondReplyResponse.body.data.replyToReplyId).toBe(firstReplyId);
    expect(secondReplyResponse.body.data.replyContext).toMatchObject({
      id: firstReplyId,
      kind: "reply",
      author: { id: admin.id },
      body: "First reply"
    });

    const repliesResponse = await request(app)
      .get(`/api/threads/messages/${messageId}/replies`)
      .set("Authorization", `Bearer ${admin.token}`);

    expect(repliesResponse.status).toBe(200);
    const nestedReply = (repliesResponse.body.data as Array<{ id: string; replyToReplyId: string | null; replyContext: { id: string; kind: string; body: string | null } | null }>).find(
      (reply) => reply.id === secondReplyResponse.body.data.id
    );

    expect(nestedReply?.replyToReplyId).toBe(firstReplyId);
    expect(nestedReply?.replyContext).toMatchObject({
      id: firstReplyId,
      kind: "reply",
      body: "First reply"
    });
  });

  it("tracks unread mentions across threads and comments", async () => {
    const admin = await registerUser("Admin", "admin@example.com");
    const member = await registerUser("Member", "member@example.com");
    await assignSystemRole(member.id, "Member");

    const conversationResponse = await request(app)
      .post(`/api/threads/dms/${member.id}`)
      .set("Authorization", `Bearer ${admin.token}`);

    const conversationId = conversationResponse.body.data.id as string;

    await request(app)
      .post(`/api/threads/conversations/${conversationId}/messages`)
      .set("Authorization", `Bearer ${admin.token}`)
      .send({
        body: "Hey @member",
        mentions: [member.id]
      });

    const boardResponse = await request(app)
      .post("/api/boards")
      .set("Authorization", `Bearer ${admin.token}`)
      .send({
        name: "Team Board"
      });

    const boardId = boardResponse.body.data.id as string;
    const commentResponse = await request(app)
      .post(`/api/boards/${boardId}/comments`)
      .set("Authorization", `Bearer ${admin.token}`)
      .send({
        body: "Heads up @member",
        mentions: [member.id]
      });

    const commentId = commentResponse.body.data.id as string;

    const unreadResponse = await request(app)
      .get("/api/mentions/unread")
      .set("Authorization", `Bearer ${member.token}`);

    expect(unreadResponse.status).toBe(200);
    expect(unreadResponse.body.data.threads).toBe(1);
    expect(unreadResponse.body.data.comments).toBe(1);
    expect(unreadResponse.body.data.total).toBe(2);

    await request(app)
      .post("/api/mentions/threads/seen")
      .set("Authorization", `Bearer ${member.token}`)
      .send({
        conversationId
      });

    await request(app)
      .post("/api/mentions/comments/seen")
      .set("Authorization", `Bearer ${member.token}`)
      .send({
        commentIds: [commentId]
      });

    const clearedResponse = await request(app)
      .get("/api/mentions/unread")
      .set("Authorization", `Bearer ${member.token}`);

    expect(clearedResponse.status).toBe(200);
    expect(clearedResponse.body.data.total).toBe(0);
  });

  it("edits a DM message within 15 minutes", async () => {
    const admin = await registerUser("Admin", "admin@example.com");
    const member = await registerUser("Member", "member@example.com");
    await assignSystemRole(member.id, "Member");

    const conversationResponse = await request(app)
      .post(`/api/threads/dms/${member.id}`)
      .set("Authorization", `Bearer ${admin.token}`);

    const conversationId = conversationResponse.body.data.id as string;

    const messageResponse = await request(app)
      .post(`/api/threads/conversations/${conversationId}/messages`)
      .set("Authorization", `Bearer ${admin.token}`)
      .send({
        body: "Original message",
        mentions: []
      });

    const messageId = messageResponse.body.data.id as string;

    const editResponse = await request(app)
      .patch(`/api/threads/messages/${messageId}`)
      .set("Authorization", `Bearer ${admin.token}`)
      .send({
        body: "Updated message"
      });

    expect(editResponse.status).toBe(200);
    expect(editResponse.body.data.body).toBe("Updated message");

    const [rows] = await pool.query<Array<RowDataPacket & { body: string | null; body_encrypted: string | null }>>(
      "SELECT body, body_encrypted FROM thread_messages WHERE id = ?",
      [messageId]
    );
    const row = rows[0];

    expect(row.body).toBeNull();
    expect(row.body_encrypted).toBeTruthy();
  });

  it("allows channel overrides for users without global permission", async () => {
    const admin = await registerUser("Admin", "admin@example.com");
    const guest = await registerUser("Guest", "guest@example.com");
    const outsider = await registerUser("Outsider", "outsider@example.com");

    const [guestRoles] = await pool.query<Array<RowDataPacket & { id: string }>>("SELECT id FROM roles WHERE name = ?", ["Guest"]);
    const guestRole = guestRoles[0];
    if (guestRole) {
      await pool.query(
        "DELETE FROM role_permissions WHERE role_id = ? AND permission IN (?, ?)",
        [guestRole.id, "channel_read", "channel_write"]
      );
    }

    const createResponse = await request(app)
      .post("/api/threads/channels")
      .set("Authorization", `Bearer ${admin.token}`)
      .send({
        name: "Ops",
        members: [
          {
            userId: guest.id,
            overrides: [
              { permission: "channel_read", access: "allow" },
              { permission: "channel_write", access: "allow" }
            ]
          }
        ]
      });

    expect(createResponse.status).toBe(201);
    const conversationId = createResponse.body.data.id as string;

    const listResponse = await request(app)
      .get("/api/threads/channels")
      .set("Authorization", `Bearer ${guest.token}`);

    expect(listResponse.status).toBe(200);
    const channelIds = (listResponse.body.data as Array<{ id: string }>).map((row) => row.id);
    expect(channelIds).toContain(conversationId);

    // Opening a channel also requests its workspace-scoped member list.
    const members = await request(app)
      .get(`/api/threads/channels/${conversationId}/members`)
      .set("Authorization", `Bearer ${guest.token}`);
    expect(members.status).toBe(200);
    expect(members.body.data).toContainEqual(expect.objectContaining({
      user: expect.objectContaining({ id: guest.id, role: expect.any(String) })
    }));

    const postResponse = await request(app)
      .post(`/api/threads/conversations/${conversationId}/messages`)
      .set("Authorization", `Bearer ${guest.token}`)
      .send({
        body: "Hello channel",
        mentions: []
      });

    expect(postResponse.status).toBe(201);
    const messageId = postResponse.body.data.id as string;

    const reactionResponse = await request(app)
      .post(`/api/threads/messages/${messageId}/reactions`)
      .set("Authorization", `Bearer ${guest.token}`)
      .send({ emoji: "ok" });

    expect(reactionResponse.status).toBe(201);

    const attachmentResponse = await request(app)
      .post(`/api/threads/messages/${messageId}/attachments`)
      .set("Authorization", `Bearer ${guest.token}`)
      .attach("files", Buffer.from("hello"), "hello.txt");

    expect(attachmentResponse.status).toBe(201);
    const attachmentId = attachmentResponse.body.data[0].id as string;

    const downloadResponse = await request(app)
      .get(`/api/threads/attachments/${attachmentId}/download`)
      .set("Authorization", `Bearer ${guest.token}`);

    expect(downloadResponse.status).toBe(200);

    const outsiderDownloadResponse = await request(app)
      .get(`/api/threads/attachments/${attachmentId}/download`)
      .set("Authorization", `Bearer ${outsider.token}`);

    expect(outsiderDownloadResponse.status).toBe(403);

    await request(app)
      .patch(`/api/threads/channels/${conversationId}/members/${guest.id}/overrides`)
      .set("Authorization", `Bearer ${admin.token}`)
      .send({
        overrides: [{ permission: "channel_read", access: "allow" }]
      });

    const blockedResponse = await request(app)
      .post(`/api/threads/conversations/${conversationId}/messages`)
      .set("Authorization", `Bearer ${guest.token}`)
      .send({
        body: "Should fail",
        mentions: []
      });

    expect(blockedResponse.status).toBe(403);

    const blockedReactionResponse = await request(app)
      .post(`/api/threads/messages/${messageId}/reactions`)
      .set("Authorization", `Bearer ${guest.token}`)
      .send({ emoji: "party" });

    expect(blockedReactionResponse.status).toBe(403);
  });

  it("allows guests to discover and DM admins only", async () => {
    const admin = await registerUser("Admin", "admin@example.com");
    const guest = await registerUser("Guest", "guest@example.com");
    const member = await registerUser("Member", "member@example.com");
    await assignSystemRole(member.id, "Member");

    const usersResponse = await request(app)
      .get("/api/threads/dms/users")
      .set("Authorization", `Bearer ${guest.token}`);

    expect(usersResponse.status).toBe(200);
    const dmUserIds = (usersResponse.body.data as Array<{ id: string }>).map((row) => row.id);
    expect(dmUserIds).toContain(admin.id);
    expect(dmUserIds).not.toContain(member.id);

    const adminDmResponse = await request(app)
      .post(`/api/threads/dms/${admin.id}`)
      .set("Authorization", `Bearer ${guest.token}`);

    expect(adminDmResponse.status).toBe(201);
    const conversationId = adminDmResponse.body.data.id as string;

    const messageResponse = await request(app)
      .post(`/api/threads/conversations/${conversationId}/messages`)
      .set("Authorization", `Bearer ${guest.token}`)
      .send({
        body: "Hello admin",
        mentions: []
      });

    expect(messageResponse.status).toBe(201);

    const blockedMemberDmResponse = await request(app)
      .post(`/api/threads/dms/${member.id}`)
      .set("Authorization", `Bearer ${guest.token}`);

    expect(blockedMemberDmResponse.status).toBe(403);
  });

  it("requires delete_threads permission for delete-for-all", async () => {
    const admin = await registerUser("Admin", "admin@example.com");
    const member = await registerUser("Member", "member@example.com");
    await assignSystemRole(member.id, "Member");

    const [memberRoles] = await pool.query<Array<RowDataPacket & { id: string }>>("SELECT id FROM roles WHERE name = ?", ["Member"]);
    const memberRole = memberRoles[0];
    if (memberRole) {
      await pool.query(
        "DELETE FROM role_permissions WHERE role_id = ? AND permission = ?",
        [memberRole.id, "delete_threads"]
      );
    }

    const conversationResponse = await request(app)
      .post(`/api/threads/dms/${admin.id}`)
      .set("Authorization", `Bearer ${member.token}`);

    const conversationId = conversationResponse.body.data.id as string;

    const messageResponse = await request(app)
      .post(`/api/threads/conversations/${conversationId}/messages`)
      .set("Authorization", `Bearer ${member.token}`)
      .send({
        body: "Should not delete for all",
        mentions: []
      });

    const messageId = messageResponse.body.data.id as string;

    const deleteResponse = await request(app)
      .delete(`/api/threads/messages/${messageId}`)
      .set("Authorization", `Bearer ${member.token}`)
      .send({
        scope: "all"
      });

    expect(deleteResponse.status).toBe(403);
  });

  it("blocks delete-for-all after the other member has seen the message", async () => {
    const admin = await registerUser("Admin", "admin@example.com");
    const member = await registerUser("Member", "member@example.com");
    await assignSystemRole(member.id, "Member");

    const conversationResponse = await request(app)
      .post(`/api/threads/dms/${member.id}`)
      .set("Authorization", `Bearer ${admin.token}`);

    const conversationId = conversationResponse.body.data.id as string;

    const messageResponse = await request(app)
      .post(`/api/threads/conversations/${conversationId}/messages`)
      .set("Authorization", `Bearer ${admin.token}`)
      .send({
        body: "Delete me",
        mentions: []
      });

    const messageId = messageResponse.body.data.id as string;

    await pool.query(
      "UPDATE thread_members SET last_read_at = ? WHERE conversation_id = ? AND user_id = ?",
      [new Date(), conversationId, member.id]
    );

    const deleteResponse = await request(app)
      .delete(`/api/threads/messages/${messageId}`)
      .set("Authorization", `Bearer ${admin.token}`)
      .send({
        scope: "all"
      });

    expect(deleteResponse.status).toBe(400);
  });
});

afterAll(async () => {
  await clearDatabaseForTests();
  await closePool();
});
