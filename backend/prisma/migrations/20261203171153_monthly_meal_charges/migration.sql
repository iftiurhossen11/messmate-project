-- CreateTable
CREATE TABLE "MonthlyMealCharge" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "messId" TEXT NOT NULL,
    "memberId" TEXT NOT NULL,
    "year" INTEGER NOT NULL,
    "month" INTEGER NOT NULL,
    "amountPaisa" INTEGER NOT NULL,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL,
    CONSTRAINT "MonthlyMealCharge_messId_fkey" FOREIGN KEY ("messId") REFERENCES "Mess" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "MonthlyMealCharge_memberId_fkey" FOREIGN KEY ("memberId") REFERENCES "MessMember" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateIndex
CREATE INDEX "MonthlyMealCharge_messId_year_month_idx" ON "MonthlyMealCharge"("messId", "year", "month");

-- CreateIndex
CREATE UNIQUE INDEX "MonthlyMealCharge_messId_memberId_year_month_key" ON "MonthlyMealCharge"("messId", "memberId", "year", "month");
