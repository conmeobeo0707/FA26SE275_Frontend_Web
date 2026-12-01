export type CatalogNameDialogMode = "create" | "rename" | "approve"

/** Title / description / button / error text for the name dialog, per mode. `noun` is lower-case, e.g. "dụng cụ". */
export function catalogNameDialogCopy(noun: string, mode: CatalogNameDialogMode) {
  switch (mode) {
    case "create":
      return {
        title: `Thêm ${noun}`,
        description: `Nếu trùng tên với một ${noun} AI tạo đang chờ duyệt, ${noun} đó sẽ được duyệt luôn thay vì tạo mới.`,
        submitLabel: "Thêm",
        errorFallback: `Không thể thêm ${noun}.`,
      }
    case "rename":
      return {
        title: `Đổi tên ${noun}`,
        description: `Tên mới áp dụng cho mọi công thức đang dùng ${noun} này.`,
        submitLabel: "Lưu",
        errorFallback: `Không thể đổi tên ${noun}.`,
      }
    case "approve":
      return {
        title: `Duyệt ${noun}`,
        description: `Sau khi duyệt, ${noun} có thể được chọn trong trình soạn công thức. Có thể sửa lại tên trước khi duyệt.`,
        submitLabel: "Duyệt",
        errorFallback: `Không thể duyệt ${noun}.`,
      }
  }
}
