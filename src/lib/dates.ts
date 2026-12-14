export const MONTHS = ["janeiro","fevereiro","março","abril","maio","junho","julho","agosto","setembro","outubro","novembro","dezembro"];
export const WEEKDAYS = ["dom", "seg", "ter", "qua", "qui", "sex", "sáb"];

export const pad = (n: number) => String(n).padStart(2, "0");
export const toISO = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
export const todayISO = () => toISO(new Date());

/** "2026-12-14" -> Date local (sem bug de fuso) */
export const fromISO = (s: string) => {
  const [y, m, d] = s.split("-").map(Number);
  return new Date(y, m - 1, d);
};

export function formatLong(iso: string) {
  const d = fromISO(iso);
  const wd = d.toLocaleDateString("pt-BR", { weekday: "long" });
  const txt = `${wd}, ${d.getDate()} de ${MONTHS[d.getMonth()]}`;
  return txt.charAt(0).toUpperCase() + txt.slice(1);
}

export const formatShort = (iso: string) => {
  const d = fromISO(iso);
  return `${pad(d.getDate())}/${pad(d.getMonth() + 1)}`;
};

/** 42 dias (6 semanas) que cobrem o mês, começando no domingo */
export function monthGrid(year: number, month: number) {
  const first = new Date(year, month, 1);
  const start = new Date(year, month, 1 - first.getDay());
  return Array.from({ length: 42 }, (_, i) => {
    const d = new Date(start.getFullYear(), start.getMonth(), start.getDate() + i);
    return { iso: toISO(d), day: d.getDate(), inMonth: d.getMonth() === month };
  });
}

export const formatCount = (n: number) =>
  n >= 1_000_000 ? `${(n / 1_000_000).toFixed(1).replace(".", ",")} mi`
  : n >= 10_000 ? `${(n / 1000).toFixed(1).replace(".", ",")} mil`
  : n.toLocaleString("pt-BR");
