import { strToU8, zipSync } from "fflate";
import type { Expense } from "../store/ExpenseContext";
import { formatAmount } from "./format";

export type ExportPeriod = 'all' | 'date' | 'month' | 'year';

const two = (n: number) => String(n).padStart(2, '0');

// Day in the phone's own time zone. toISOString() would give yesterday before 5:30 am in India.
export const localDay = (d: Date) => `${d.getFullYear()}-${two(d.getMonth() + 1)}-${two(d.getDate())}`;

export function filterByPeriod(expenses: Expense[], period: ExportPeriod, day: Date): Expense[] {
    const length = { all: 0, year: 4, month: 7, date: 10 }[period];
    const want = localDay(day).slice(0, length);
    return expenses
        .filter(e => localDay(new Date(e.date)).slice(0, length) === want)
        .sort((a, b) => a.date.localeCompare(b.date));
}

export function getTotals(expenses: Expense[]) {
    const sum = (type: Expense['type']) => expenses
        .filter(e => e.type === type)
        .reduce((paise, e) => paise + Math.round(e.amount * 100), 0) / 100;
    const income = sum('income');
    const spent = sum('expense');
    return { income, spent, balance: Math.round((income - spent) * 100) / 100 };
}

export function periodLabel(period: ExportPeriod, day: Date): string {
    if (period === 'all') return 'All entries';
    if (period === 'year') return String(day.getFullYear());
    if (period === 'month') return day.toLocaleDateString('en-IN', { month: 'long', year: 'numeric' });
    return day.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });
}

export function exportFileName(period: ExportPeriod, day: Date, ext: string): string {
    const length = { all: 0, year: 4, month: 7, date: 10 }[period];
    return `DailyXpense-${localDay(day).slice(0, length) || 'all'}.${ext}`;
}

const HEADER = ['Date', 'Type', 'Category', 'Description', 'Amount'];
const typeName = (e: Expense) => (e.type === 'income' ? 'Income' : 'Expense');

export function buildCsv(expenses: Expense[]): string {
    const cell = (text: string) => {
        // a leading = + - @ would run as a formula in Excel
        const safe = /^[=+\-@\t\r]/.test(text) ? `'${text}` : text;
        return /[",\r\n]/.test(safe) ? `"${safe.replace(/"/g, '""')}"` : safe;
    };
    const lines = expenses.map(e => [localDay(new Date(e.date)), typeName(e), cell(e.category), cell(e.description), e.amount.toFixed(2)].join(','));
    // the first character tells Excel the file is UTF-8, so Tamil and ₹ show correctly
    return '\uFEFF' + [HEADER.join(','), ...lines].join('\r\n') + '\r\n';
}

const escapeXml = (text: string) => text
    // eslint-disable-next-line no-control-regex
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, '')
    .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

export function buildXlsx(expenses: Expense[]): Uint8Array {
    const text = (ref: string, value: string, style = 0) => `<c r="${ref}" t="inlineStr" s="${style}"><is><t xml:space="preserve">${escapeXml(value)}</t></is></c>`;
    // Excel counts days from 30 Dec 1899
    const serial = (iso: string) => {
        const d = new Date(iso);
        return Math.round((Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) - Date.UTC(1899, 11, 30)) / 86400000);
    };
    const last = expenses.length + 1;
    const rows = [`<row r="1">${HEADER.map((h, i) => text('ABCDE'[i] + 1, h, 1)).join('')}</row>`];
    expenses.forEach((e, i) => {
        const r = i + 2;
        rows.push(`<row r="${r}"><c r="A${r}" s="2"><v>${serial(e.date)}</v></c>${text(`B${r}`, typeName(e))}${text(`C${r}`, e.category)}${text(`D${r}`, e.description)}<c r="E${r}" s="3"><v>${e.amount}</v></c></row>`);
    });
    const totals = getTotals(expenses);
    const total = (r: number, label: string, formula: string, value: number) => rows.push(`<row r="${r}">${text(`D${r}`, label, 1)}<c r="E${r}" s="4"><f>${formula}</f><v>${value}</v></c></row>`);
    total(last + 2, 'Income', `SUMIF(B2:B${last},"Income",E2:E${last})`, totals.income);
    total(last + 3, 'Expenses', `SUMIF(B2:B${last},"Expense",E2:E${last})`, totals.spent);
    total(last + 4, 'Balance', `E${last + 2}-E${last + 3}`, totals.balance);

    const xml = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n';
    const main = 'http://schemas.openxmlformats.org/spreadsheetml/2006/main';
    const rel = 'http://schemas.openxmlformats.org/officeDocument/2006/relationships';
    const pkg = 'http://schemas.openxmlformats.org/package/2006';
    const type = 'application/vnd.openxmlformats-officedocument.spreadsheetml';
    const files: Record<string, string> = {
        '[Content_Types].xml': `<Types xmlns="${pkg}/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="${type}.sheet.main+xml"/><Override PartName="/xl/worksheets/sheet1.xml" ContentType="${type}.worksheet+xml"/><Override PartName="/xl/styles.xml" ContentType="${type}.styles+xml"/></Types>`,
        '_rels/.rels': `<Relationships xmlns="${pkg}/relationships"><Relationship Id="rId1" Type="${rel}/officeDocument" Target="xl/workbook.xml"/></Relationships>`,
        'xl/workbook.xml': `<workbook xmlns="${main}" xmlns:r="${rel}"><sheets><sheet name="Entries" sheetId="1" r:id="rId1"/></sheets></workbook>`,
        'xl/_rels/workbook.xml.rels': `<Relationships xmlns="${pkg}/relationships"><Relationship Id="rId1" Type="${rel}/worksheet" Target="worksheets/sheet1.xml"/><Relationship Id="rId2" Type="${rel}/styles" Target="styles.xml"/></Relationships>`,
        'xl/styles.xml': `<styleSheet xmlns="${main}"><numFmts count="1"><numFmt numFmtId="164" formatCode="dd\\-mmm\\-yyyy"/></numFmts><fonts count="2"><font><sz val="11"/><name val="Calibri"/></font><font><b/><sz val="11"/><name val="Calibri"/></font></fonts><fills count="2"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill></fills><borders count="1"><border/></borders><cellStyleXfs count="1"><xf/></cellStyleXfs><cellXfs count="5"><xf xfId="0"/><xf xfId="0" fontId="1" applyFont="1"/><xf xfId="0" numFmtId="164" applyNumberFormat="1"/><xf xfId="0" numFmtId="4" applyNumberFormat="1"/><xf xfId="0" numFmtId="4" fontId="1" applyNumberFormat="1" applyFont="1"/></cellXfs><cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles></styleSheet>`,
        'xl/worksheets/sheet1.xml': `<worksheet xmlns="${main}"><sheetViews><sheetView workbookViewId="0"><pane ySplit="1" topLeftCell="A2" activePane="bottomLeft" state="frozen"/></sheetView></sheetViews><cols><col min="1" max="1" width="13" customWidth="1"/><col min="2" max="2" width="10" customWidth="1"/><col min="3" max="3" width="18" customWidth="1"/><col min="4" max="4" width="34" customWidth="1"/><col min="5" max="5" width="14" customWidth="1"/></cols><sheetData>${rows.join('')}</sheetData></worksheet>`,
    };
    return zipSync(Object.fromEntries(Object.entries(files).map(([name, body]) => [name, strToU8(xml + body)])));
}

const escapeHtml = (text: string) => escapeXml(text).replace(/'/g, '&#39;');

export function buildReportHtml(expenses: Expense[], title: string, currency: string): string {
    const totals = getTotals(expenses);
    const money = (n: number) => `${escapeHtml(currency)} ${formatAmount(n)}`;
    return `<!DOCTYPE html>
<html>
<head>
    <meta charset="utf-8" />
    <title>DailyXpense report</title>
    <style>
        body { font-family: 'Helvetica Neue', Helvetica, Arial, sans-serif; padding: 20px; color: #1f2937; }
        h1 { margin: 0; font-size: 24px; }
        .period { margin: 4px 0 18px; color: #4b5563; }
        .summary td { border: 0; padding: 3px 24px 3px 0; }
        .list { width: 100%; border-collapse: collapse; margin-top: 20px; font-size: 13px; }
        .list th, .list td { border-bottom: 1px solid #d1d5db; padding: 7px 8px; text-align: left; }
        .list tr { page-break-inside: avoid; }
        .num { text-align: right !important; white-space: nowrap; }
        .income { color: #15803d; }
    </style>
</head>
<body>
    <h1>DailyXpense report</h1>
    <p class="period">${escapeHtml(title)}</p>
    <table class="summary">
        <tr><td>Income</td><td class="num">${money(totals.income)}</td></tr>
        <tr><td>Expenses</td><td class="num">${money(totals.spent)}</td></tr>
        <tr><td><b>Balance</b></td><td class="num"><b>${money(totals.balance)}</b></td></tr>
    </table>
    <table class="list">
        <thead><tr><th>Date</th><th>Category</th><th>Description</th><th class="num">Amount</th></tr></thead>
        <tbody>${expenses.map(e => `
            <tr><td>${new Date(e.date).toLocaleDateString('en-IN')}</td><td>${escapeHtml(e.category)}</td><td>${escapeHtml(e.description)}</td><td class="num${e.type === 'income' ? ' income' : ''}">${e.type === 'income' ? '+' : ''}${money(e.amount)}</td></tr>`).join('')}
        </tbody>
    </table>
</body>
</html>`;
}

export function buildWhatsAppText(expenses: Expense[], title: string): string {
    const totals = getTotals(expenses);
    const list = (type: Expense['type']) => expenses.filter(e => e.type === type).map(e => `• ${e.description}: ${formatAmount(e.amount)}\n`).join('');
    const income = list('income');
    const spent = list('expense');
    return `📅 *DailyXpense: ${title}*\n\n`
        + (income ? `*Income:*\n${income}_*Total income: ${formatAmount(totals.income)}*_\n\n` : '')
        + (spent ? `*Expenses:*\n${spent}_*Total expenses: ${formatAmount(totals.spent)}*_\n\n` : '')
        + `_*Balance: ${formatAmount(totals.balance)}*_`;
}
