/** Paid hours = (out - in) - unpaid break, rounded to the agency's rounding setting. Mirrors SQL calc_hours(). */
export function calcHours(checkIn: Date | string, checkOut: Date | string, breakMin: number, roundMin = 0): number {
  const ms = new Date(checkOut).getTime() - new Date(checkIn).getTime();
  if (!(ms > 0)) return 0;
  let mins = Math.max(0, ms / 60000 - breakMin);
  if (roundMin > 0) mins = Math.round(mins / roundMin) * roundMin;
  return Math.round((mins / 60) * 100) / 100;
}
