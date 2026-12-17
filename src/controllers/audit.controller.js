import {
  getAuditLogs,
  getAuditLogById,
} from "../services/audit.service.js";

const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export async function listAuditLogs(req, res, next) {
  try {
    const page = Number(req.query.page ?? 1);
    const limit = Number(req.query.limit ?? 20);

    if (
      !Number.isInteger(page) ||
      page < 1 ||
      !Number.isInteger(limit) ||
      limit < 1 ||
      limit > 100
    ) {
      return res.status(400).json({
        success: false,
        message: "قيم page أو limit غير صحيحة",
      });
    }

    const result = await getAuditLogs(
      req.user.id,
      page,
      limit
    );

    return res.status(200).json({
      success: true,
      data: result,
    });
  } catch (error) {
    next(error);
  }
}

export async function getAuditLog(req, res, next) {
  try {
    const { id } = req.params;

    if (!UUID_REGEX.test(id)) {
      return res.status(400).json({
        success: false,
        message: "معرّف السجل غير صحيح",
      });
    }

    const log = await getAuditLogById(req.user.id, id);

    if (!log) {
      return res.status(404).json({
        success: false,
        message: "سجل الأحداث غير موجود أو لا تملك صلاحية الوصول إليه",
      });
    }

    return res.status(200).json({
      success: true,
      data: log,
    });
  } catch (error) {
    next(error);
  }
}
