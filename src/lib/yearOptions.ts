/** First year with business data; year pickers start here. */
const FIRST_YEAR = 2025

/** Years for a year picker, from FIRST_YEAR to this year. Newest last; grows by itself every January. */
export const yearsUntilNow = () =>
  Array.from({ length: new Date().getFullYear() - FIRST_YEAR + 1 }, (_, i) => FIRST_YEAR + i)
