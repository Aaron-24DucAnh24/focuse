import { describe, expect, it } from "vitest";
import { currencyDigits, formatMoney, minorToDecimalString, parseMoney, sumByCurrency } from "./money";

describe("money", () => {
  it("knows minor-unit digits per currency", () => {
    expect(currencyDigits("USD")).toBe(2);
    expect(currencyDigits("JPY")).toBe(0);
    expect(currencyDigits("VND")).toBe(0);
    expect(currencyDigits("KWD")).toBe(3);
  });

  it("parses user input into integer minor units", () => {
    expect(parseMoney("1,234.5", "USD")).toBe(123450);
    expect(parseMoney("0.1", "USD")).toBe(10);
    expect(parseMoney("25 000 000", "VND")).toBe(25_000_000);
    expect(parseMoney("12.345", "KWD")).toBe(12345);
  });

  it("rejects invalid amounts", () => {
    expect(parseMoney("", "USD")).toBeNull();
    expect(parseMoney("-5", "USD")).toBeNull();
    expect(parseMoney("0", "USD")).toBeNull();
    expect(parseMoney("1.234", "USD")).toBeNull();
    expect(parseMoney("100.5", "VND")).toBeNull();
    expect(parseMoney("abc", "USD")).toBeNull();
  });

  it("avoids floating-point drift when summing", () => {
    const totals = sumByCurrency([
      { amountMinor: parseMoney("0.1", "USD")!, currency: "USD" },
      { amountMinor: parseMoney("0.2", "USD")!, currency: "USD" },
      { amountMinor: 5000, currency: "VND" },
    ]);
    expect(totals.get("USD")).toBe(30);
    expect(totals.get("VND")).toBe(5000);
  });

  it("round-trips to form input and formats for display", () => {
    expect(minorToDecimalString(123450, "USD")).toBe("1234.50");
    expect(minorToDecimalString(5, "USD")).toBe("0.05");
    expect(minorToDecimalString(25_000_000, "VND")).toBe("25000000");
    expect(formatMoney(245000, "USD")).toMatch(/USD\s2,450\.00/);
  });
});
