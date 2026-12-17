
import { Router } from "express";

import { authenticate } from "../middlewares/auth.middleware.js";

import {
  createRepaymentController,
  listRepaymentsController,
  updateRepaymentController,
  archiveRepaymentController,
} from "../controllers/repayment.controller.js";

import {
  validateCreateRepayment,
  validateUpdateRepayment,
} from "../validators/repayment.validator.js";

/**
 * @swagger
 * tags:
 *   name: Repayments
 *   description: Debt repayment management
 */

/**
 * @swagger
 * /api/debts/{debtId}/repayments:
 *   post:
 *     summary: Create a repayment for a debt
 *     tags: [Repayments]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: debtId
 *         required: true
 *         schema:
 *           type: string
 *           format: uuid
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - amount
 *             properties:
 *               amount:
 *                 type: number
 *                 exclusiveMinimum: 0
 *                 example: 5000
 *               repaymentDate:
 *                 type: string
 *                 example: "2026-12-17"
 *                 description: Date YYYY-MM-DD or ISO date-time with timezone
 *               notes:
 *                 type: string
 *                 maxLength: 1000
 *                 nullable: true
 *                 example: First repayment
 *     responses:
 *       201:
 *         description: Repayment created successfully
 *       400:
 *         description: Invalid data or repayment exceeds remaining debt
 *       401:
 *         description: Unauthorized
 *       404:
 *         description: Debt not found or inaccessible
 *
 *   get:
 *     summary: List repayments for a debt
 *     tags: [Repayments]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: debtId
 *         required: true
 *         schema:
 *           type: string
 *           format: uuid
 *     responses:
 *       200:
 *         description: Repayments retrieved successfully
 *       400:
 *         description: Invalid debt ID
 *       401:
 *         description: Unauthorized
 *       404:
 *         description: Debt not found or inaccessible
 */

/**
 * @swagger
 * /api/repayments/{id}:
 *   patch:
 *     summary: Update a repayment
 *     tags: [Repayments]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *           format: uuid
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             minProperties: 1
 *             properties:
 *               amount:
 *                 type: number
 *                 exclusiveMinimum: 0
 *                 example: 3000
 *               repaymentDate:
 *                 type: string
 *                 example: "2026-12-18"
 *               notes:
 *                 type: string
 *                 maxLength: 1000
 *                 nullable: true
 *     responses:
 *       200:
 *         description: Repayment updated successfully
 *       400:
 *         description: Invalid data or repayment exceeds remaining debt
 *       401:
 *         description: Unauthorized
 *       404:
 *         description: Repayment not found or inaccessible
 *
 *   delete:
 *     summary: Archive a repayment
 *     tags: [Repayments]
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
 *         description: Repayment archived successfully
 *       400:
 *         description: Invalid repayment ID
 *       401:
 *         description: Unauthorized
 *       404:
 *         description: Repayment not found or inaccessible
 */

// Debt repayment routes
const debtRepaymentRoutes = Router();

debtRepaymentRoutes.post(
  "/:debtId/repayments",
  authenticate,
  validateCreateRepayment,
  createRepaymentController
);

debtRepaymentRoutes.get(
  "/:debtId/repayments",
  authenticate,
  listRepaymentsController
);

// Repayment management routes
const repaymentRoutes = Router();

repaymentRoutes.patch(
  "/:id",
  authenticate,
  validateUpdateRepayment,
  updateRepaymentController
);

repaymentRoutes.delete(
  "/:id",
  authenticate,
  archiveRepaymentController
);

export {
  debtRepaymentRoutes,
  repaymentRoutes,
};
