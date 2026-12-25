import ExcelJS from "exceljs";
import { computeYear } from "@/lib/calc";
import { MONTHS, dayKeys } from "@/lib/months";
import { loadState } from "@/lib/store";
import type { PersonType } from "@/lib/types";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const TYPE_LABEL: Record<PersonType, string> = {
  COMPANY: "Company",
  BAHAR: "Bahar",
  SIR_EXTRA: "Sir Extra",
};

const C = {
  dark: "FF0B3B2E",
  emerald: "FF0E7A5F",
  emeraldSoft: "FFE6F5EF",
  amberSoft: "FFFDF1D8",
  violetSoft: "FFF0EAFE",
  skySoft: "FFE3F3FD",
  line: "FFD5E3DD",
  text: "FF10231C",
  muted: "FF51635B",
  total: "FFF3F7F5",
};

const NUM_FMT = "#,##0";
const INR_FMT = '"₹"#,##0';
const INR2_FMT = '"₹"#,##0.00';

function thin(): Partial<ExcelJS.Borders> {
  const side: ExcelJS.Border = { style: "thin", color: { argb: C.line } };
  return { top: side, left: side, bottom: side, right: side };
}

function styleHeaderRow(row: ExcelJS.Row, fill = C.emerald): void {
  row.height = 26;
  row.eachCell({ includeEmpty: true }, (cell) => {
    cell.font = { bold: true, color: { argb: "FFFFFFFF" }, size: 10 };
    cell.fill = { type: "pattern", pattern: "solid", fgColor: { argb: fill } };
    cell.alignment = { vertical: "middle", horizontal: "center", wrapText: true };
    cell.border = thin();
  });
}

function titleRow(sheet: ExcelJS.Worksheet, lastCol: number, text: string): void {
  sheet.mergeCells(1, 1, 1, lastCol);
  const cell = sheet.getCell(1, 1);
  cell.value = text;
  cell.font = { bold: true, size: 13, color: { argb: "FFFFFFFF" } };
  cell.fill = { type: "pattern", pattern: "solid", fgColor: { argb: C.dark } };
  cell.alignment = { vertical: "middle", horizontal: "left", indent: 1 };
  sheet.getRow(1).height = 30;
}

export async function GET() {
  try {
    const state = await loadState();
    const year = computeYear(state);

    const wb = new ExcelJS.Workbook();
    wb.creator = "Om Infra Banetha";
    wb.title = "Mess Hisab Daily 2026-27";
    wb.created = new Date();

    // ---------------------------------------------------------------- Summary
    const summary = wb.addWorksheet("Summary", {
      views: [{ state: "frozen", xSplit: 1, ySplit: 2 }],
    });
    const summaryHeaders = [
      "Mahina",
      "Company thali",
      "Bahar thali",
      "Sir Extra thali",
      "Kul thali",
      "Pichla bacha",
      "Company se aaya",
      "Extra se mila",
      "Cook ko diya",
      "Wapas mila",
      "Bacha paisa",
      "Lena baaki",
      "Ration kharcha",
      "Per thali",
      "Cook ke paas",
      "Company se lena",
    ];
    titleRow(summary, summaryHeaders.length, "Mahine ka Hisab (sab apne aap) — Om Infra Banetha");
    const sHead = summary.getRow(2);
    sHead.values = summaryHeaders;
    styleHeaderRow(sHead);

    year.months.forEach((m, i) => {
      const row = summary.getRow(3 + i);
      row.values = [
        m.label,
        m.companyThali,
        m.baharThali,
        m.sirExtraThali,
        m.kulThali,
        m.prevCash,
        m.companyReceived,
        m.extraReceived,
        m.cookGiven,
        m.cookReturned,
        m.remainingCash,
        m.receivable,
        m.rationExpense,
        m.perThali,
        m.cookHas,
        m.companyPending,
      ];
      row.eachCell({ includeEmpty: true }, (cell, col) => {
        cell.border = thin();
        if (col === 1) {
          cell.font = { bold: true, color: { argb: C.text } };
          cell.alignment = { horizontal: "left" };
        } else if (col <= 5) {
          cell.numFmt = NUM_FMT;
        } else if (col === 14) {
          cell.numFmt = INR2_FMT;
        } else {
          cell.numFmt = INR_FMT;
        }
        if (i === 0 && col === 1) cell.note = "Pehla mahina — opening cash se shuru";
      });
    });

    const t = year.total;
    const totalRow = summary.getRow(3 + year.months.length);
    totalRow.values = [
      "TOTAL",
      t.companyThali,
      t.baharThali,
      t.sirExtraThali,
      t.kulThali,
      t.prevCash,
      t.companyReceived,
      t.extraReceived,
      t.cookGiven,
      t.cookReturned,
      t.remainingCash,
      t.receivable,
      t.rationExpense,
      t.perThali,
      t.cookHas,
      t.companyPending,
    ];
    totalRow.eachCell({ includeEmpty: true }, (cell, col) => {
      cell.font = { bold: true, color: { argb: C.dark } };
      cell.fill = { type: "pattern", pattern: "solid", fgColor: { argb: C.emeraldSoft } };
      cell.border = thin();
      if (col === 1) cell.alignment = { horizontal: "left" };
      else if (col <= 5) cell.numFmt = NUM_FMT;
      else if (col === 14) cell.numFmt = INR2_FMT;
      else cell.numFmt = INR_FMT;
    });

    summary.columns = [
      { width: 10 },
      { width: 13 },
      { width: 11 },
      { width: 13 },
      { width: 10 },
      { width: 13 },
      { width: 15 },
      { width: 13 },
      { width: 12 },
      { width: 12 },
      { width: 13 },
      { width: 12 },
      { width: 13 },
      { width: 10 },
      { width: 13 },
      { width: 16 },
    ];

    // ---------------------------------------------------------------- Setting
    const setting = wb.addWorksheet("Setting");
    titleRow(setting, 3, "Setting — Om Infra Banetha");
    const stHead = setting.getRow(3);
    stHead.values = ["Mahina", "Bahar rate", "Sir Extra rate"];
    styleHeaderRow(stHead);
    MONTHS.forEach((info, i) => {
      const row = setting.getRow(4 + i);
      const month = state.months[info.key];
      row.values = [info.label, month?.rates.bahar ?? 0, month?.rates.sirExtra ?? 0];
      row.eachCell({ includeEmpty: true }, (cell, col) => {
        cell.border = thin();
        if (col > 1) cell.numFmt = INR_FMT;
      });
    });
    const settingExtras: Array<[string, string | number, string]> = [
      ["Pehla bacha paisa", state.openingCash, INR_FMT],
      ["Company ka rate (per thali)", state.companyRate, INR_FMT],
      ["Sir Extra ka paisa company degi?", state.sirExtraPaidByCompany ? "Haan" : "Nahi", "@"],
    ];
    settingExtras.forEach(([label, value, fmt], i) => {
      const row = setting.getRow(5 + MONTHS.length + i);
      row.values = [label, value];
      row.getCell(1).font = { bold: true, color: { argb: C.text } };
      row.getCell(2).numFmt = fmt;
      row.getCell(1).border = thin();
      row.getCell(2).border = thin();
    });
    setting.columns = [{ width: 34 }, { width: 16 }, { width: 18 }];
    setting.getCell(5 + MONTHS.length + 3, 1).value =
      "Note: rate aur setting badalne par poori Summary apne aap badal jaati hai.";
    setting.getCell(5 + MONTHS.length + 3, 1).font = {
      italic: true,
      color: { argb: C.muted },
    };

    // -------------------------------------------------------------------- Log
    const log = wb.addWorksheet("Log", {
      views: [{ state: "frozen", ySplit: 2 }],
    });
    titleRow(log, 3, "Log — Sab khane walon ke naam");
    const lHead = log.getRow(2);
    lHead.values = ["Naam", "Type (Company / Bahar / Sir Extra)", "Status"];
    styleHeaderRow(lHead);
    state.people.forEach((p, i) => {
      const row = log.getRow(3 + i);
      row.values = [p.name, TYPE_LABEL[p.type], p.active ? "Active" : "Inactive"];
      row.eachCell({ includeEmpty: true }, (cell) => {
        cell.border = thin();
      });
    });
    log.columns = [{ width: 26 }, { width: 32 }, { width: 12 }];

    // ------------------------------------------------------------ Month sheets
    for (const m of year.months) {
      const info = m.info;
      const keys = dayKeys(info);
      const lastCol = 7 + keys.length;
      const sheet = wb.addWorksheet(info.label, {
        views: [{ state: "frozen", xSplit: 7, ySplit: 2 }],
      });
      titleRow(sheet, lastCol, `Haazri ${info.label}: roz ki thali likhein`);

      const head = sheet.getRow(2);
      head.values = [
        "Naam",
        "Type",
        "Kul Thali",
        "Is mahine ka Paisa",
        "Pichla Baaki",
        "Paisa Mila",
        "Kul Baaki",
        ...keys.map((k) => Number(k)),
      ];
      styleHeaderRow(head);

      const firstDataRow = 3;
      m.people.forEach((p, i) => {
        const row = sheet.getRow(firstDataRow + i);
        const att = m.month.attendance[p.id] ?? {};
        row.values = [
          p.name,
          TYPE_LABEL[p.type],
          p.thali,
          p.bill,
          p.prevDue,
          p.paid,
          p.due,
          ...keys.map((k) => {
            const qty = att[k] ?? 0;
            return qty > 0 ? qty : null;
          }),
        ];
        row.eachCell({ includeEmpty: true }, (cell, col) => {
          cell.border = thin();
          if (col >= 3 && col <= 5) cell.numFmt = col === 3 ? NUM_FMT : INR_FMT;
          if (col === 6 || col === 7) cell.numFmt = INR_FMT;
          if (col >= 8) cell.alignment = { horizontal: "center" };
          if (col === 6 && !p.selfPay) cell.value = null;
          if (col === 7) cell.font = { bold: true, color: { argb: p.due > 0 ? "FFB42318" : C.text } };
        });
      });

      // Daily totals block (same rows as the workbook).
      const totalsStart = firstDataRow + m.people.length + 1;
      const totalRows: Array<{
        label: string;
        pick: (d: (typeof m.dayTotals)[number]) => number;
        fill: string;
      }> = [
        { label: "Company thali (roz)", pick: (d) => d.company, fill: C.emeraldSoft },
        { label: "Bahar thali (roz)", pick: (d) => d.bahar, fill: C.amberSoft },
        { label: "Sir Extra thali (roz)", pick: (d) => d.sirExtra, fill: C.violetSoft },
        { label: "Kul thali (roz)", pick: (d) => d.total, fill: C.skySoft },
      ];
      totalRows.forEach((tr, i) => {
        const row = sheet.getRow(totalsStart + i);
        sheet.mergeCells(totalsStart + i, 1, totalsStart + i, 2);
        row.getCell(1).value = tr.label;
        row.getCell(3).value = m.dayTotals.reduce((a, d) => a + tr.pick(d), 0);
        m.dayTotals.forEach((d, di) => {
          row.getCell(8 + di).value = tr.pick(d);
        });
        for (let col = 1; col <= lastCol; col++) {
          const cell = row.getCell(col);
          cell.fill = { type: "pattern", pattern: "solid", fgColor: { argb: tr.fill } };
          cell.border = thin();
          cell.font = { bold: true, color: { argb: C.text } };
          if (col === 1) cell.alignment = { horizontal: "left" };
          else if (col >= 3) {
            cell.alignment = { horizontal: "center" };
            cell.numFmt = NUM_FMT;
          }
        }
      });

      // Finance summary for the month.
      const finStart = totalsStart + totalRows.length + 1;
      sheet.mergeCells(finStart, 1, finStart, 7);
      const finTitle = sheet.getCell(finStart, 1);
      finTitle.value = "Is mahine ka hisab (paisa)";
      finTitle.font = { bold: true, color: { argb: "FFFFFFFF" } };
      finTitle.fill = { type: "pattern", pattern: "solid", fgColor: { argb: C.dark } };
      finTitle.alignment = { vertical: "middle", indent: 1 };
      const finRows: Array<[string, number, string]> = [
        ["Company ka bill", m.companyBill, INR_FMT],
        ["Company se aaya", m.companyReceived, INR_FMT],
        ["Company se lena", m.companyPending, INR_FMT],
        ["Extra se mila (Bahar + Sir)", m.extraReceived, INR_FMT],
        ["Pichla bacha paisa", m.prevCash, INR_FMT],
        ["Cook ko diya", m.cookGiven, INR_FMT],
        ["Wapas mila", m.cookReturned, INR_FMT],
        [
          m.rationAuto ? "Ration kharcha (auto)" : "Ration kharcha (manual)",
          m.rationExpense,
          INR_FMT,
        ],
        ["Per thali", m.perThali, INR2_FMT],
        ["Bacha paisa", m.remainingCash, INR_FMT],
        ["Cook ke paas", m.cookHas, INR_FMT],
        ["Lena baaki (Bahar + Sir)", m.receivable, INR_FMT],
      ];
      finRows.forEach(([label, value, fmt], i) => {
        const row = sheet.getRow(finStart + 1 + i);
        sheet.mergeCells(finStart + 1 + i, 1, finStart + 1 + i, 6);
        row.getCell(1).value = label;
        row.getCell(7).value = value;
        row.getCell(1).font = { color: { argb: C.text } };
        row.getCell(7).numFmt = fmt;
        row.getCell(7).font = { bold: true, color: { argb: C.text } };
        for (let col = 1; col <= 7; col++) row.getCell(col).border = thin();
      });

      sheet.columns = [
        { width: 22 },
        { width: 11 },
        { width: 9 },
        { width: 15 },
        { width: 13 },
        { width: 12 },
        { width: 12 },
        ...keys.map(() => ({ width: 4.5 })),
      ];
    }

    const buffer = await wb.xlsx.writeBuffer();
    const bytes = new Uint8Array(buffer as unknown as ArrayBuffer);

    return new Response(bytes, {
      status: 200,
      headers: {
        "Content-Type":
          "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        "Content-Disposition":
          'attachment; filename="Mess_Hisab_Daily_2026_27.xlsx"',
        "Cache-Control": "no-store",
      },
    });
  } catch (error) {
    console.error("GET /api/export failed", error);
    return new Response(JSON.stringify({ error: "Excel export nahi hua." }), {
      status: 500,
      headers: { "Content-Type": "application/json" },
    });
  }
}
