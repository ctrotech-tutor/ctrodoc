import { describe, expect, it } from "vitest"
import { name } from "../index"

describe("@ctrodoc/tsdoc", () => {
  it("exports its package name", () => {
    expect(name).toBe("@ctrodoc/tsdoc")
  })
})
