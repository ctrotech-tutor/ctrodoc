import { describe, expect, it } from "vitest"
import { name } from "../index"

describe("create-ctrodoc", () => {
  it("exports its package name", () => {
    expect(name).toBe("create-ctrodoc")
  })
})
