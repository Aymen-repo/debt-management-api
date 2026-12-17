
import test from "node:test";
import assert from "node:assert/strict";
import request from "supertest";
import { randomUUID } from "node:crypto";

import app from "../src/app.js";
import prisma from "../src/config/database.js";

test("Auth API tests", async (t) => {
  const email = `test-${randomUUID()}@example.com`;
  const password = "TestPassword123";

  let userId;

  try {
    await t.test("Register a new user", async () => {
      const response = await request(app)
        .post("/api/auth/register")
        .send({
          fullName: "Automated Test User",
          email,
          password,
        });

      assert.equal(response.status, 201);
      assert.equal(response.body.success, true);
      assert.ok(response.body.data.token);
      assert.ok(response.body.data.user.id);

      userId = response.body.data.user.id;

      assert.equal(response.body.data.user.email, email);
      assert.equal(
        response.body.data.user.fullName,
        "Automated Test User"
      );

      assert.equal(
        Object.hasOwn(response.body.data.user, "passwordHash"),
        false
      );
    });

    await t.test("Reject duplicate email", async () => {
      const response = await request(app)
        .post("/api/auth/register")
        .send({
          fullName: "Another Test User",
          email,
          password,
        });

      assert.equal(response.status, 409);
      assert.equal(response.body.success, false);
    });

    await t.test("Reject invalid registration data", async () => {
      const response = await request(app)
        .post("/api/auth/register")
        .send({
          fullName: "A",
          email: "invalid-email",
          password: "123",
        });

      assert.equal(response.status, 400);
      assert.equal(response.body.success, false);
    });

    await t.test("Login with correct credentials", async () => {
      const response = await request(app)
        .post("/api/auth/login")
        .send({
          email,
          password,
        });

      assert.equal(response.status, 200);
      assert.equal(response.body.success, true);
      assert.ok(response.body.data.token);
      assert.equal(response.body.data.user.id, userId);
    });

    await t.test("Reject incorrect password", async () => {
      const response = await request(app)
        .post("/api/auth/login")
        .send({
          email,
          password: "WrongPassword123",
        });

      assert.equal(response.status, 401);
      assert.equal(response.body.success, false);
    });

    await t.test("Create default user settings", async () => {
      const settings = await prisma.userSettings.findUnique({
        where: { userId },
      });

      assert.ok(settings);
      assert.equal(settings.language, "ar");
      assert.equal(settings.timezone, "Africa/Algiers");
    });
  } finally {
    if (userId) {
      await prisma.userSettings.deleteMany({
        where: { userId },
      });

      await prisma.user.deleteMany({
        where: { id: userId },
      });
    }
  }
});
