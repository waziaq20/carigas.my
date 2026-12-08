import type { MetadataRoute } from "next"

import { locales } from "@/lib/i18n"
import { prisma } from "@/lib/prisma"

const siteUrl = "https://carigas.my"

export const revalidate = 3600

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const now = new Date()

  const shops = await prisma.shop
    .findMany({
      where: { approved: true, deletedAt: null },
      select: { id: true, updatedAt: true },
      orderBy: { name: "asc" },
    })
    .catch(() => [])

  const shopUrls = shops.flatMap((shop) =>
    locales.map((locale) => ({
      url: `${siteUrl}/${locale}/shop/${shop.id}`,
      lastModified: shop.updatedAt,
      changeFrequency: "weekly" as const,
      priority: 0.8,
    }))
  )

  return [
    {
      url: siteUrl,
      lastModified: now,
      changeFrequency: "daily",
      priority: 1,
    },
    ...locales.map((locale) => ({
      url: `${siteUrl}/${locale}`,
      lastModified: now,
      changeFrequency: "daily" as const,
      priority: locale === "ms" ? 1 : 0.9,
    })),
    ...shopUrls,
  ]
}
