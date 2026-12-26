import { describe, expect, it } from "vitest";

import { isSpainDestination, spainDestinationForPostalCode } from "./spain-destinations";

describe("isSpainDestination", () => {
  it("reconoce las cinco partes de España", () => {
    for (const code of ["ES", "ES-CN", "ES-IB", "ES-CE", "ES-ML"]) {
      expect(isSpainDestination(code)).toBe(true);
    }
  });

  it("el resto de países no son España", () => {
    expect(isSpainDestination("FR")).toBe(false);
    expect(isSpainDestination("PT")).toBe(false);
    expect(isSpainDestination("")).toBe(false);
  });
});

describe("spainDestinationForPostalCode", () => {
  it("Canarias, Baleares, Ceuta y Melilla por los dos primeros números", () => {
    expect(spainDestinationForPostalCode("35001")).toBe("ES-CN");
    expect(spainDestinationForPostalCode("38001")).toBe("ES-CN");
    expect(spainDestinationForPostalCode("07001")).toBe("ES-IB");
    expect(spainDestinationForPostalCode("51001")).toBe("ES-CE");
    expect(spainDestinationForPostalCode("52001")).toBe("ES-ML");
  });

  it("cualquier otro código postal es la península", () => {
    expect(spainDestinationForPostalCode("28001")).toBe("ES");
    expect(spainDestinationForPostalCode(" 41001 ")).toBe("ES");
  });

  it("con menos de 2 números todavía no se sabe", () => {
    expect(spainDestinationForPostalCode("")).toBeNull();
    expect(spainDestinationForPostalCode("3")).toBeNull();
    expect(spainDestinationForPostalCode("AB12")).toBeNull();
  });
});
