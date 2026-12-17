-- CreateEnum
CREATE TYPE "DebtType" AS ENUM ('LENT', 'BORROWED');

-- CreateTable
CREATE TABLE "DebtTransaction" (
    "id" UUID NOT NULL,
    "ownerId" UUID NOT NULL,
    "contactId" UUID NOT NULL,
    "type" "DebtType" NOT NULL,
    "amount" DECIMAL(14,2) NOT NULL,
    "transactionDate" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "expectedSettlementDate" TIMESTAMP(3),
    "description" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "deletedAt" TIMESTAMP(3),

    CONSTRAINT "DebtTransaction_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "DebtTransaction_ownerId_idx" ON "DebtTransaction"("ownerId");

-- CreateIndex
CREATE INDEX "DebtTransaction_contactId_idx" ON "DebtTransaction"("contactId");

-- CreateIndex
CREATE INDEX "DebtTransaction_ownerId_deletedAt_idx" ON "DebtTransaction"("ownerId", "deletedAt");

-- CreateIndex
CREATE INDEX "DebtTransaction_ownerId_transactionDate_idx" ON "DebtTransaction"("ownerId", "transactionDate");

-- AddForeignKey
ALTER TABLE "DebtTransaction" ADD CONSTRAINT "DebtTransaction_ownerId_fkey" FOREIGN KEY ("ownerId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "DebtTransaction" ADD CONSTRAINT "DebtTransaction_contactId_fkey" FOREIGN KEY ("contactId") REFERENCES "Contact"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
