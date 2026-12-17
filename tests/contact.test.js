
import test from "node:test";
import assert from "node:assert/strict";
import request from "supertest";
import { randomUUID } from "node:crypto";

import app from "../src/app.js";
import prisma from "../src/config/database.js";

test("Contacts API tests", async (t) => {
  const email = `contacts-${randomUUID()}@example.com`;
  const password = "TestPassword123";

  let userId;
  let token;
  let contactId;

  try {
    // Register test user
    const register = await request(app)
      .post("/api/auth/register")
      .send({
        fullName: "Contacts Test User",
        email,
        password,
      });

    assert.equal(register.status, 201);

    userId = register.body.data.user.id;
    token = register.body.data.token;

    // Create Contact
    await t.test("Create contact", async () => {
      const response = await request(app)
        .post("/api/contacts")
        .set("Authorization", `Bearer ${token}`)
        .send({
          fullName: "Ahmed Test",
          phone: "0551234567",
          email: "ahmed@example.com",
          notes: "Automated test contact",
        });

      assert.equal(response.status, 201);
      assert.equal(response.body.success, true);
      assert.equal(response.body.contact.fullName, "Ahmed Test");

      contactId = response.body.contact.id;
      assert.ok(contactId);
    });

    // Get all contacts
    await t.test("Get all contacts", async () => {
      const response = await request(app)
        .get("/api/contacts")
        .set("Authorization", `Bearer ${token}`);

      assert.equal(response.status, 200);
      assert.equal(response.body.success, true);
      assert.ok(Array.isArray(response.body.contacts));

      assert.ok(
        response.body.contacts.some(
          (contact) => contact.id === contactId
        )
      );
    });

    // Get contact by ID
    await t.test("Get contact by ID", async () => {
      const response = await request(app)
        .get(`/api/contacts/${contactId}`)
        .set("Authorization", `Bearer ${token}`);

      assert.equal(response.status, 200);
      assert.equal(response.body.success, true);
      assert.equal(response.body.contact.id, contactId);
    });

    // Update contact
    await t.test("Update contact", async () => {
      const response = await request(app)
        .patch(`/api/contacts/${contactId}`)
        .set("Authorization", `Bearer ${token}`)
        .send({
          fullName: "Ahmed Updated",
        });

      assert.equal(response.status, 200);
      assert.equal(response.body.success, true);
      assert.equal(response.body.contact.fullName, "Ahmed Updated");
    });

    // Reject invalid contact data
    await t.test("Reject invalid contact data", async () => {
      const response = await request(app)
        .post("/api/contacts")
        .set("Authorization", `Bearer ${token}`)
        .send({
          fullName: "A",
          email: "invalid-email",
        });

      assert.equal(response.status, 400);
      assert.equal(response.body.success, false);
    });

    // Reject invalid UUID
    await t.test("Reject invalid contact ID", async () => {
      const response = await request(app)
        .get("/api/contacts/invalid-id")
        .set("Authorization", `Bearer ${token}`);

      assert.equal(response.status, 400);
      assert.equal(response.body.success, false);
    });

    // Archive contact
    await t.test("Archive contact", async () => {
      const response = await request(app)
        .delete(`/api/contacts/${contactId}`)
        .set("Authorization", `Bearer ${token}`);

      assert.equal(response.status, 200);
      assert.equal(response.body.success, true);
    });

    // Verify archived contact is hidden
    await t.test("Archived contact should not appear in list", async () => {
      const response = await request(app)
        .get("/api/contacts")
        .set("Authorization", `Bearer ${token}`);

      assert.equal(response.status, 200);
      assert.equal(response.body.success, true);
      assert.ok(Array.isArray(response.body.contacts));

      assert.equal(
        response.body.contacts.some(
          (contact) => contact.id === contactId
        ),
        false
      );
    });

    // Verify archived contact cannot be retrieved
    await t.test("Archived contact should return 404", async () => {
      const response = await request(app)
        .get(`/api/contacts/${contactId}`)
        .set("Authorization", `Bearer ${token}`);

      assert.equal(response.status, 404);
      assert.equal(response.body.success, false);
    });

    // Verify audit logs
    await t.test("Contact operations should create audit logs", async () => {
      const logs = await prisma.auditLog.findMany({
        where: {
          userId,
          entityType: "CONTACT",
          entityId: contactId,
        },
      });

      const actions = logs.map((log) => log.action);

      assert.ok(actions.includes("CREATE"));
      assert.ok(actions.includes("UPDATE"));
      assert.ok(actions.includes("ARCHIVE"));
    });

  } finally {
    // Cleanup test data
    if (userId) {
      await prisma.auditLog.deleteMany({
        where: { userId },
      });

      await prisma.contact.deleteMany({
        where: { ownerId: userId },
      });

      await prisma.userSettings.deleteMany({
        where: { userId },
      });

      await prisma.user.deleteMany({
        where: { id: userId },
      });
    }
  }
});
