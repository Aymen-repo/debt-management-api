import prisma from "../config/database.js";

export async function getAuditLogs(userId, page = 1, limit = 20) {
  const skip = (page - 1) * limit;

  const [logs, total] = await prisma.$transaction([
    prisma.auditLog.findMany({
      where: { userId },
      orderBy: { createdAt: "desc" },
      skip,
      take: limit,
    }),
    prisma.auditLog.count({
      where: { userId },
    }),
  ]);

  return {
    logs,
    pagination: {
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit),
    },
  };
}

export async function getAuditLogById(userId, logId) {
  return prisma.auditLog.findFirst({
    where: {
      id: logId,
      userId,
    },
  });
}
