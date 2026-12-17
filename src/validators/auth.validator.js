const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function validateRegister(body = {}) {
  const fullName = typeof body.fullName === "string"
    ? body.fullName.trim()
    : "";

  const email = typeof body.email === "string"
    ? body.email.trim().toLowerCase()
    : "";

  const password = typeof body.password === "string"
    ? body.password
    : "";

  const errors = {};

  if (fullName.length < 2 || fullName.length > 100) {
    errors.fullName = "الاسم يجب أن يكون بين حرفين و100 حرف";
  }

  if (!emailRegex.test(email) || email.length > 254) {
    errors.email = "البريد الإلكتروني غير صالح";
  }

  if (password.length < 8 || Buffer.byteLength(password, "utf8") > 72) {
    errors.password = "كلمة المرور يجب أن تكون 8 أحرف على الأقل وبحد أقصى 72 بايت";
  }

  return {
    valid: Object.keys(errors).length === 0,
    errors,
    data: { fullName, email, password },
  };
}

export function validateLogin(body = {}) {
  const email = typeof body.email === "string"
    ? body.email.trim().toLowerCase()
    : "";

  const password = typeof body.password === "string"
    ? body.password
    : "";

  const errors = {};

  if (!emailRegex.test(email) || email.length > 254) {
    errors.email = "البريد الإلكتروني غير صالح";
  }

  if (!password || Buffer.byteLength(password, "utf8") > 72) {
    errors.password = "كلمة المرور غير صالحة";
  }

  return {
    valid: Object.keys(errors).length === 0,
    errors,
    data: { email, password },
  };
}
