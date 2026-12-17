
function isValidDate(value) {
  if (typeof value !== "string") return false;

  const isoDatePattern = /^\d{4}-\d{2}-\d{2}$/;

  const isoDateTimePattern =
    /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d+)?(?:Z|[+-]\d{2}:\d{2})$/;

  if (
    !isoDatePattern.test(value) &&
    !isoDateTimePattern.test(value)
  ) {
    return false;
  }

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return false;

  if (isoDatePattern.test(value)) {
    return date.toISOString().slice(0, 10) === value;
  }

  return true;
}

function isValidAmount(value) {
  if (typeof value !== "string" && typeof value !== "number") {
    return false;
  }

  const amount = String(value).trim();
  const amountPattern = /^\d{1,12}(\.\d{1,2})?$/;

  return amountPattern.test(amount) && Number(amount) > 0;
}

const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

const allowedFields = [
  "contactId",
  "type",
  "amount",
  "transactionDate",
  "expectedSettlementDate",
  "description",
];

export function validateCreateDebt(input) {
  const errors = {};
  const data = {};

  if (!input || typeof input !== "object" || Array.isArray(input)) {
    return {
      valid: false,
      errors: { body: "بيانات الطلب غير صحيحة" },
      data,
    };
  }

  if (
    typeof input.contactId !== "string" ||
    !UUID_REGEX.test(input.contactId)
  ) {
    errors.contactId = "معرّف جهة الاتصال غير صحيح";
  } else {
    data.contactId = input.contactId;
  }

  if (!["LENT", "BORROWED"].includes(input.type)) {
    errors.type = "النوع يجب أن يكون LENT أو BORROWED";
  } else {
    data.type = input.type;
  }

  if (!isValidAmount(input.amount)) {
    errors.amount =
      "المبلغ يجب أن يكون أكبر من صفر وبحد أقصى منزلتين عشريتين";
  } else {
    data.amount = input.amount;
  }

  if (input.transactionDate !== undefined) {
    if (!isValidDate(input.transactionDate)) {
      errors.transactionDate = "تاريخ المعاملة غير صحيح";
    } else {
      data.transactionDate = input.transactionDate;
    }
  }

  if (input.expectedSettlementDate !== undefined) {
    if (
      input.expectedSettlementDate !== null &&
      !isValidDate(input.expectedSettlementDate)
    ) {
      errors.expectedSettlementDate =
        "تاريخ التسوية المتوقع غير صحيح";
    } else {
      data.expectedSettlementDate = input.expectedSettlementDate;
    }
  }

  if (input.description !== undefined) {
    if (
      input.description !== null &&
      (typeof input.description !== "string" ||
        input.description.length > 2000)
    ) {
      errors.description = "الوصف يجب ألا يتجاوز 2000 حرف";
    } else {
      data.description = input.description;
    }
  }

  return {
    valid: Object.keys(errors).length === 0,
    errors,
    data,
  };
}

export function validateUpdateDebt(input) {
  const errors = {};
  const data = {};

  if (!input || typeof input !== "object" || Array.isArray(input)) {
    return {
      valid: false,
      errors: { body: "بيانات الطلب غير صحيحة" },
      data,
    };
  }

  const supplied = Object.keys(input).filter((key) =>
    allowedFields.includes(key)
  );

  const unknown = Object.keys(input).filter(
    (key) => !allowedFields.includes(key)
  );

  if (unknown.length > 0) {
    errors.fields = `حقول غير مسموح بها: ${unknown.join(", ")}`;
  }

  if (supplied.length === 0) {
    errors.body = "أرسل حقلاً واحداً على الأقل للتعديل";
  }

  if (input.contactId !== undefined) {
    if (
      typeof input.contactId !== "string" ||
      !UUID_REGEX.test(input.contactId)
    ) {
      errors.contactId = "معرّف جهة الاتصال غير صحيح";
    } else {
      data.contactId = input.contactId;
    }
  }

  if (input.type !== undefined) {
    if (!["LENT", "BORROWED"].includes(input.type)) {
      errors.type = "النوع يجب أن يكون LENT أو BORROWED";
    } else {
      data.type = input.type;
    }
  }

  if (input.amount !== undefined) {
    if (!isValidAmount(input.amount)) {
      errors.amount =
        "المبلغ يجب أن يكون أكبر من صفر وبحد أقصى منزلتين عشريتين";
    } else {
      data.amount = input.amount;
    }
  }

  if (input.transactionDate !== undefined) {
    if (!isValidDate(input.transactionDate)) {
      errors.transactionDate = "تاريخ المعاملة غير صحيح";
    } else {
      data.transactionDate = input.transactionDate;
    }
  }

  if (input.expectedSettlementDate !== undefined) {
    if (
      input.expectedSettlementDate !== null &&
      !isValidDate(input.expectedSettlementDate)
    ) {
      errors.expectedSettlementDate =
        "تاريخ التسوية المتوقع غير صحيح";
    } else {
      data.expectedSettlementDate = input.expectedSettlementDate;
    }
  }

  if (input.description !== undefined) {
    if (
      input.description !== null &&
      (typeof input.description !== "string" ||
        input.description.length > 2000)
    ) {
      errors.description = "الوصف يجب ألا يتجاوز 2000 حرف";
    } else {
      data.description = input.description;
    }
  }

  return {
    valid: Object.keys(errors).length === 0,
    errors,
    data,
  };
}
