
import { Router } from "express";
import { authenticate } from "../middlewares/auth.middleware.js";
import {
  listAuditLogs,
  getAuditLog,
} from "../controllers/audit.controller.js";

const router = Router();

router.use(authenticate);

/**
 * @swagger
 * tags:
 *   name: Audit
 *   description: Audit logs management
 */

/**
 * @swagger
 * /api/audit:
 *   get:
 *     summary: Get audit logs with pagination
 *     tags: [Audit]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: query
 *         name: page
 *         schema:
 *           type: integer
 *           minimum: 1
 *           default: 1
 *         description: Page number
 *       - in: query
 *         name: limit
 *         schema:
 *           type: integer
 *           minimum: 1
 *           maximum: 100
 *           default: 20
 *         description: Number of logs per page
 *     responses:
 *       200:
 *         description: Audit logs retrieved successfully
 *       400:
 *         description: Invalid pagination parameters
 *       401:
 *         description: Unauthorized
 */

/**
 * @swagger
 * /api/audit/{id}:
 *   get:
 *     summary: Get an audit log by ID
 *     tags: [Audit]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *           format: uuid
 *     responses:
 *       200:
 *         description: Audit log retrieved successfully
 *       400:
 *         description: Invalid audit log ID
 *       401:
 *         description: Unauthorized
 *       404:
 *         description: Audit log not found or inaccessible
 */

router.get("/", listAuditLogs);
router.get("/:id", getAuditLog);

export default router;
