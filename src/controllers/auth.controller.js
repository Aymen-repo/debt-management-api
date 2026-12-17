import {
  registerUser,
  loginUser,
} from "../services/auth.service.js";

import {
  validateRegister,
  validateLogin,
} from "../validators/auth.validator.js";

export async function register(req, res) {
  const validation = validateRegister(req.body);

  if (!validation.valid) {
    return res.status(400).json({
      success: false,
      message: "بيانات التسجيل غير صالحة",
      errors: validation.errors,
    });
  }

  try {
    const result = await registerUser(validation.data);

    if (result.conflict) {
      return res.status(409).json({
        success: false,
        message: "هذا البريد الإلكتروني مسجل مسبقاً",
      });
    }

    return res.status(201).json({
      success: true,
      message: "تم إنشاء الحساب بنجاح",
      data: result,
    });
  } catch (error) {
    if (error.code === "P2002") {
      return res.status(409).json({
        success: false,
        message: "هذا البريد الإلكتروني مسجل مسبقاً",
      });
    }

    console.error("Register error:", error);

    return res.status(500).json({
      success: false,
      message: "حدث خطأ أثناء إنشاء الحساب",
    });
  }
}

export async function login(req, res) {
  const validation = validateLogin(req.body);

  if (!validation.valid) {
    return res.status(400).json({
      success: false,
      message: "بيانات الدخول غير صالحة",
      errors: validation.errors,
    });
  }

  try {
    const result = await loginUser(validation.data);

    if (!result) {
      return res.status(401).json({
        success: false,
        message: "البريد الإلكتروني أو كلمة المرور غير صحيحة",
      });
    }

    return res.status(200).json({
      success: true,
      message: "تم تسجيل الدخول بنجاح",
      data: result,
    });
  } catch (error) {
    console.error("Login error:", error);

    return res.status(500).json({
      success: false,
      message: "حدث خطأ أثناء تسجيل الدخول",
    });
  }
}
