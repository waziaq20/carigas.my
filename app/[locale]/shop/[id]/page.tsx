import type { Metadata } from "next"
import Link from "next/link"
import { notFound } from "next/navigation"

import {
  CylinderIcon,
  ExchangeIcon,
  PhoneIcon,
} from "@/components/icons/app-icons"
import { AvailabilityBadge } from "@/components/shops/availability-badge"
import { Button } from "@/components/ui/button"
import { getDictionary, isLocale, locales } from "@/lib/i18n"
import { getGoogleMapsDirectionsUrl } from "@/lib/maps"
import { formatOpenHours, isShopOpenNow } from "@/lib/operating-hours"
import { formatMalaysianPhoneDisplay } from "@/lib/phone"
import { prisma } from "@/lib/prisma"
import { formatShopPrice } from "@/lib/shops"

const siteUrl = "https://carigas.my"

type ShopPageProps = {
  params: Promise<{ locale: string; id: string }>
}

export const revalidate = 3600

async function getShop(id: string) {
  return prisma.shop.findFirst({
    where: { id, approved: true, deletedAt: null },
  })
}

export async function generateMetadata({
  params,
}: ShopPageProps): Promise<Metadata> {
  const { locale, id } = await params

  if (!isLocale(locale)) {
    return {}
  }

  const shop = await getShop(id)

  if (!shop) {
    return { robots: { index: false, follow: true } }
  }

  const dictionary = getDictionary(locale)
  const price = formatShopPrice(shop.price)
  const phoneDisplay = formatMalaysianPhoneDisplay(shop.phone)
  const title = `${shop.name} — ${shop.address.split(",").slice(-2).join(",").trim()} | carigas.my`
  const description = [
    `${shop.name}, ${shop.address}.`,
    price ? `${dictionary.price14kg}: ${price}.` : "",
    phoneDisplay ? `${dictionary.call}: ${phoneDisplay}.` : "",
  ]
    .filter(Boolean)
    .join(" ")

  const alternates = Object.fromEntries(
    locales.map((targetLocale) => [
      targetLocale,
      `/${targetLocale}/shop/${shop.id}`,
    ])
  )

  return {
    title,
    description,
    alternates: {
      canonical: `/${locale}/shop/${shop.id}`,
      languages: {
        ...alternates,
        "x-default": `/${locales[0]}/shop/${shop.id}`,
      },
    },
    openGraph: {
      title,
      description,
      url: `${siteUrl}/${locale}/shop/${shop.id}`,
      siteName: "carigas.my",
      locale,
      type: "website",
    },
  }
}

export default async function ShopPage({ params }: ShopPageProps) {
  const { locale, id } = await params

  if (!isLocale(locale)) {
    notFound()
  }

  const shop = await getShop(id)

  if (!shop) {
    notFound()
  }

  const dictionary = getDictionary(locale)
  const price = formatShopPrice(shop.price)
  const phoneDisplay = formatMalaysianPhoneDisplay(shop.phone)
  const openHours = formatOpenHours(shop.openHours)
  const isOpen = shop.openHours ? isShopOpenNow(shop.openHours) : null

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "Store",
    "@id": `${siteUrl}/${locale}/shop/${shop.id}`,
    name: shop.name,
    address: shop.address,
    telephone: shop.phone ?? undefined,
    priceRange: price ?? undefined,
    url: `${siteUrl}/${locale}/shop/${shop.id}`,
    geo: {
      "@type": "GeoCoordinates",
      latitude: shop.lat,
      longitude: shop.lng,
    },
  }

  return (
    <main className="min-h-svh bg-background px-4 py-6 text-foreground sm:px-6 lg:px-8">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c"),
        }}
      />

      <div className="mx-auto flex w-full max-w-3xl flex-col gap-4">
        <div className="flex items-center justify-between gap-3 border-b border-border pb-4">
          <Link
            href={`/${locale}`}
            className="text-[0.65rem] font-bold tracking-[0.2em] text-muted-foreground uppercase transition hover:text-foreground"
          >
            ← carigas.my
          </Link>
          <Button variant="outline" asChild>
            <Link href={`/${locale}`}>{dictionary.backToShops}</Link>
          </Button>
        </div>

        <article className="border border-border bg-card p-4 text-card-foreground shadow-sm sm:p-6">
          <p className="text-[0.65rem] font-bold tracking-[0.2em] text-muted-foreground uppercase">
            {dictionary.shopDetails}
          </p>
          <h1 className="mt-2 text-2xl font-black tracking-[-0.05em] sm:text-3xl">
            {shop.name}
          </h1>
          <p className="mt-2 text-sm leading-6 text-muted-foreground">
            {shop.address}
          </p>

          <div className="mt-4 flex flex-wrap items-center gap-2">
            <AvailabilityBadge
              available={shop.exchange}
              icon={<ExchangeIcon className="size-3.5" />}
            >
              {dictionary.exchange}
            </AvailabilityBadge>
            <AvailabilityBadge
              available={shop.sellNew}
              icon={<CylinderIcon className="size-3.5" />}
            >
              {dictionary.newCylinder}
            </AvailabilityBadge>
            {isOpen !== null ? (
              <span
                className={
                  isOpen
                    ? "bg-primary px-2.5 py-1 text-xs font-black text-primary-foreground"
                    : "bg-secondary px-2.5 py-1 text-xs font-black text-secondary-foreground"
                }
              >
                {isOpen ? dictionary.openNow : dictionary.closed}
              </span>
            ) : null}
          </div>

          <div className="mt-5 grid gap-4 border-t border-border pt-5 sm:grid-cols-2">
            <div>
              <p className="text-[0.65rem] font-bold tracking-[0.16em] text-muted-foreground uppercase">
                {dictionary.price14kg}
              </p>
              <p className="mt-1 text-xl font-black">
                {price ?? dictionary.unknownPrice}
              </p>
            </div>
            <div>
              <p className="text-[0.65rem] font-bold tracking-[0.16em] text-muted-foreground uppercase">
                {dictionary.call}
              </p>
              <p className="mt-1 text-xl font-black">
                {phoneDisplay ?? "—"}
              </p>
            </div>
          </div>

          {openHours ? (
            <div className="mt-4 border-t border-border pt-4">
              <p className="text-[0.65rem] font-bold tracking-[0.16em] text-muted-foreground uppercase">
                {dictionary.openHoursLabel}
              </p>
              <p className="mt-1 text-sm leading-6">{openHours}</p>
            </div>
          ) : null}

          <div className="mt-5 flex flex-wrap gap-2 border-t border-border pt-5">
            {shop.phone ? (
              <Button asChild variant="outline">
                <a href={`tel:${shop.phone}`}>
                  <PhoneIcon className="size-4" />
                  {phoneDisplay ?? dictionary.call}
                </a>
              </Button>
            ) : null}
            <Button asChild>
              <a
                href={getGoogleMapsDirectionsUrl(shop)}
                target="_blank"
                rel="noreferrer"
              >
                {dictionary.directions}
              </a>
            </Button>
          </div>
        </article>

        <p className="text-xs leading-5 text-muted-foreground">
          {dictionary.shopDetailsNote}
        </p>
      </div>
    </main>
  )
}
