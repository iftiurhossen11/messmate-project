import { createMonthlyReportCsv, serializeCsvRows } from './csv.js';

describe('CSV report exports', () => {
  it('quotes delimiters and neutralizes spreadsheet formulas in text', () => {
    expect(
      serializeCsvRows([
        ['Member', 'Note', 'Balance'],
        ['=SUM(A1:A2)', 'Lunch, "shared"', -12.5],
      ]),
    ).toBe(
      '"Member","Note","Balance"\r\n"\'=SUM(A1:A2)","Lunch, ""shared""","-12.5"',
    );
  });

  it('includes the period, totals, and member balances in a UTF-8 CSV', () => {
    const csv = createMonthlyReportCsv({
      year: 2026,
      month: 12,
      totals: {
        mealChargesPaisa: 125000,
        depositsPaisa: 50000,
        expensesPaisa: 20000,
        balancePaisa: 30000,
        outstandingDuesPaisa: 75000,
      },
      members: [
        {
          name: 'Test Member',
          mealChargePaisa: 125000,
          depositsPaisa: 50000,
          duePaisa: 75000,
        },
      ],
    });

    expect(csv.startsWith('\uFEFF')).toBe(true);
    expect(csv).toContain('"MessMate monthly report","2026-12"');
    expect(csv).toContain('"Test Member","1250.00","500.00","750.00"');
  });
});
