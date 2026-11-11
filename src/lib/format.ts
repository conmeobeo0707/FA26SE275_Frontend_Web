export const formatVND = (n: number) => n.toLocaleString("vi-VN") + " ₫";
export const formatDate = (s: string) => new Date(s).toLocaleDateString("vi-VN");
export const formatDateTime = (s: string) => new Date(s).toLocaleString("vi-VN");
