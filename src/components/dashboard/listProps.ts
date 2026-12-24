/**
 * Ranked lists on a dashboard (rule L9): show the first rows the BE already sorted, never scroll inside the card,
 * and keep room for all of them so the grid does not jump when the range changes or the list is short or empty.
 * The rest is reached through the card's link to the detail page.
 */
export const DASHBOARD_LIST_ROWS = 5

/**
 * Body height (360px) that fits 5 rows of the tallest list: bordered two-line rows ("Đơn chờ xác nhận lâu nhất").
 * BarList with a hint line and tables are shorter.
 */
export const DASHBOARD_LIST_MIN_HEIGHT = "min-h-90"
