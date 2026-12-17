
import test from "node:test";
import assert from "node:assert/strict";
import request from "supertest";
import { randomUUID } from "node:crypto";

import app from "../src/app.js";
import prisma from "../src/config/database.js";

test("User Isolation API tests", async (t) => {
  const uniqueId = randomUUID();

  const user1Email = `isolation-user1-${uniqueId}@example.com`;
  const user2Email = `isolation-user2-${uniqueId}@example.com`;
  const password = "TestPassword123";

  let user1Id;
  let user2Id;
  let token1;
  let token2;
  let contactId;
  let debtId;
  let repaymentId;

  try {
    // Register first user
    const register1 = await request(app)
      .post("/api/auth/register")
      .send({
        fullName: "Isolation User One",
        email: user1Email,
        password,
      });

    assert.equal(register1.status, 201);

    user1Id = register1.body.data.user.id;
    token1 = register1.body.data.token;

    // Register second user
    const register2 = await request(app)
      .post("/api/auth/register")
      .send({
        fullName: "Isolation User Two",
        email: user2Email,
        password,
      });

    assert.equal(register2.status, 201);

    user2Id = register2.body.data.user.id;
    token2 = register2.body.data.token;

    // First user creates a contact
    const contactResponse = await request(app)
      .post("/api/contacts")
      .set("Authorization", `Bearer ${token1}`)
      .send({
        fullName: "Private Contact",
        phone: "0551234567",
      });

    assert.equal(contactResponse.status, 201);
    contactId = contactResponse.body.contact.id;

    // First user creates a debt
    const debtResponse = await request(app)
      .post("/api/debts")
      .set("Authorization", `Bearer ${token1}`)
      .send({
        contactId,
        type: "LENT",
        amount: "10000",
        transactionDate: "2026-12-16",
        description: "Private debt",
      });

    assert.equal(debtResponse.status, 201);
    debtId = debtResponse.body.data.id;

    // First user creates a repayment
    const repaymentResponse = await request(app)
      .post(`/api/debts/${debtId}/repayments`)
      .set("Authorization", `Bearer ${token1}`)
      .send({
        amount: "3000",
        repaymentDate: "2026-12-16",
        notes: "Private repayment",
      });

    assert.equal(repaymentResponse.status, 201);
    repaymentId = repaymentResponse.body.data.id;

    // Second user must not see first user's contacts
    await t.test("Second user cannot see first user's contacts", async () => {
      const response = await request(app)
        .get("/api/contacts")
        .set("Authorization", `Bearer ${token2}`);

      assert.equal(response.status, 200);
      assert.deepEqual(response.body.contacts, []);
    });

    // Second user must not see first user's debts
    await t.test("Second user cannot see first user's debts", async () => {
      const response = await request(app)
        .get("/api/debts")
        .set("Authorization", `Bearer ${token2}`);

      assert.equal(response.status, 200);
      assert.deepEqual(response.body.data, []);
    });

    // Second user cannot access first user's debt by ID
    await t.test("Second user cannot access first user's debt", async () => {
      const response = await request(app)
        .get(`/api/debts/${debtId}`)
        .set("Authorization", `Bearer ${token2}`);

      assert.equal(response.status, 404);
    });

    // Second user cannot update first user's repayment
    await t.test("Second user cannot update first user's repayment", async () => {
      const response = await request(app)
        .patch(`/api/repayments/${repaymentId}`)
        .set("Authorization", `Bearer ${token2}`)
        .send({
          amount: "5000",
        });

      assert.equal(response.status, 404);
    });

    // Second user cannot list first user's repayments
    await t.test("Second user cannot access first user's repayments", async () => {
      const response = await request(app)
        .get(`/api/debts/${debtId}/repayments`)
        .set("Authorization", `Bearer ${token2}`);

      assert.equal(response.status, 404);
    });

    // Second user's dashboard must remain empty
    await t.test("Second user's dashboard must contain zero balances", async () => {
      const response = await request(app)
        .get("/api/dashboard/summary")
        .set("Authorization", `Bearer ${token2}`);

      assert.equal(response.status, 200);
      assert.equal(response.body.success, true);

      const summary = response.body.data;

      assert.equal(Number(summary.totalLent), 0);
      assert.equal(Number(summary.totalBorrowed), 0);
      assert.equal(Number(summary.totalLentRepaid), 0);
      assert.equal(Number(summary.totalBorrowedRepaid), 0);
      assert.equal(Number(summary.outstandingLent), 0);
      assert.equal(Number(summary.outstandingBorrowed), 0);
      assert.equal(Number(summary.netBalance), 0);
    });

    // Second user must not see first user's audit logs
    await t.test("Second user cannot see first user's audit logs", async () => {
      const response = await request(app)
        .get("/api/audit")
        .set("Authorization", `Bearer ${token2}`);

      assert.equal(response.status, 200);
      assert.equal(response.body.success, true);

      assert.equal(
        response.body.data.logs.some(
          (log) => log.userId === user1Id
        ),
        false
      );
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

    const userIds = [user1Id, user2Id].filter(Boolean);

    if (userIds.length > 0) {
      await prisma.auditLog.deleteMany({
        where: {
          userId: {
            in: userIds,
          },
        },
      });
    }

    if (debtId) {
      await prisma.debtTransaction.deleteMany({
        where: {
          id: debtId,
        },
      });
    }

    if (contactId) {
      await prisma.contact.deleteMany({
        where: {
          id: contactId,
        },
      });
    }

    if (userIds.length > 0) {
      await prisma.userSettings.deleteMany({
        where: {
          userId: {
            in: userIds,
          },
        },
      });

      await prisma.user.deleteMany({
        where: {
          id: {
            in: userIds,
          },
        },
      });
    }
  }
});
