import prisma from "../config/database.js";

// Convert a decimal amount to integer cents.
function decimalToCents(value) {
  const [whole, fraction = ""] = String(value).split(".");
  return (
    BigInt(whole) * 100n +
    BigInt((fraction + "00").slice(0, 2))
  );
}

// Convert integer cents to a decimal string.
function centsToDecimal(cents) {
  const negative = cents < 0n;
  const absolute = negative ? -cents : cents;
  const whole = absolute / 100n;
  const fraction = String(absolute % 100n).padStart(2, "0");

  return `${negative ? "-" : ""}${whole}.${fraction}`;
}

function calculateBalances(debts) {
  let totalLent = 0n;
  let totalBorrowed = 0n;
  let totalLentRepaid = 0n;
  let totalBorrowedRepaid = 0n;

  for (const debt of debts) {
    const amount = decimalToCents(debt.amount);
    let repaid = 0n;

    for (const repayment of debt.repayments) {
      repaid += decimalToCents(repayment.amount);
    }

    if (debt.type === "LENT") {
      totalLent += amount;
      totalLentRepaid += repaid;
    } else if (debt.type === "BORROWED") {
      totalBorrowed += amount;
      totalBorrowedRepaid += repaid;
    }
  }

  const outstandingLent = totalLent - totalLentRepaid;
  const outstandingBorrowed = totalBorrowed - totalBorrowedRepaid;
  const netBalance = outstandingLent - outstandingBorrowed;

  return {
    totalLent: centsToDecimal(totalLent),
    totalBorrowed: centsToDecimal(totalBorrowed),
    totalLentRepaid: centsToDecimal(totalLentRepaid),
    totalBorrowedRepaid: centsToDecimal(totalBorrowedRepaid),
    outstandingLent: centsToDecimal(outstandingLent),
    outstandingBorrowed: centsToDecimal(outstandingBorrowed),
    netBalance: centsToDecimal(netBalance),
  };
}

async function getUserDebts(ownerId) {
  return prisma.debtTransaction.findMany({
    where: {
      ownerId,
      deletedAt: null,
    },
    include: {
      repayments: {
        where: {
          deletedAt: null,
        },
        select: {
          amount: true,
        },
      },
    },
  });
}

export async function getDashboardSummary(ownerId) {
  const debts = await getUserDebts(ownerId);

  return {
    currency: "DZD",
    ...calculateBalances(debts),
    totalDebts: debts.length,
  };
}

export async function getContactBalances(ownerId) {
  const [contacts, debts] = await Promise.all([
    prisma.contact.findMany({
      where: {
        ownerId,
        deletedAt: null,
      },
      select: {
        id: true,
        fullName: true,
        phone: true,
        email: true,
      },
      orderBy: {
        fullName: "asc",
      },
    }),
    getUserDebts(ownerId),
  ]);

  return contacts.map((contact) => {
    const contactDebts = debts.filter(
      (debt) => debt.contactId === contact.id
    );

    return {
      contact: {
        id: contact.id,
        fullName: contact.fullName,
        phone: contact.phone,
        email: contact.email,
      },
      currency: "DZD",
      ...calculateBalances(contactDebts),
      totalDebts: contactDebts.length,
    };
  });
}

export async function getContactBalance(ownerId, contactId) {
  const contact = await prisma.contact.findFirst({
    where: {
      id: contactId,
      ownerId,
      deletedAt: null,
    },
    select: {
      id: true,
      fullName: true,
      phone: true,
      email: true,
    },
  });

  if (!contact) {
    return null;
  }

  const debts = await prisma.debtTransaction.findMany({
    where: {
      ownerId,
      contactId,
      deletedAt: null,
    },
    include: {
      repayments: {
        where: {
          deletedAt: null,
        },
        select: {
          amount: true,
        },
      },
    },
    orderBy: {
      transactionDate: "desc",
    },
  });

  return {
    contact,
    currency: "DZD",
    ...calculateBalances(debts),
    totalDebts: debts.length,
  };
}
