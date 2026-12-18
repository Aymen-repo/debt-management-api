
import { Router } from "express";
import { authenticate } from "../middlewares/auth.middleware.js";
import {
  createDebtController,
  getDebtsController,
  getDebtByIdController,
  updateDebtController,
  deleteDebtController,
} from "../controllers/debt.controller.js";

const router = Router();

router.use(authenticate);

/**
 * @swagger
 * tags:
 *   name: Debts
 *   description: Debt transaction management
 */

/**
 * @swagger
 * /api/debts:
 *   post:
 *     summary: Create a new debt
 *     tags: [Debts]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - contactId
 *               - type
 *               - amount
 *             properties:
 *               contactId:
 *                 type: string
 *                 format: uuid
 *                 example: "550e8400-e29b-41d4-a716-446655440000"
 *               type:
 *                 type: string
 *                 enum: [LENT, BORROWED]
 *                 example: LENT
 *               amount:
 *                 type: number
 *                 exclusiveMinimum: 0
 *                 example: 15000
 *               transactionDate:
 *                 type: string
 *                 format: date
 *                 example: "2026-12-17"
 *               expectedSettlementDate:
 *                 type: string
 *                 format: date
 *                 nullable: true
 *                 example: "2027-01-17"
 *               description:
 *                 type: string
 *                 maxLength: 2000
 *                 nullable: true
 *                 example: Personal loan
 *     responses:
 *       201:
 *         description: Debt created successfully
 *       400:
 *         description: Invalid debt data
 *       401:
 *         description: Unauthorized
 *       404:
 *         description: Contact not found or inaccessible
 *
 *   get:
 *     summary: Get all active debts
 *     tags: [Debts]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Debts retrieved successfully
 *       401:
 *         description: Unauthorized
 */

/**
 * @swagger
 * /api/debts/{id}:
 *   get:
 *     summary: Get a debt by ID
 *     tags: [Debts]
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
 *         description: Debt retrieved successfully
 *       400:
 *         description: Invalid debt ID
 *       401:
 *         description: Unauthorized
 *       404:
 *         description: Debt not found
 *
 *   patch:
 *     summary: Update a debt
 *     tags: [Debts]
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
 *               contactId:
 *                 type: string
 *                 format: uuid
 *               type:
 *                 type: string
 *                 enum: [LENT, BORROWED]
 *               amount:
 *                 type: number
 *                 exclusiveMinimum: 0
 *               transactionDate:
 *                 type: string
 *                 format: date
 *               expectedSettlementDate:
 *                 type: string
 *                 format: date
 *                 nullable: true
 *               description:
 *                 type: string
 *                 maxLength: 2000
 *                 nullable: true
 *     responses:
 *       200:
 *         description: Debt updated successfully
 *       400:
 *         description: Invalid data or amount below repayments
 *       401:
 *         description: Unauthorized
 *       404:
 *         description: Debt or contact not found
 *
 *   delete:
 *     summary: Permanently delete a debt
 *     description: Permanently deletes the debt and all its repayments. An audit record is preserved.
 *     tags: [Debts]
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
 *         description: Debt and its repayments deleted successfully
 *       400:
 *         description: Invalid debt ID
 *       401:
 *         description: Unauthorized
 *       404:
 *         description: Debt not found
 */

router.post("/", createDebtController);
router.get("/", getDebtsController);
router.get("/:id", getDebtByIdController);
router.patch("/:id", updateDebtController);
router.delete("/:id", deleteDebtController);

export default router;
