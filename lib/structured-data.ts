import { parseOpenHours, parseTimeRange } from "@/lib/operating-hours"
import { formatShopPrice } from "@/lib/shops"
import type { ShopRecord } from "@/types"

export const structuredDataSiteUrl = "https://carigas.my"

const dayNames = [
  "Monday",
  "Tuesday",
  "Wednesday",
  "Thursday",
  "Friday",
  "Saturday",
  "Sunday",
] as const

// Shop names come from public submissions, so `<` must never reach the DOM raw.
export function stringifyJsonLd(value: unknown) {
  return JSON.stringify(value).replace(/</g, "\\u003c")
}

export function buildPostalAddress(address: string) {
  return {
    "@type": "PostalAddress",
    streetAddress: address,
    addressCountry: "MY",
  }
}

function toTime(minutes: number) {
  return `${String(Math.floor(minutes / 60)).padStart(2, "0")}:${String(
    minutes % 60
  ).padStart(2, "0")}`
}

export function buildOpeningHoursSpecification(openHours: string | null) {
  const hours = parseOpenHours(openHours)

  if (!hours) {
    return undefined
  }

  const specs = []

  for (let day = 1; day <= 7; day++) {
    const range = hours[day as 1 | 2 | 3 | 4 | 5 | 6 | 7]
    const parsed = range ? parseTimeRange(range) : null

    if (!parsed) {
      continue
    }

    specs.push({
      "@type": "OpeningHoursSpecification",
      dayOfWeek: dayNames[day - 1],
      opens: toTime(parsed.openMin),
      closes: toTime(parsed.closeMin),
    })
  }

  return specs.length > 0 ? specs : undefined
}

export function buildStoreJsonLd(shop: ShopRecord, locale: string) {
  const url = `${structuredDataSiteUrl}/${locale}/shop/${shop.id}`

  return {
    "@type": "Store",
    "@id": url,
    name: shop.name,
    url,
    address: buildPostalAddress(shop.address),
    telephone: shop.phone ?? undefined,
    priceRange: formatShopPrice(shop.price) ?? undefined,
    geo: {
      "@type": "GeoCoordinates",
      latitude: shop.lat,
      longitude: shop.lng,
    },
    openingHoursSpecification: buildOpeningHoursSpecification(shop.openHours),
  }
}

export function buildBreadcrumbJsonLd(
  locale: string,
  shop: Pick<ShopRecord, "id" | "name">
) {
  return {
    "@type": "BreadcrumbList",
    itemListElement: [
      {
        "@type": "ListItem",
        position: 1,
        name: "carigas.my",
        item: `${structuredDataSiteUrl}/${locale}`,
      },
      {
        "@type": "ListItem",
        position: 2,
        name: shop.name,
        item: `${structuredDataSiteUrl}/${locale}/shop/${shop.id}`,
      },
    ],
  }
}
