const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function validateCreateContact(body = {}) {
  const data = {};
  const errors = {};
  const fullName = typeof body.fullName === "string" ? body.fullName.trim() : "";

  if (fullName.length < 2 || fullName.length > 100) {
    errors.fullName = "الاسم يجب أن يكون بين حرفين و100 حرف";
  } else data.fullName = fullName;

  if (body.phone !== undefined && body.phone !== null) {
    if (typeof body.phone !== "string" || body.phone.trim().length > 30) {
      errors.phone = "رقم الهاتف غير صالح";
    } else data.phone = body.phone.trim() || null;
  }

  if (body.email !== undefined && body.email !== null) {
    const email = typeof body.email === "string" ? body.email.trim() : "";
    if (typeof body.email !== "string" || (email !== "" && (!emailRegex.test(email) || email.length > 254))) {
      errors.email = "البريد الإلكتروني غير صالح";
    } else data.email = email.toLowerCase() || null;
  }

  if (body.notes !== undefined && body.notes !== null) {
    if (typeof body.notes !== "string" || body.notes.length > 2000) {
      errors.notes = "الملاحظات يجب ألا تتجاوز 2000 حرف";
    } else data.notes = body.notes.trim() || null;
  }

  return { valid: Object.keys(errors).length === 0, errors, data };
}

export function validateUpdateContact(body = {}) {
  const data = {};
  const errors = {};
  const allowed = ["fullName", "phone", "email", "notes"];
  const provided = allowed.filter((key) => Object.prototype.hasOwnProperty.call(body, key));

  if (provided.length === 0) errors.body = "أرسل حقلاً واحداً على الأقل للتعديل";

  if (Object.prototype.hasOwnProperty.call(body, "fullName")) {
    const name = typeof body.fullName === "string" ? body.fullName.trim() : "";
    if (name.length < 2 || name.length > 100) errors.fullName = "الاسم يجب أن يكون بين حرفين و100 حرف";
    else data.fullName = name;
  }

  if (Object.prototype.hasOwnProperty.call(body, "phone")) {
    if (body.phone === null) data.phone = null;
    else if (typeof body.phone !== "string" || body.phone.trim().length > 30) errors.phone = "رقم الهاتف غير صالح";
    else data.phone = body.phone.trim() || null;
  }

  if (Object.prototype.hasOwnProperty.call(body, "email")) {
    if (body.email === null) data.email = null;
    else {
      const email = typeof body.email === "string" ? body.email.trim() : "";
      if (typeof body.email !== "string" || (email !== "" && (!emailRegex.test(email) || email.length > 254))) errors.email = "البريد الإلكتروني غير صالح";
      else data.email = email.toLowerCase() || null;
    }
  }

  if (Object.prototype.hasOwnProperty.call(body, "notes")) {
    if (body.notes === null) data.notes = null;
    else if (typeof body.notes !== "string" || body.notes.length > 2000) errors.notes = "الملاحظات يجب ألا تتجاوز 2000 حرف";
    else data.notes = body.notes.trim() || null;
  }

  return { valid: Object.keys(errors).length === 0, errors, data };
}
