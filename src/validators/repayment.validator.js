
const amountPattern = /^\d{1,12}(\.\d{1,2})?$/;

function isValidAmount(value) {
  if (typeof value !== "string" && typeof value !== "number") {
    return false;
  }

  const amount = String(value).trim();

  return amountPattern.test(amount) && Number(amount) > 0;
}

// ========================================
// Date Validation
// ========================================

function isValidDate(value) {
  if (typeof value !== "string") {
    return false;
  }

  const dateOnlyPattern = /^\d{4}-\d{2}-\d{2}$/;

  const dateTimePattern =
    /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2}):(\d{2})(?:\.(\d{1,3}))?(Z|([+-])(\d{2}):(\d{2}))$/;

  // Date only: YYYY-MM-DD
  if (dateOnlyPattern.test(value)) {
    const [year, month, day] = value.split("-").map(Number);

    const check = new Date(Date.UTC(year, month - 1, day));

    return (
      check.getUTCFullYear() === year &&
      check.getUTCMonth() === month - 1 &&
      check.getUTCDate() === day
    );
  }

  // Date-Time with timezone
  const match = value.match(dateTimePattern);

  if (!match) {
    return false;
  }

  const [
    ,
    year,
    month,
    day,
    hour,
    minute,
    second,
    ,
    timezone,
    offsetSign,
    offsetHour,
    offsetMinute,
  ] = match;

  const y = Number(year);
  const m = Number(month);
  const d = Number(day);
  const h = Number(hour);
  const min = Number(minute);
  const sec = Number(second);

  // Validate calendar date
  const calendarDate = new Date(Date.UTC(y, m - 1, d));

  if (
    calendarDate.getUTCFullYear() !== y ||
    calendarDate.getUTCMonth() !== m - 1 ||
    calendarDate.getUTCDate() !== d
  ) {
    return false;
  }

  // Validate time
  if (h > 23 || min > 59 || sec > 59) {
    return false;
  }

  // Validate timezone offset
  if (timezone !== "Z") {
    const offsetH = Number(offsetHour);
    const offsetM = Number(offsetMinute);

    if (offsetH > 23 || offsetM > 59) {
      return false;
    }

    // ISO 8601 maximum timezone offset is 14:00
    if (offsetH > 14 || (offsetH === 14 && offsetM !== 0)) {
      return false;
    }

    // Avoid negative zero offset notation
    if (offsetSign === "-" && offsetH === 0 && offsetM === 0) {
      return false;
    }
  }

  return true;
}

// ========================================
// Notes Validation
// ========================================

function isValidNotes(value) {
  return (
    value === null ||
    (typeof value === "string" && value.length <= 1000)
  );
}

// ========================================
// Create Repayment Validation
// ========================================

function validateCreateRepayment(req, res, next) {
  const { amount, repaymentDate, notes } = req.body ?? {};

  if (!isValidAmount(amount)) {
    return res.status(400).json({
      success: false,
      message: "مبلغ التسديد غير صالح",
    });
  }

  if (
    repaymentDate !== undefined &&
    !isValidDate(repaymentDate)
  ) {
    return res.status(400).json({
      success: false,
      message: "تاريخ التسديد غير صالح",
    });
  }

  if (notes !== undefined && !isValidNotes(notes)) {
    return res.status(400).json({
      success: false,
      message: "ملاحظات التسديد غير صالحة",
    });
  }

  next();
}

// ========================================
// Update Repayment Validation
// ========================================

function validateUpdateRepayment(req, res, next) {
  const body = req.body ?? {};

  const allowed = ["amount", "repaymentDate", "notes"];
  const keys = Object.keys(body);

  if (
    keys.length === 0 ||
    keys.some((key) => !allowed.includes(key))
  ) {
    return res.status(400).json({
      success: false,
      message: "أرسل حقول التعديل المسموح بها فقط",
    });
  }

  if (
    Object.hasOwn(body, "amount") &&
    !isValidAmount(body.amount)
  ) {
    return res.status(400).json({
      success: false,
      message: "مبلغ التسديد غير صالح",
    });
  }

  if (
    Object.hasOwn(body, "repaymentDate") &&
    !isValidDate(body.repaymentDate)
  ) {
    return res.status(400).json({
      success: false,
      message: "تاريخ التسديد غير صالح",
    });
  }

  if (
    Object.hasOwn(body, "notes") &&
    !isValidNotes(body.notes)
  ) {
    return res.status(400).json({
      success: false,
      message: "ملاحظات التسديد غير صالحة",
    });
  }

  next();
}

export {
  validateCreateRepayment,
  validateUpdateRepayment,
};
