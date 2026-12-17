
import {
  createRepayment,
  listRepayments,
  updateRepayment,
  archiveRepayment,
} from "../services/repayment.service.js";

// ========================================
// UUID Validation
// ========================================

const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

const isValidId = (id) =>
  typeof id === "string" && UUID_REGEX.test(id);

// ========================================
// Create Repayment
// ========================================

async function createRepaymentController(req, res, next) {
  if (!isValidId(req.params.debtId)) {
    return res.status(400).json({
      success: false,
      message: "معرّف الدين غير صحيح",
    });
  }

  try {
    const result = await createRepayment({
      debtId: req.params.debtId,
      ownerId: req.user.id,
      amount: req.body.amount,
      repaymentDate: req.body.repaymentDate,
      notes: req.body.notes,
    });

    if (result.error === "DEBT_NOT_FOUND") {
      return res.status(404).json({
        success: false,
        message: "الدين غير موجود أو لا تملك صلاحية الوصول إليه",
      });
    }

    if (result.error === "REPAYMENT_EXCEEDS_REMAINING") {
      return res.status(400).json({
        success: false,
        message: "مبلغ التسديد يتجاوز المبلغ المتبقي من الدين",
        remainingAmount: result.remainingAmount,
      });
    }

    return res.status(201).json({
      success: true,
      message: "تم تسجيل التسديد بنجاح",
      data: result.repayment,
    });
  } catch (error) {
    return next(error);
  }
}

// ========================================
// List Repayments
// ========================================

async function listRepaymentsController(req, res, next) {
  if (!isValidId(req.params.debtId)) {
    return res.status(400).json({
      success: false,
      message: "معرّف الدين غير صحيح",
    });
  }

  try {
    const result = await listRepayments({
      debtId: req.params.debtId,
      ownerId: req.user.id,
    });

    if (result.error === "DEBT_NOT_FOUND") {
      return res.status(404).json({
        success: false,
        message: "الدين غير موجود أو لا تملك صلاحية الوصول إليه",
      });
    }

    return res.status(200).json({
      success: true,
      data: result.repayments,
    });
  } catch (error) {
    return next(error);
  }
}

// ========================================
// Update Repayment
// ========================================

async function updateRepaymentController(req, res, next) {
  if (!isValidId(req.params.id)) {
    return res.status(400).json({
      success: false,
      message: "معرّف التسديد غير صحيح",
    });
  }

  try {
    const result = await updateRepayment({
      repaymentId: req.params.id,
      ownerId: req.user.id,
      data: req.body,
    });

    if (result.error === "REPAYMENT_NOT_FOUND") {
      return res.status(404).json({
        success: false,
        message: "التسديد غير موجود أو لا تملك صلاحية الوصول إليه",
      });
    }

    if (result.error === "REPAYMENT_EXCEEDS_REMAINING") {
      return res.status(400).json({
        success: false,
        message: "مبلغ التسديد يتجاوز المبلغ المتبقي من الدين",
        remainingAmount: result.remainingAmount,
      });
    }

    return res.status(200).json({
      success: true,
      message: "تم تعديل التسديد بنجاح",
      data: result.repayment,
    });
  } catch (error) {
    return next(error);
  }
}

// ========================================
// Archive Repayment
// ========================================

async function archiveRepaymentController(req, res, next) {
  if (!isValidId(req.params.id)) {
    return res.status(400).json({
      success: false,
      message: "معرّف التسديد غير صحيح",
    });
  }

  try {
    const result = await archiveRepayment({
      repaymentId: req.params.id,
      ownerId: req.user.id,
    });

    if (result.error === "REPAYMENT_NOT_FOUND") {
      return res.status(404).json({
        success: false,
        message: "التسديد غير موجود أو لا تملك صلاحية الوصول إليه",
      });
    }

    return res.status(200).json({
      success: true,
      message: "تمت أرشفة التسديد بنجاح",
    });
  } catch (error) {
    return next(error);
  }
}

export {
  createRepaymentController,
  listRepaymentsController,
  updateRepaymentController,
  archiveRepaymentController,
};
