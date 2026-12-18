-- DropForeignKey
ALTER TABLE "DebtTransaction" DROP CONSTRAINT "DebtTransaction_contactId_fkey";

-- DropForeignKey
ALTER TABLE "Repayment" DROP CONSTRAINT "Repayment_debtTransactionId_fkey";

-- AddForeignKey
ALTER TABLE "DebtTransaction" ADD CONSTRAINT "DebtTransaction_contactId_fkey" FOREIGN KEY ("contactId") REFERENCES "Contact"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Repayment" ADD CONSTRAINT "Repayment_debtTransactionId_fkey" FOREIGN KEY ("debtTransactionId") REFERENCES "DebtTransaction"("id") ON DELETE CASCADE ON UPDATE CASCADE;
