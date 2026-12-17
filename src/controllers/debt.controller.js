
import {
  createDebt,
  getDebts,
  getDebtById,
  updateDebt,
  archiveDebt,
} from "../services/debt.service.js";

import {
  validateCreateDebt,
  validateUpdateDebt,
} from "../validators/debt.validator.js";

// ========================================
// UUID Validation
// ========================================

const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

const isValidId = (id) =>
  typeof id === "string" && UUID_REGEX.test(id);

// ========================================
// Create Debt
// ========================================

export async function createDebtController(req, res, next) {
  const validation = validateCreateDebt(req.body);

  if (!validation.valid) {
    return res.status(400).json({
      success: false,
      message: "بيانات الدين غير صحيحة",
      errors: validation.errors,
    });
  }

  try {
    const result = await createDebt(
      req.user.id,
      validation.data
    );

    if (result.contactNotFound) {
      return res.status(404).json({
        success: false,
        message: "جهة الاتصال غير موجودة أو لا تملك صلاحية الوصول إليها",
      });
    }

    return res.status(201).json({
      success: true,
      message: "تمت إضافة الدين بنجاح",
      data: result.debt,
    });
  } catch (error) {
    return next(error);
  }
}

// ========================================
// Get All Debts
// ========================================

export async function getDebtsController(req, res, next) {
  try {
    const debts = await getDebts(req.user.id);

    return res.status(200).json({
      success: true,
      data: debts,
    });
  } catch (error) {
    return next(error);
  }
}

// ========================================
// Get Debt By ID
// ========================================

export async function getDebtByIdController(req, res, next) {
  if (!isValidId(req.params.id)) {
    return res.status(400).json({
      success: false,
      message: "معرّف الدين غير صحيح",
    });
  }

  try {
    const debt = await getDebtById(
      req.user.id,
      req.params.id
    );

    if (!debt) {
      return res.status(404).json({
        success: false,
        message: "الدين غير موجود",
      });
    }

    return res.status(200).json({
      success: true,
      data: debt,
    });
  } catch (error) {
    return next(error);
  }
}

// ========================================
// Update Debt
// ========================================

export async function updateDebtController(req, res, next) {
  if (!isValidId(req.params.id)) {
    return res.status(400).json({
      success: false,
      message: "معرّف الدين غير صحيح",
    });
  }

  const validation = validateUpdateDebt(req.body);

  if (!validation.valid) {
    return res.status(400).json({
      success: false,
      message: "بيانات التعديل غير صحيحة",
      errors: validation.errors,
    });
  }

  try {
    const result = await updateDebt(
      req.user.id,
      req.params.id,
      validation.data
    );

    if (result.notFound) {
      return res.status(404).json({
        success: false,
        message: "الدين غير موجود",
      });
    }

    if (result.contactNotFound) {
      return res.status(404).json({
        success: false,
        message: "جهة الاتصال غير موجودة أو مؤرشفة",
      });
    }

    if (result.amountTooLow) {
      return res.status(400).json({
        success: false,
        message: "لا يمكن جعل مبلغ الدين أقل من مجموع التسديدات المسجلة",
      });
    }

    return res.status(200).json({
      success: true,
      message: "تم تعديل الدين بنجاح",
      data: result.debt,
    });
  } catch (error) {
    return next(error);
  }
}

// ========================================
// Archive Debt
// ========================================

export async function archiveDebtController(req, res, next) {
  if (!isValidId(req.params.id)) {
    return res.status(400).json({
      success: false,
      message: "معرّف الدين غير صحيح",
    });
  }

  try {
    const archived = await archiveDebt(
      req.user.id,
      req.params.id
    );

    if (!archived) {
      return res.status(404).json({
        success: false,
        message: "الدين غير موجود",
      });
    }

    return res.status(200).json({
      success: true,
      message: "تمت أرشفة الدين بنجاح",
    });
  } catch (error) {
    return next(error);
  }
}
