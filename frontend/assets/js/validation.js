export function validateEmail(email) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(email || "").trim());
}

export function validateDateRange(checkIn, checkOut) {
  if (!checkIn || !checkOut) return "Both check-in and check-out dates are required.";
  if (new Date(checkOut) <= new Date(checkIn)) return "Check-out date must be after check-in date.";
  return null;
}

export function validatePositiveInt(val, label = "Value") {
  const n = Number(val);
  if (!Number.isInteger(n) || n <= 0) return `${label} must be a positive whole number.`;
  return null;
}
