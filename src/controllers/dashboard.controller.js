import {
  getDashboardSummary,
  getContactBalances,
  getContactBalance,
} from "../services/dashboard.service.js";

const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export async function getDashboardSummaryController(req, res) {
  try {
    const summary = await getDashboardSummary(req.user.id);

    return res.status(200).json({
      success: true,
      data: summary,
    });
  } catch (error) {
    console.error("Dashboard summary error:", error);
    return res.status(500).json({
      success: false,
      message: "حدث خطأ داخلي في الخادم",
    });
  }
}

export async function getContactBalancesController(req, res) {
  try {
    const contacts = await getContactBalances(req.user.id);

    return res.status(200).json({
      success: true,
      data: contacts,
    });
  } catch (error) {
    console.error("Contact balances error:", error);
    return res.status(500).json({
      success: false,
      message: "حدث خطأ داخلي في الخادم",
    });
  }
}

export async function getContactBalanceController(req, res) {
  const { contactId } = req.params;

  if (!UUID_REGEX.test(contactId)) {
    return res.status(400).json({
      success: false,
      message: "معرّف جهة الاتصال غير صحيح",
    });
  }

  try {
    const result = await getContactBalance(req.user.id, contactId);

    if (!result) {
      return res.status(404).json({
        success: false,
        message: "جهة الاتصال غير موجودة",
      });
    }

    return res.status(200).json({
      success: true,
      data: result,
    });
  } catch (error) {
    console.error("Contact balance error:", error);
    return res.status(500).json({
      success: false,
      message: "حدث خطأ داخلي في الخادم",
    });
  }
}
