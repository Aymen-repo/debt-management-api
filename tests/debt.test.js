
import test from "node:test";
import assert from "node:assert/strict";
import request from "supertest";
import { randomUUID } from "node:crypto";

import app from "../src/app.js";
import prisma from "../src/config/database.js";

test("Debts API tests", async (t) => {
  const email = `debts-${randomUUID()}@example.com`;
  const password = "TestPassword123";

  let userId;
  let token;
  let contactId;
  let debtId;
  let repaymentId;

  try {
    // Register test user
    const register = await request(app)
      .post("/api/auth/register")
      .send({
        fullName: "Debts Test User",
        email,
        password,
      });

    assert.equal(register.status, 201);

    userId = register.body.data.user.id;
    token = register.body.data.token;

    // Create test contact
    const contact = await request(app)
      .post("/api/contacts")
      .set("Authorization", `Bearer ${token}`)
      .send({
        fullName: "Debt Test Contact",
        phone: "0551234567",
      });

    assert.equal(contact.status, 201);
    contactId = contact.body.contact.id;

    // Create debt
    await t.test("Create LENT debt", async () => {
      const response = await request(app)
        .post("/api/debts")
        .set("Authorization", `Bearer ${token}`)
        .send({
          contactId,
          type: "LENT",
          amount: "12000",
          transactionDate: "2026-12-15",
          expectedSettlementDate: "2027-01-15",
          description: "Automated debt test",
        });

      assert.equal(response.status, 201);
      assert.equal(response.body.success, true);
      assert.equal(response.body.data.type, "LENT");
      assert.equal(String(response.body.data.amount), "12000");

      debtId = response.body.data.id;
      assert.ok(debtId);
    });

    // Create BORROWED debt
    await t.test("Create BORROWED debt", async () => {
      const response = await request(app)
        .post("/api/debts")
        .set("Authorization", `Bearer ${token}`)
        .send({
          contactId,
          type: "BORROWED",
          amount: "3000",
          description: "Borrowed debt test",
        });

      assert.equal(response.status, 201);
      assert.equal(response.body.success, true);
      assert.equal(response.body.data.type, "BORROWED");
    });

    // Get all debts
    await t.test("Get all debts", async () => {
      const response = await request(app)
        .get("/api/debts")
        .set("Authorization", `Bearer ${token}`);

      assert.equal(response.status, 200);
      assert.equal(response.body.success, true);
      assert.ok(Array.isArray(response.body.data));

      assert.ok(
        response.body.data.some((debt) => debt.id === debtId)
      );
    });

    // Get debt by ID
    await t.test("Get debt by ID", async () => {
      const response = await request(app)
        .get(`/api/debts/${debtId}`)
        .set("Authorization", `Bearer ${token}`);

      assert.equal(response.status, 200);
      assert.equal(response.body.success, true);
      assert.equal(response.body.data.id, debtId);
      assert.ok(response.body.data.contact);
    });

    // Update debt
    await t.test("Update debt", async () => {
      const response = await request(app)
        .patch(`/api/debts/${debtId}`)
        .set("Authorization", `Bearer ${token}`)
        .send({
          amount: "15000",
          description: "Updated debt description",
        });

      assert.equal(response.status, 200);
      assert.equal(response.body.success, true);
      assert.equal(String(response.body.data.amount), "15000");
      assert.equal(
        response.body.data.description,
        "Updated debt description"
      );
    });

    // Reject invalid amount
    await t.test("Reject invalid debt amount", async () => {
      const response = await request(app)
        .post("/api/debts")
        .set("Authorization", `Bearer ${token}`)
        .send({
          contactId,
          type: "LENT",
          amount: "0",
        });

      assert.equal(response.status, 400);
      assert.equal(response.body.success, false);
    });

    // Reject invalid type
    await t.test("Reject invalid debt type", async () => {
      const response = await request(app)
        .post("/api/debts")
        .set("Authorization", `Bearer ${token}`)
        .send({
          contactId,
          type: "INVALID",
          amount: "1000",
        });

      assert.equal(response.status, 400);
      assert.equal(response.body.success, false);
    });

    // Reject invalid date
    await t.test("Reject invalid transaction date", async () => {
      const response = await request(app)
        .post("/api/debts")
        .set("Authorization", `Bearer ${token}`)
        .send({
          contactId,
          type: "LENT",
          amount: "1000",
          transactionDate: "2026-02-30",
        });

      assert.equal(response.status, 400);
      assert.equal(response.body.success, false);
    });

    // Reject invalid contact ID
    await t.test("Reject debt with invalid contact ID", async () => {
      const response = await request(app)
        .post("/api/debts")
        .set("Authorization", `Bearer ${token}`)
        .send({
          contactId: "invalid-id",
          type: "LENT",
          amount: "1000",
        });

      assert.equal(response.status, 400);
      assert.equal(response.body.success, false);
    });

    // Reject debt with another user's contact
    await t.test("Reject contact not owned by user", async () => {
      const response = await request(app)
        .post("/api/debts")
        .set("Authorization", `Bearer ${token}`)
        .send({
          contactId: randomUUID(),
          type: "LENT",
          amount: "1000",
        });

      assert.equal(response.status, 404);
      assert.equal(response.body.success, false);
    });

    // Reject invalid UUID
    await t.test("Reject invalid debt ID", async () => {
      const response = await request(app)
        .get("/api/debts/invalid-id")
        .set("Authorization", `Bearer ${token}`);

      assert.equal(response.status, 400);
      assert.equal(response.body.success, false);
    });

    // Create repayment to test financial integrity
    await t.test("Create repayment for debt integrity test", async () => {
      const response = await request(app)
        .post(`/api/debts/${debtId}/repayments`)
        .set("Authorization", `Bearer ${token}`)
        .send({
          amount: "5000",
          repaymentDate: "2026-12-16",
          notes: "Debt test repayment",
        });

      assert.equal(response.status, 201);
      assert.equal(response.body.success, true);

      repaymentId = response.body.data.id;
      assert.ok(repaymentId);
    });

    // Prevent debt amount below repayments
    await t.test("Reject debt amount below repayments", async () => {
      const response = await request(app)
        .patch(`/api/debts/${debtId}`)
        .set("Authorization", `Bearer ${token}`)
        .send({
          amount: "4000",
        });

      assert.equal(response.status, 400);
      assert.equal(response.body.success, false);
    });

    // Archive debt
    await t.test("Archive debt", async () => {
      const response = await request(app)
        .delete(`/api/debts/${debtId}`)
        .set("Authorization", `Bearer ${token}`);

      assert.equal(response.status, 200);
      assert.equal(response.body.success, true);
    });

    // Archived debt should not appear
    await t.test("Archived debt should not appear in list", async () => {
      const response = await request(app)
        .get("/api/debts")
        .set("Authorization", `Bearer ${token}`);

      assert.equal(response.status, 200);
      assert.ok(Array.isArray(response.body.data));

      assert.equal(
        response.body.data.some((debt) => debt.id === debtId),
        false
      );
    });

    // Archived debt should return 404
    await t.test("Archived debt should return 404", async () => {
      const response = await request(app)
        .get(`/api/debts/${debtId}`)
        .set("Authorization", `Bearer ${token}`);

      assert.equal(response.status, 404);
      assert.equal(response.body.success, false);
    });

    // Verify audit logs
    await t.test("Debt operations should create audit logs", async () => {
      const logs = await prisma.auditLog.findMany({
        where: {
          userId,
          entityType: "DEBT",
          entityId: debtId,
        },
      });

      const actions = logs.map((log) => log.action);

      assert.ok(actions.includes("CREATE"));
      assert.ok(actions.includes("UPDATE"));
      assert.ok(actions.includes("ARCHIVE"));
    });

  } finally {
    if (userId) {
      // Delete repayment records first
      if (debtId) {
        await prisma.repayment.deleteMany({
          where: { debtTransactionId: debtId },
        });
      }

      // Delete audit logs
      await prisma.auditLog.deleteMany({
        where: { userId },
      });

      // Delete test debts and contacts
      await prisma.debtTransaction.deleteMany({
        where: { ownerId: userId },
      });

      await prisma.contact.deleteMany({
        where: { ownerId: userId },
      });

      // Delete user settings and user
      await prisma.userSettings.deleteMany({
        where: { userId },
      });

      await prisma.user.deleteMany({
        where: { id: userId },
      });
    }
  }
});
