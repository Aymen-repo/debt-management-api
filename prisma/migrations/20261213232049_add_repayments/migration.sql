-- CreateTable
CREATE TABLE "Repayment" (
    "id" UUID NOT NULL,
    "debtTransactionId" UUID NOT NULL,
    "amount" DECIMAL(14,2) NOT NULL,
    "repaymentDate" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "notes" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "deletedAt" TIMESTAMP(3),

    CONSTRAINT "Repayment_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "Repayment_debtTransactionId_idx" ON "Repayment"("debtTransactionId");

-- CreateIndex
CREATE INDEX "Repayment_debtTransactionId_deletedAt_idx" ON "Repayment"("debtTransactionId", "deletedAt");

-- AddForeignKey
ALTER TABLE "Repayment" ADD CONSTRAINT "Repayment_debtTransactionId_fkey" FOREIGN KEY ("debtTransactionId") REFERENCES "DebtTransaction"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
