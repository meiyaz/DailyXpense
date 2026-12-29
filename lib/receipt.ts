// Works out the shop, total and date from the text on a receipt

export interface Word {
    text: string;
    x: number;
    y: number;
    width: number;
    height: number;
}

export interface Receipt {
    merchant?: string;
    amount?: number;
    date?: Date;
}

// Rebuilds the printed rows. Text readers return "TOTAL" and its amount as separate pieces,
// so pieces whose middles are at about the same height belong to one row.
export function toRows(words: Word[]): string[] {
    const rows: { middle: number; height: number; words: Word[] }[] = [];
    [...words].sort((a, b) => a.y + a.height / 2 - (b.y + b.height / 2)).forEach((word) => {
        const middle = word.y + word.height / 2;
        const row = rows.find((r) => Math.abs(r.middle - middle) < Math.min(r.height, word.height) * 0.6);
        if (row) {
            row.words.push(word);
            row.middle = row.words.reduce((sum, w) => sum + w.y + w.height / 2, 0) / row.words.length;
        } else {
            rows.push({ middle, height: word.height, words: [word] });
        }
    });
    return rows
        .sort((a, b) => a.middle - b.middle)
        .map((r) => r.words.sort((a, b) => a.x - b.x).map((w) => w.text.trim()).join(' ').trim())
        .filter(Boolean);
}

// Amounts such as 1,234.50, 1,02,345.00, Rs.450, 760/- or 89.9. Percentages, quantities with units and long codes do not count.
function amountsIn(row: string): { value: number; decimals: boolean }[] {
    const found: { value: number; decimals: boolean }[] = [];
    const pattern = /(?<![\d,/:-]|\d\.)(\d{1,3}(?:,\d{2,3})+|\d{1,7})(\s?\.\s?\d{1,2})?(?![\d:]|[/-]\d|\.\d|\s?(?:%|kg|gm|g|ml|ltr|pcs|nos)\b|%)/gi;
    for (const match of row.matchAll(pattern)) {
        const value = parseFloat((match[1].replace(/,/g, '') + (match[2] || '')).replace(/\s/g, ''));
        if (value > 0) found.push({ value, decimals: Boolean(match[2]) });
    }
    return found;
}

// Best label first
const TOTAL_LABELS = [
    /\b(grand\s*total|net\s*(amount|amt|payable|total|pay)|(amount|amt|total)\s*(payable|due)|bill\s*(amount|amt|total)|total\s*(amount|amt|bill|rs|inr|₹)|to\s*pay|you\s*paid)\b/i,
    /\b(total|t0tal|tota1)\b/i,
    /\b(amount|paid|cash|upi|card)\b/i,
];
const NOT_TOTAL = /\b(sub\s*-?\s*total|total\s*(qty|quantity|items?|nos|pcs|gst|cgst|sgst|igst|tax|discount|savings?|saved|points)|(tax|gst|discount|savings?)\s*total|taxable|change|balance|tender(ed)?|you\s*saved|round)/i;

function findAmount(rows: string[]): number | undefined {
    for (const label of TOTAL_LABELS) {
        // The last matching row is the one after taxes and discounts
        for (let i = rows.length - 1; i >= 0; i--) {
            if (!label.test(rows[i]) || NOT_TOTAL.test(rows[i])) continue;
            const here = amountsIn(rows[i]);
            const next = rows[i + 1] && !NOT_TOTAL.test(rows[i + 1]) && !/[a-z]{3}/i.test(rows[i + 1]) ? amountsIn(rows[i + 1]) : [];
            const pick = here.length ? here : next;
            if (pick.length) return (pick.filter((a) => a.decimals).at(-1) || pick.at(-1))!.value;
        }
    }
    // No label could be read: the largest amount with paise is the best guess
    const all = rows.filter((r) => !NOT_TOTAL.test(r)).flatMap(amountsIn).filter((a) => a.decimals).map((a) => a.value);
    return all.length ? Math.max(...all) : undefined;
}

const MONTHS = ['jan', 'feb', 'mar', 'apr', 'may', 'jun', 'jul', 'aug', 'sep', 'oct', 'nov', 'dec'];

function makeDate(year: number, month: number, day: number, now: Date): Date | undefined {
    const full = year < 100 ? 2000 + year : year;
    const date = new Date(full, month - 1, day, 12);
    if (date.getMonth() !== month - 1 || date.getDate() !== day) return undefined;
    const age = now.getTime() - date.getTime();
    const day1 = 24 * 60 * 60 * 1000;
    // A misread date is worse than none, so ignore the future and anything over two years old
    return age > -day1 && age < 730 * day1 ? date : undefined;
}

function findDate(rows: string[], monthFirst: boolean, now: Date): Date | undefined {
    for (const row of rows) {
        const iso = row.match(/\b(20\d{2})[-/.](\d{1,2})[-/.](\d{1,2})\b/);
        if (iso) {
            const date = makeDate(+iso[1], +iso[2], +iso[3], now);
            if (date) return date;
        }
        const named = row.match(/\b(\d{1,2})(?:st|nd|rd|th)?[\s\-/.,]*([a-z]{3})[a-z]*[\s\-/.,']*(20\d{2}|\d{2})\b/i);
        if (named && MONTHS.includes(named[2].toLowerCase())) {
            const date = makeDate(+named[3], MONTHS.indexOf(named[2].toLowerCase()) + 1, +named[1], now);
            if (date) return date;
        }
        const numeric = row.match(/\b(\d{1,2})[-/.](\d{1,2})[-/.](20\d{2}|\d{2})\b/);
        if (numeric) {
            const [a, b, year] = [+numeric[1], +numeric[2], +numeric[3]];
            const date = monthFirst
                ? makeDate(year, a, b, now) || makeDate(year, b, a, now)
                : makeDate(year, b, a, now) || makeDate(year, a, b, now);
            if (date) return date;
        }
    }
    return undefined;
}

const NOT_SHOP = /\b(tax|invoice|receipt|bill|gst(in)?|fssai|phone|ph|tel|mob(ile)?|date|time|cash|memo|welcome|thank|copy|original|duplicate|order|token|table|counter|cashier|customer|www|email|tin|cin|no)\b|@|\.com|\d{5,}/i;

function findMerchant(rows: string[]): string | undefined {
    const row = rows.slice(0, 6).find((r) => (r.match(/[a-zÀ-ÿ]/gi) || []).length >= 3 && !NOT_SHOP.test(r) && !/\d+\.\d{2}/.test(r));
    if (!row) return undefined;
    const clean = row.replace(/^[^a-zÀ-ÿ0-9]+|[^a-zÀ-ÿ0-9).]+$/gi, '').replace(/\s+/g, ' ');
    const shown = clean === clean.toUpperCase() ? clean.toLowerCase().replace(/(^|[\s&/(-])[a-zà-ÿ]/g, (c) => c.toUpperCase()) : clean;
    return shown.slice(0, 50).trim() || undefined;
}

export function readReceipt(rows: string[], { monthFirst = false, now = new Date() } = {}): Receipt {
    return { merchant: findMerchant(rows), amount: findAmount(rows), date: findDate(rows, monthFirst, now) };
}
