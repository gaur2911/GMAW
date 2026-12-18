import { describe, expect, it } from "vitest";
import { isUnitUnlocked } from "@/lib/progress";
import { unitsForSize } from "@/lib/course/addon";

describe("unlock rules with add-on lessons", () => {
  const base = (mastered: boolean) => ({ moduleId: "base-module", quiz_mastered: mastered });

  it("keeps the default course as one chain", () => {
    expect(isUnitUnlocked({ isAddon: false, moduleId: "base-module", prev: null, pretestDone: true })).toBe(true);
    expect(isUnitUnlocked({ isAddon: false, moduleId: "base-module", prev: base(false), pretestDone: true })).toBe(false);
    expect(isUnitUnlocked({ isAddon: false, moduleId: "base-module", prev: base(true), pretestDone: true })).toBe(true);
  });

  it("opens nothing before the pre-test", () => {
    expect(isUnitUnlocked({ isAddon: false, moduleId: "base-module", prev: null, pretestDone: false })).toBe(false);
    expect(isUnitUnlocked({ isAddon: true, moduleId: "addon-1", prev: null, pretestDone: false })).toBe(false);
  });

  it("opens the first unit of an add-on module without finishing the default course", () => {
    // The unit before it in the list is the unfinished last unit of the default course.
    expect(isUnitUnlocked({ isAddon: true, moduleId: "addon-1", prev: base(false), pretestDone: true })).toBe(true);
  });

  it("opens later add-on units one by one inside their own module", () => {
    expect(isUnitUnlocked({ isAddon: true, moduleId: "addon-1", prev: { moduleId: "addon-1", quiz_mastered: false }, pretestDone: true })).toBe(false);
    expect(isUnitUnlocked({ isAddon: true, moduleId: "addon-1", prev: { moduleId: "addon-1", quiz_mastered: true }, pretestDone: true })).toBe(true);
    // The first unit of a second add-on module does not wait for the first module.
    expect(isUnitUnlocked({ isAddon: true, moduleId: "addon-2", prev: { moduleId: "addon-1", quiz_mastered: false }, pretestDone: true })).toBe(true);
  });
});

describe("add-on size", () => {
  it("gives small documents one unit and large ones up to three", () => {
    expect(unitsForSize(3)).toBe(1);
    expect(unitsForSize(11)).toBe(1);
    expect(unitsForSize(12)).toBe(2);
    expect(unitsForSize(39)).toBe(2);
    expect(unitsForSize(40)).toBe(3);
    expect(unitsForSize(400)).toBe(3);
  });
});
