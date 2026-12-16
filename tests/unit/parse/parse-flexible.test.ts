import { describe, it, expect } from "vitest";
import {
  parseFlexibleDate,
  safeParseFlexibleDate,
  parseUnixTimestampAuto,
  fromExcelSerialDate,
} from "../../../src/parse/index.js";
import { localDate } from "../../../src/index.js";

describe("Universal Dirty-Input Rescue Parser", () => {
  it("parses Thai Buddhist Era text, Thai numerals, delimited DMY/MDY, and ISO dates", () => {
    const thShort = parseFlexibleDate("29 ต.ค. 2569");
    expect(thShort.kind).toBe("local-date");
    expect(thShort.value).toEqual(localDate(2026, 10, 29));
    expect(thShort.buddhistEraConverted).toBe(true);

    const thNumerals = parseFlexibleDate("๒๙ ตุลาคม พ.ศ. ๒๕๖๙");
    expect(thNumerals.value).toEqual(localDate(2026, 10, 29));
    expect(thNumerals.buddhistEraConverted).toBe(true);

    const thTwoDigit = parseFlexibleDate("29 ต.ค. 69");
    expect(thTwoDigit.value).toEqual(localDate(2026, 10, 29));

    const dmy = parseFlexibleDate("29/10/2569");
    expect(dmy.value).toEqual(localDate(2026, 10, 29));
    expect(dmy.detectedFormat).toBe("dmy-delimited");

    const mdy = parseFlexibleDate("10/29/2026", { dayFirst: false });
    expect(mdy.value).toEqual(localDate(2026, 10, 29));
    expect(mdy.detectedFormat).toBe("mdy-delimited");

    const isoBE = parseFlexibleDate("2569-10-29");
    expect(isoBE.value).toEqual(localDate(2026, 10, 29));
    expect(isoBE.detectedFormat).toBe("iso-date-be");

    const isoSlash = parseFlexibleDate("2026/10/29");
    expect(isoSlash.value).toEqual(localDate(2026, 10, 29));

    const en1 = parseFlexibleDate("Oct 29, 2026");
    expect(en1.value).toEqual(localDate(2026, 10, 29));
    const en2 = parseFlexibleDate("29 October 2026");
    expect(en2.value).toEqual(localDate(2026, 10, 29));
  });

  it("handles Unix seconds vs milliseconds/microseconds/nanoseconds & Excel serial dates", () => {
    const sec = parseUnixTimestampAuto(1_700_000_000);
    expect(sec.detectedUnit).toBe("seconds");
    expect(sec.instant.epochMilliseconds).toBe(1_700_000_000_000);

    const ms = parseUnixTimestampAuto(1_700_000_000_000);
    expect(ms.detectedUnit).toBe("milliseconds");
    expect(ms.instant.epochMilliseconds).toBe(1_700_000_000_000);

    const us = parseUnixTimestampAuto(1_700_000_000_000_000);
    expect(us.detectedUnit).toBe("microseconds");
    expect(us.instant.epochMilliseconds).toBe(1_700_000_000_000);

    const ns = parseUnixTimestampAuto("1700000000000000000");
    expect(ns.detectedUnit).toBe("nanoseconds");
    expect(ns.instant.epochMilliseconds).toBe(1_700_000_000_000);

    // Excel serial 1 = 1900-01-01, serial 46324 = 2026-10-29
    expect(fromExcelSerialDate(1)).toEqual(localDate(1900, 1, 1));
    expect(parseFlexibleDate(46324, { acceptExcelSerial: true }).value).toEqual(
      localDate(2026, 10, 29),
    );
    expect(
      parseFlexibleDate("46324", { acceptExcelSerial: true }).detectedFormat,
    ).toBe("excel-serial");
  });

  it("supports safe wrapper, JS Date, ISO timestamps, and explicit validation rejections", () => {
    expect(parseFlexibleDate(new Date(0)).detectedFormat).toBe("js-date");
    expect(parseFlexibleDate("2026-10-29T00:00:00Z").detectedFormat).toBe(
      "iso-instant",
    );
    expect(parseFlexibleDate(1_700_000_000).detectedFormat).toBe(
      "unix-seconds",
    );
    expect(safeParseFlexibleDate("2026-02-30").success).toBe(false);
    expect(safeParseFlexibleDate("").success).toBe(false);
    expect(() => fromExcelSerialDate(0)).toThrow();
    expect(() => parseUnixTimestampAuto("not-a-number")).toThrow();
    expect(() => parseFlexibleDate(new Date("bad"))).toThrow();
    expect(() => parseFlexibleDate(true as unknown as string)).toThrow();
  });
});
