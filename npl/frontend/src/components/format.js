export function formatAmount(amount) {
  if (amount === null || amount === undefined) return "—";
  if (typeof amount !== "number") return String(amount);
  return amount.toLocaleString();
}
