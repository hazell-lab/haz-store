// show a number as malaysian ringgit, e.g. RM1,299.00
export function formatPrice(amount: number) {
  return (
    "RM" +
    amount.toLocaleString("en-MY", {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    })
  );
}
