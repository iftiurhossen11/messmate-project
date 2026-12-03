export type CsvValue = string | number | boolean | null | undefined;

export function serializeCsvRows(rows: readonly (readonly CsvValue[])[]) {
  return rows
    .map((row) =>
      row
        .map((value) => {
          let text = value === null || value === undefined ? '' : String(value);
          if (typeof value === 'string' && /^[\t\r\n ]*[=+\-@]/.test(value)) {
            text = `'${text}`;
          }
          return `"${text.replaceAll('"', '""')}"`;
        })
        .join(','),
    )
    .join('\r\n');
}

type MonthlyReportCsvData = {
  year: number;
  month: number;
  totals: {
    mealChargesPaisa: number;
    depositsPaisa: number;
    expensesPaisa: number;
    balancePaisa: number;
    outstandingDuesPaisa: number;
  };
  members: {
    name: string;
    mealChargePaisa: number;
    depositsPaisa: number;
    duePaisa: number;
  }[];
};

function taka(paisa: number) {
  return (paisa / 100).toFixed(2);
}

export function createMonthlyReportCsv(report: MonthlyReportCsvData) {
  const rows: CsvValue[][] = [
    ['MessMate monthly report', `${report.year}-${String(report.month).padStart(2, '0')}`],
    [],
    ['Metric', 'Amount (BDT)'],
    ['Meal charges', taka(report.totals.mealChargesPaisa)],
    ['Deposits', taka(report.totals.depositsPaisa)],
    ['Expenses', taka(report.totals.expensesPaisa)],
    ['Current balance', taka(report.totals.balancePaisa)],
    ['Outstanding dues', taka(report.totals.outstandingDuesPaisa)],
    [],
    ['Member', 'Meal charges (BDT)', 'Deposits (BDT)', 'Due (BDT)'],
    ...report.members.map((member) => [
      member.name,
      taka(member.mealChargePaisa),
      taka(member.depositsPaisa),
      taka(member.duePaisa),
    ]),
  ];

  return `\uFEFF${serializeCsvRows(rows)}`;
}
