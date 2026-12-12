import { describe, expect, test } from "bun:test"

import {
  buildOpeningHoursSpecification,
  stringifyJsonLd,
} from "@/lib/structured-data"

describe("stringifyJsonLd", () => {
  test("escapes < so a submitted shop name cannot close the script tag", () => {
    const payload = { name: "</script><script>alert(1)</script>" }
    const output = stringifyJsonLd(payload)

    expect(output).not.toContain("</script")
    expect(JSON.parse(output)).toEqual(payload)
  })
})

describe("buildOpeningHoursSpecification", () => {
  test("maps day numbers to schema day names in hh:mm", () => {
    expect(
      buildOpeningHoursSpecification(JSON.stringify({ 1: "09:00-21:30" }))
    ).toEqual([
      {
        "@type": "OpeningHoursSpecification",
        dayOfWeek: "Monday",
        opens: "09:00",
        closes: "21:30",
      },
    ])
  })

  test("returns undefined without usable hours", () => {
    expect(buildOpeningHoursSpecification(null)).toBeUndefined()
    expect(buildOpeningHoursSpecification("not json")).toBeUndefined()
  })
})
