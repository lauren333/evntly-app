// Put this file in your utils/ folder (utils/formatDate.js)

const MONTHS = {
  en: [
    "January", "February", "March", "April", "May", "June",
    "July", "August", "September", "October", "November", "December",
  ],
  es: [
    "enero", "febrero", "marzo", "abril", "mayo", "junio",
    "julio", "agosto", "septiembre", "octubre", "noviembre", "diciembre",
  ],
};

const WEEKDAYS = {
  en: ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"],
  es: ["dom", "lun", "mar", "mié", "jue", "vie", "sáb"],
};

// Parses "YYYY-MM-DD..." as a local date (avoids timezone day-shifts)
function parseDate(value) {
  if (!value) return null;
  const m = String(value).match(/^(\d{4})-(\d{2})-(\d{2})/);
  const d = m ? new Date(+m[1], +m[2] - 1, +m[3]) : new Date(value);
  return isNaN(d.getTime()) ? null : d;
}

function format(d, lang, { year = true } = {}) {
  const wd = WEEKDAYS[lang][d.getDay()];
  const month = MONTHS[lang][d.getMonth()];
  const day = d.getDate();

  return `${wd}, ${month} ${day}${year ? `, ${d.getFullYear()}` : ""}`;
}

export function formatEventDate(value, spanish = false) {
  const lang = spanish ? "es" : "en";
  const d = parseDate(value);
  return d ? format(d, lang) : String(value || "");
}

// "Fri, December 18, 2026"  or  "Fri, December 18 – Sun, December 20, 2026"
export function formatEventDateRange(start, end, spanish = false) {
  const lang = spanish ? "es" : "en";
  const s = parseDate(start);
  const e = parseDate(end);

  if (!s) return "";
  if (!e || e.getTime() === s.getTime()) return format(s, lang);

  const sameYear = s.getFullYear() === e.getFullYear();
  return `${format(s, lang, { year: !sameYear })} – ${format(e, lang)}`;
}