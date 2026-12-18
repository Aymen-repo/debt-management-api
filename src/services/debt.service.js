
import prisma from "../config/database.js";

function decimalToCents(value) {
  const [whole, fraction = ""] = String(value).split(".");
  return BigInt(whole) * 100n + BigInt((fraction + "00").slice(0, 2));
}

function debtSnapshot(debt) {
  if (!debt) return null;

  return {
    id: debt.id,
    ownerId: debt.ownerId,
    contactId: debt.contactId,
    type: debt.type,
    amount: String(debt.amount),
    transactionDate: debt.transactionDate?.toISOString() ?? null,
    expectedSettlementDate: debt.expectedSettlementDate?.toISOString() ?? null,
    description: debt.description,
    deletedAt: debt.deletedAt?.toISOString() ?? null,
    createdAt: debt.createdAt?.toISOString() ?? null,
    updatedAt: debt.updatedAt?.toISOString() ?? null,
  };
}

async function addDebtAudit(tx, userId, debtId, action, oldValue, newValue) {
  await tx.auditLog.create({
    data: {
      userId,
      entityType: "DEBT",
      entityId: debtId,
      action,
      oldValue,
      newValue,
    },
  });
}

export async function createDebt(ownerId, data) {
  return prisma.$transaction(async (tx) => {
    const contact = await tx.contact.findFirst({
      where: {
        id: data.contactId,
        ownerId,
        deletedAt: null,
      },
      select: { id: true },
    });

    if (!contact) return { contactNotFound: true };

    const debt = await tx.debtTransaction.create({
      data: {
        ownerId,
        contactId: data.contactId,
        type: data.type,
        amount: String(data.amount),
        transactionDate: data.transactionDate
          ? new Date(data.transactionDate)
          : new Date(),
        expectedSettlementDate: data.expectedSettlementDate
          ? new Date(data.expectedSettlementDate)
          : null,
        description: data.description ?? null,
      },
      include: {
        contact: {
          select: {
            id: true,
            fullName: true,
            phone: true,
            email: true,
          },
        },
      },
    });

    await addDebtAudit(
      tx,
      ownerId,
      debt.id,
      "CREATE",
      null,
      debtSnapshot(debt)
    );

    return { debt };
  });
}

export async function getDebts(ownerId) {
  return prisma.debtTransaction.findMany({
    where: {
      ownerId,
      deletedAt: null,
    },
    orderBy: {
      transactionDate: "desc",
    },
    include: {
      contact: {
        select: {
          id: true,
          fullName: true,
          phone: true,
          email: true,
        },
      },
    },
  });
}

export async function getDebtById(ownerId, debtId) {
  return prisma.debtTransaction.findFirst({
    where: {
      id: debtId,
      ownerId,
      deletedAt: null,
    },
    include: {
      contact: {
        select: {
          id: true,
          fullName: true,
          phone: true,
          email: true,
        },
      },
      repayments: {
        where: {
          deletedAt: null,
        },
        orderBy: {
          repaymentDate: "desc",
        },
      },
    },
  });
}

export async function updateDebt(ownerId, debtId, data) {
  return prisma.$transaction(
    async (tx) => {
      const existing = await tx.debtTransaction.findFirst({
        where: {
          id: debtId,
          ownerId,
          deletedAt: null,
        },
      });

      if (!existing) return { notFound: true };

      if (data.contactId) {
        const contact = await tx.contact.findFirst({
          where: {
            id: data.contactId,
            ownerId,
            deletedAt: null,
          },
          select: { id: true },
        });

        if (!contact) return { contactNotFound: true };
      }

      if (data.amount !== undefined) {
        const repayments = await tx.repayment.aggregate({
          where: {
            debtTransactionId: debtId,
            deletedAt: null,
          },
          _sum: {
            amount: true,
          },
        });

        const totalRepaid = repayments._sum.amount ?? "0";

        if (
          decimalToCents(data.amount) <
          decimalToCents(totalRepaid)
        ) {
          return { amountTooLow: true };
        }
      }

      const updateData = {};

      if (data.contactId !== undefined) {
        updateData.contactId = data.contactId;
      }

      if (data.type !== undefined) {
        updateData.type = data.type;
      }

      if (data.amount !== undefined) {
        updateData.amount = String(data.amount);
      }

      if (data.transactionDate !== undefined) {
        updateData.transactionDate = new Date(data.transactionDate);
      }

      if (data.expectedSettlementDate !== undefined) {
        updateData.expectedSettlementDate =
          data.expectedSettlementDate
            ? new Date(data.expectedSettlementDate)
            : null;
      }

      if (data.description !== undefined) {
        updateData.description = data.description;
      }

      const updated = await tx.debtTransaction.update({
        where: { id: debtId },
        data: updateData,
      });

      await addDebtAudit(
        tx,
        ownerId,
        debtId,
        "UPDATE",
        debtSnapshot(existing),
        debtSnapshot(updated)
      );

      const debt = await tx.debtTransaction.findFirst({
        where: {
          id: debtId,
          ownerId,
          deletedAt: null,
        },
        include: {
          contact: {
            select: {
              id: true,
              fullName: true,
              phone: true,
              email: true,
            },
          },
          repayments: {
            where: {
              deletedAt: null,
            },
            orderBy: {
              repaymentDate: "desc",
            },
          },
        },
      });

      return { debt };
    },
    {
      isolationLevel: "Serializable",
    }
  );
}

// ========================================
// Permanent Delete Debt
// ========================================

export async function deleteDebt(ownerId, debtId) {
  return prisma.$transaction(
    async (tx) => {
      const existing = await tx.debtTransaction.findFirst({
        where: {
          id: debtId,
          ownerId,
        },
        include: {
          repayments: true,
        },
      });

      if (!existing) return false;

      const snapshot = {
        ...debtSnapshot(existing),
        repayments: existing.repayments.map((repayment) => ({
          id: repayment.id,
          amount: String(repayment.amount),
          repaymentDate: repayment.repaymentDate?.toISOString() ?? null,
          notes: repayment.notes,
        })),
      };

      // Keep the audit record before permanently deleting the debt.
      await addDebtAudit(
        tx,
        ownerId,
        debtId,
        "DELETE",
        snapshot,
        null
      );

      // Repayments are deleted automatically through onDelete: Cascade.
      await tx.debtTransaction.delete({
        where: {
          id: debtId,
        },
      });

      return true;
    },
    {
      isolationLevel: "Serializable",
    }
  );
}
