
import { Router } from "express";
import { authenticate } from "../middlewares/auth.middleware.js";
import {
  createContactController,
  getContactsController,
  getContactByIdController,
  updateContactController,
  deleteContactController,
} from "../controllers/contact.controller.js";

const router = Router();

router.use(authenticate);

/**
 * @swagger
 * tags:
 *   name: Contacts
 *   description: Contact management
 */

/**
 * @swagger
 * /api/contacts:
 *   post:
 *     summary: Create a new contact
 *     tags: [Contacts]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - fullName
 *             properties:
 *               fullName:
 *                 type: string
 *                 minLength: 2
 *                 maxLength: 100
 *                 example: Ahmed Benali
 *               phone:
 *                 type: string
 *                 maxLength: 30
 *                 nullable: true
 *                 example: "0550123456"
 *               email:
 *                 type: string
 *                 maxLength: 254
 *                 nullable: true
 *                 example: ahmed@example.com
 *               notes:
 *                 type: string
 *                 maxLength: 2000
 *                 nullable: true
 *                 example: Work colleague
 *     responses:
 *       201:
 *         description: Contact created successfully
 *       400:
 *         description: Invalid contact data
 *       401:
 *         description: Unauthorized
 *
 *   get:
 *     summary: Get all active contacts
 *     tags: [Contacts]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Contacts retrieved successfully
 *       401:
 *         description: Unauthorized
 */

/**
 * @swagger
 * /api/contacts/{id}:
 *   get:
 *     summary: Get a contact by ID
 *     tags: [Contacts]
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
 *         description: Contact retrieved successfully
 *       400:
 *         description: Invalid contact ID
 *       401:
 *         description: Unauthorized
 *       404:
 *         description: Contact not found
 *
 *   patch:
 *     summary: Update a contact
 *     tags: [Contacts]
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
 *               fullName:
 *                 type: string
 *                 minLength: 2
 *                 maxLength: 100
 *               phone:
 *                 type: string
 *                 maxLength: 30
 *                 nullable: true
 *               email:
 *                 type: string
 *                 maxLength: 254
 *                 nullable: true
 *               notes:
 *                 type: string
 *                 maxLength: 2000
 *                 nullable: true
 *     responses:
 *       200:
 *         description: Contact updated successfully
 *       400:
 *         description: Invalid ID or update data
 *       401:
 *         description: Unauthorized
 *       404:
 *         description: Contact not found
 *
 *   delete:
 *     summary: Permanently delete a contact
 *     description: Permanently deletes the contact and all associated debts and repayments. An audit record is preserved.
 *     tags: [Contacts]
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
 *         description: Contact and associated debts and repayments deleted successfully
 *       400:
 *         description: Invalid contact ID
 *       401:
 *         description: Unauthorized
 *       404:
 *         description: Contact not found
 */

router.post("/", createContactController);
router.get("/", getContactsController);
router.get("/:id", getContactByIdController);
router.patch("/:id", updateContactController);
router.delete("/:id", deleteContactController);

export default router;
