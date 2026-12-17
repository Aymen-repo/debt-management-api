
import test from "node:test";
import assert from "node:assert/strict";
import request from "supertest";
import { randomUUID } from "node:crypto";

import app from "../src/app.js";
import prisma from "../src/config/database.js";

test("Repayments API tests", async (t) => {
  const email = `repayments-${randomUUID()}@example.com`;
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
        fullName: "Repayments Test User",
        email,
        password,
      });

    assert.equal(register.status, 201);

    userId = register.body.data.user.id;
    token = register.body.data.token;

    // Create contact
    const contactResponse = await request(app)
      .post("/api/contacts")
      .set("Authorization", `Bearer ${token}`)
      .send({
        fullName: "Repayment Test Contact",
        phone: "0551234567",
      });

    assert.equal(contactResponse.status, 201);
    contactId = contactResponse.body.contact.id;

    // Create debt
    const debtResponse = await request(app)
      .post("/api/debts")
      .set("Authorization", `Bearer ${token}`)
      .send({
        contactId,
        type: "LENT",
        amount: "10000",
        transactionDate: "2026-12-16",
        description: "Repayment automated test",
      });

    assert.equal(debtResponse.status, 201);
    debtId = debtResponse.body.data.id;

    // Create repayment
    await t.test("Create repayment", async () => {
      const response = await request(app)
        .post(`/api/debts/${debtId}/repayments`)
        .set("Authorization", `Bearer ${token}`)
        .send({
          amount: "3000",
          repaymentDate: "2026-12-16",
          notes: "First test repayment",
        });

      assert.equal(response.status, 201);
      assert.equal(response.body.success, true);

      repaymentId = response.body.data.id;
      assert.ok(repaymentId);
    });

    // Get repayments
    await t.test("Get all repayments for debt", async () => {
      const response = await request(app)
        .get(`/api/debts/${debtId}/repayments`)
        .set("Authorization", `Bearer ${token}`);

      assert.equal(response.status, 200);
      assert.equal(response.body.success, true);
      assert.ok(Array.isArray(response.body.data));

      assert.ok(
        response.body.data.some(
          (repayment) => repayment.id === repaymentId
        )
      );
    });

    // Update repayment
    await t.test("Update repayment", async () => {
      const response = await request(app)
        .patch(`/api/repayments/${repaymentId}`)
        .set("Authorization", `Bearer ${token}`)
        .send({
          amount: "4000",
          notes: "Updated test repayment",
        });

      assert.equal(response.status, 200);
      assert.equal(response.body.success, true);
      assert.equal(response.body.data.id, repaymentId);
    });

    // Reject overpayment
    await t.test("Reject repayment greater than remaining debt", async () => {
      const response = await request(app)
        .post(`/api/debts/${debtId}/repayments`)
        .set("Authorization", `Bearer ${token}`)
        .send({
          amount: "6001",
          repaymentDate: "2026-12-16",
          notes: "This should be rejected",
        });

      assert.equal(response.status, 400);
      assert.equal(response.body.success, false);
    });

    // Reject invalid repayment amount
    await t.test("Reject invalid repayment amount", async () => {
      const response = await request(app)
        .post(`/api/debts/${debtId}/repayments`)
        .set("Authorization", `Bearer ${token}`)
        .send({
          amount: "0",
          repaymentDate: "2026-12-16",
        });

      assert.equal(response.status, 400);
      assert.equal(response.body.success, false);
    });

    // Reject update exceeding debt amount
    await t.test("Reject update exceeding debt amount", async () => {
      const response = await request(app)
        .patch(`/api/repayments/${repaymentId}`)
        .set("Authorization", `Bearer ${token}`)
        .send({
          amount: "10001",
        });

      assert.equal(response.status, 400);
      assert.equal(response.body.success, false);
    });

    // Archive repayment
    await t.test("Archive repayment", async () => {
      const response = await request(app)
        .delete(`/api/repayments/${repaymentId}`)
        .set("Authorization", `Bearer ${token}`);

      assert.equal(response.status, 200);
      assert.equal(response.body.success, true);
    });

    // Verify archived repayment is hidden
    await t.test("Archived repayment should not appear in list", async () => {
      const response = await request(app)
        .get(`/api/debts/${debtId}/repayments`)
        .set("Authorization", `Bearer ${token}`);

      assert.equal(response.status, 200);
      assert.equal(response.body.success, true);

      assert.equal(
        response.body.data.some(
          (repayment) => repayment.id === repaymentId
        ),
        false
      );
    });

    // Verify audit logs
    await t.test("Repayment operations should create audit logs", async () => {
      const logs = await prisma.auditLog.findMany({
        where: {
          userId,
          entityType: "REPAYMENT",
          entityId: repaymentId,
        },
      });

      const actions = logs.map((log) => log.action);

      assert.ok(actions.includes("CREATE"));
      assert.ok(actions.includes("UPDATE"));
      assert.ok(actions.includes("ARCHIVE"));
    });

  } finally {
    // Cleanup test data
    if (debtId) {
      await prisma.repayment.deleteMany({
        where: {
          debtTransactionId: debtId,
        },
      });
    }

    if (userId) {
      await prisma.auditLog.deleteMany({
        where: { userId },
      });

      if (debtId) {
        await prisma.debtTransaction.deleteMany({
          where: { id: debtId },
        });
      }

      if (contactId) {
        await prisma.contact.deleteMany({
          where: { id: contactId },
        });
      }

      await prisma.userSettings.deleteMany({
        where: { userId },
      });

      await prisma.user.deleteMany({
        where: { id: userId },
      });
    }
  }
});
