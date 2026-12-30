export const signedPercent = (value: number) =>
  `${value > 0 ? "+" : ""}${value.toFixed(1)}%`;
