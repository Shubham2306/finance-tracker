export function formatCurrency(cents: number): string {
  return (cents).toLocaleString("en-IN", {
    style: "currency",
    currency: "INR",
  });
}

export function parseCurrencyToCents(dollarString: string): number {
  const cleaned = dollarString.replace(/[^0-9.-]+/g, "");
  const dollars = parseFloat(cleaned);
  if (isNaN(dollars)) return 0;
  return Math.round(dollars);
}
