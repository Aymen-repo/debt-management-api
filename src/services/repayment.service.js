import prisma from "../config/database.js";

function toCents(value) {
  const match = /^(\d+)(?:\.(\d{1,2}))?$/.exec(String(value));
  if (!match) throw new Error("Invalid monetary value");
  return BigInt(match[1]) * 100n + BigInt((match[2] ?? "").padEnd(2, "0"));
}

function fromCents(cents) {
  return `${cents / 100n}.${String(cents % 100n).padStart(2, "0")}`;
}

function snapshot(item) {
  return {
    id: item.id,
    debtTransactionId: item.debtTransactionId,
    amount: item.amount.toString(),
    repaymentDate: item.repaymentDate,
    notes: item.notes,
    deletedAt: item.deletedAt,
  };
}

async function getActiveTotal(tx, debtId, excludeId) {
  const rows = await tx.repayment.findMany({
    where: {
      debtTransactionId: debtId,
      deletedAt: null,
      ...(excludeId ? { id: { not: excludeId } } : {}),
    },
    select: { amount: true },
  });
  return rows.reduce((sum, row) => sum + toCents(row.amount), 0n);
}

async function addAudit(tx, userId, repaymentId, action, oldValue, newValue) {
  await tx.auditLog.create({
    data: {
      userId,
      entityType: "REPAYMENT",
      entityId: repaymentId,
      action,
      oldValue,
      newValue,
    },
  });
}

async function createRepayment({ debtId, ownerId, amount, repaymentDate, notes }) {
  return prisma.$transaction(async (tx) => {
    const debt = await tx.debtTransaction.findFirst({
      where: { id: debtId, ownerId, deletedAt: null },
      select: { id: true, amount: true },
    });
    if (!debt) return { error: "DEBT_NOT_FOUND" };

    const debtCents = toCents(debt.amount);
    const paidCents = await getActiveTotal(tx, debtId);
    const requestedCents = toCents(amount);

    if (paidCents + requestedCents > debtCents) {
      return {
        error: "REPAYMENT_EXCEEDS_REMAINING",
        remainingAmount: fromCents(debtCents - paidCents),
      };
    }

    const repayment = await tx.repayment.create({
      data: {
        debtTransactionId: debtId,
        amount: fromCents(requestedCents),
        repaymentDate: repaymentDate ? new Date(repaymentDate) : new Date(),
        notes: notes ?? null,
      },
    });

    await addAudit(tx, ownerId, repayment.id, "CREATE", null, snapshot(repayment));
    return { repayment };
  }, { isolationLevel: "Serializable" });
}

async function listRepayments({ debtId, ownerId }) {
  const debt = await prisma.debtTransaction.findFirst({
    where: { id: debtId, ownerId, deletedAt: null },
    select: { id: true },
  });
  if (!debt) return { error: "DEBT_NOT_FOUND" };

  const repayments = await prisma.repayment.findMany({
    where: { debtTransactionId: debtId, deletedAt: null },
    orderBy: { repaymentDate: "desc" },
  });
  return { repayments };
}

async function updateRepayment({ repaymentId, ownerId, data }) {
  return prisma.$transaction(async (tx) => {
    const existing = await tx.repayment.findFirst({
      where: {
        id: repaymentId,
        deletedAt: null,
        debtTransaction: { ownerId, deletedAt: null },
      },
      include: { debtTransaction: { select: { amount: true } } },
    });
    if (!existing) return { error: "REPAYMENT_NOT_FOUND" };

    const amountCents = Object.hasOwn(data, "amount")
      ? toCents(data.amount)
      : toCents(existing.amount);
    const otherPaid = await getActiveTotal(tx, existing.debtTransactionId, repaymentId);
    const debtCents = toCents(existing.debtTransaction.amount);

    if (otherPaid + amountCents > debtCents) {
      return {
        error: "REPAYMENT_EXCEEDS_REMAINING",
        remainingAmount: fromCents(debtCents - otherPaid),
      };
    }

    const updated = await tx.repayment.update({
      where: { id: repaymentId },
      data: {
        ...(Object.hasOwn(data, "amount") ? { amount: fromCents(amountCents) } : {}),
        ...(Object.hasOwn(data, "repaymentDate") ? { repaymentDate: new Date(data.repaymentDate) } : {}),
        ...(Object.hasOwn(data, "notes") ? { notes: data.notes } : {}),
      },
    });

    await addAudit(tx, ownerId, repaymentId, "UPDATE", snapshot(existing), snapshot(updated));
    return { repayment: updated };
  }, { isolationLevel: "Serializable" });
}

async function archiveRepayment({ repaymentId, ownerId }) {
  return prisma.$transaction(async (tx) => {
    const existing = await tx.repayment.findFirst({
      where: {
        id: repaymentId,
        deletedAt: null,
        debtTransaction: { ownerId, deletedAt: null },
      },
    });
    if (!existing) return { error: "REPAYMENT_NOT_FOUND" };

    const archived = await tx.repayment.update({
      where: { id: repaymentId },
      data: { deletedAt: new Date() },
    });

    await addAudit(tx, ownerId, repaymentId, "ARCHIVE", snapshot(existing), snapshot(archived));
    return { repayment: archived };
  }, { isolationLevel: "Serializable" });
}

export { createRepayment, listRepayments, updateRepayment, archiveRepayment };
