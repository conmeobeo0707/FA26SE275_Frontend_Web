export const formatVND = (n: number) => n.toLocaleString("vi-VN") + " ₫";

const pad2 = (n: number) => String(n).padStart(2, "0");

/** Always dd/MM/yyyy, zero-padded — never relies on locale-dependent `Intl` output. */
export function formatDate(s: string): string {
  const d = new Date(s);
  return `${pad2(d.getDate())}/${pad2(d.getMonth() + 1)}/${d.getFullYear()}`;
}

/** HH:mm:ss dd/MM/yyyy, zero-padded. */
export function formatDateTime(s: string): string {
  const d = new Date(s);
  return `${pad2(d.getHours())}:${pad2(d.getMinutes())}:${pad2(d.getSeconds())} ${formatDate(s)}`;
}
