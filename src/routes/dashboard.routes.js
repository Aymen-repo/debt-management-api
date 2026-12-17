
import { Router } from "express";
import { authenticate } from "../middlewares/auth.middleware.js";

import {
  getDashboardSummaryController,
  getContactBalancesController,
  getContactBalanceController,
} from "../controllers/dashboard.controller.js";

const router = Router();

router.use(authenticate);

/**
 * @swagger
 * tags:
 *   name: Dashboard
 *   description: Financial dashboard and balance summaries
 */

/**
 * @swagger
 * /api/dashboard/summary:
 *   get:
 *     summary: Get overall financial summary
 *     tags: [Dashboard]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Dashboard summary retrieved successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                 data:
 *                   type: object
 *                   properties:
 *                     currency:
 *                       type: string
 *                       example: DZD
 *                     totalLent:
 *                       type: string
 *                       example: "15000.00"
 *                     totalBorrowed:
 *                       type: string
 *                       example: "5000.00"
 *                     totalLentRepaid:
 *                       type: string
 *                       example: "3000.00"
 *                     totalBorrowedRepaid:
 *                       type: string
 *                       example: "1000.00"
 *                     outstandingLent:
 *                       type: string
 *                       example: "12000.00"
 *                     outstandingBorrowed:
 *                       type: string
 *                       example: "4000.00"
 *                     netBalance:
 *                       type: string
 *                       example: "8000.00"
 *                     totalDebts:
 *                       type: integer
 *                       example: 3
 *       401:
 *         description: Unauthorized
 *       500:
 *         description: Internal server error
 */

/**
 * @swagger
 * /api/dashboard/contacts:
 *   get:
 *     summary: Get balances for all contacts
 *     tags: [Dashboard]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Contact balances retrieved successfully
 *       401:
 *         description: Unauthorized
 *       500:
 *         description: Internal server error
 */

/**
 * @swagger
 * /api/dashboard/contacts/{contactId}:
 *   get:
 *     summary: Get balance for a specific contact
 *     tags: [Dashboard]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: contactId
 *         required: true
 *         schema:
 *           type: string
 *           format: uuid
 *     responses:
 *       200:
 *         description: Contact balance retrieved successfully
 *       400:
 *         description: Invalid contact ID
 *       401:
 *         description: Unauthorized
 *       404:
 *         description: Contact not found
 *       500:
 *         description: Internal server error
 */

router.get("/summary", getDashboardSummaryController);
router.get("/contacts", getContactBalancesController);
router.get("/contacts/:contactId", getContactBalanceController);

export default router;
