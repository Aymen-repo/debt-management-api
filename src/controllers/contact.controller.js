
import {
  validateCreateContact,
  validateUpdateContact,
} from "../validators/contact.validator.js";

import {
  createContact,
  getContacts,
  getContactById,
  updateContact,
  archiveContact,
} from "../services/contact.service.js";

const uuidRegex =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

const validId = (id) =>
  typeof id === "string" && uuidRegex.test(id);

// ========================================
// Create Contact
// ========================================

export async function createContactController(req, res, next) {
  const validation = validateCreateContact(req.body);

  if (!validation.valid) {
    return res.status(400).json({
      success: false,
      message: "بيانات جهة الاتصال غير صالحة",
      errors: validation.errors,
    });
  }

  try {
    const contact = await createContact(
      req.user.id,
      validation.data
    );

    return res.status(201).json({
      success: true,
      message: "تمت إضافة جهة الاتصال بنجاح",
      contact,
    });
  } catch (error) {
    return next(error);
  }
}

// ========================================
// Get All Contacts
// ========================================

export async function getContactsController(req, res, next) {
  try {
    const contacts = await getContacts(req.user.id);

    return res.status(200).json({
      success: true,
      count: contacts.length,
      contacts,
    });
  } catch (error) {
    return next(error);
  }
}

// ========================================
// Get Contact By ID
// ========================================

export async function getContactByIdController(req, res, next) {
  if (!validId(req.params.id)) {
    return res.status(400).json({
      success: false,
      message: "معرّف جهة الاتصال غير صالح",
    });
  }

  try {
    const contact = await getContactById(
      req.user.id,
      req.params.id
    );

    if (!contact) {
      return res.status(404).json({
        success: false,
        message: "جهة الاتصال غير موجودة",
      });
    }

    return res.status(200).json({
      success: true,
      contact,
    });
  } catch (error) {
    return next(error);
  }
}

// ========================================
// Update Contact
// ========================================

export async function updateContactController(req, res, next) {
  if (!validId(req.params.id)) {
    return res.status(400).json({
      success: false,
      message: "معرّف جهة الاتصال غير صالح",
    });
  }

  const validation = validateUpdateContact(req.body);

  if (!validation.valid) {
    return res.status(400).json({
      success: false,
      message: "بيانات التعديل غير صالحة",
      errors: validation.errors,
    });
  }

  try {
    const contact = await updateContact(
      req.user.id,
      req.params.id,
      validation.data
    );

    if (!contact) {
      return res.status(404).json({
        success: false,
        message: "جهة الاتصال غير موجودة",
      });
    }

    return res.status(200).json({
      success: true,
      message: "تم تعديل جهة الاتصال بنجاح",
      contact,
    });
  } catch (error) {
    return next(error);
  }
}

// ========================================
// Archive Contact
// ========================================

export async function archiveContactController(req, res, next) {
  if (!validId(req.params.id)) {
    return res.status(400).json({
      success: false,
      message: "معرّف جهة الاتصال غير صالح",
    });
  }

  try {
    const archived = await archiveContact(
      req.user.id,
      req.params.id
    );

    if (!archived) {
      return res.status(404).json({
        success: false,
        message: "جهة الاتصال غير موجودة",
      });
    }

    return res.status(200).json({
      success: true,
      message: "تمت أرشفة جهة الاتصال بنجاح",
    });
  } catch (error) {
    return next(error);
  }
}
