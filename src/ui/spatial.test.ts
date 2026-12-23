import { describe, expect, it } from "vitest";
import { findNextFocus, type FocusRect } from "./spatial";

function card(id: string, left: number, top: number, scope?: string): FocusRect {
  return { id, left, top, width: 200, height: 80, scope };
}

describe("spatial navigation", () => {
  const grid = [
    card("a", 0, 0, "row1"),
    card("b", 220, 0, "row1"),
    card("c", 440, 0, "row1"),
    card("d", 0, 120, "row2"),
    card("e", 220, 120, "row2"),
  ];

  it("moves along a row and then down to the next row", () => {
    const right = findNextFocus(grid[0]!, grid, "right");
    expect(right?.id).toBe("b");
    const down = findNextFocus(grid[1]!, grid, "down");
    expect(down?.id).toBe("e");
  });

  it("does not wrap off the opposite edge", () => {
    expect(findNextFocus(grid[0]!, grid, "left")).toBeNull();
  });
});
