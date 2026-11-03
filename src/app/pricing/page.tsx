import { machinePackages, mixerDetails } from "@/lib/rental-data";
import { extraItems } from "@/components/order/types";
import {
  calculatePrice,
  formatPrice,
  publicPriceTable,
  offerPriceValidUntil,
  type PricingOverrides,
} from "@/lib/pricing";
import { getPublicSettingsSafe } from "@/lib/public-settings";
import { DEFAULT_BASE_DELIVERY_FEE } from "@/lib/delivery/deliveryCharge";
import type { MachineType } from "@/types";
import type { MixerType } from "@/lib/rental-data";
import { Metadata } from "next";
import Link from "next/link";
import Image from "next/image";
import BookingCTA from "@/components/BookingCTA";
import ViewItemListTracker from "@/components/ViewItemListTracker";
import { SITE_URL, breadcrumbJsonLd } from "@/lib/site";

// Prices come from `Settings` at request time, not from the rental-data
// constants. These Offer nodes and the tables below used to be built with no
// overrides at all, so an admin price change left the page, the structured
// data Google indexes, and the actual invoice disagreeing.
//
// `priceValidUntil` is required for a Product/Offer rich result to stay
// eligible — Google treats an Offer without it as potentially stale. It
// tracks the revalidate window rather than being a fixed date.
function buildJsonLd(overrides: PricingOverrides, priceValidUntil: string) {
  const price = (machineType: MachineType, mixers: MixerType[] = []) =>
    calculatePrice(machineType, mixers, overrides).total;
  const table = publicPriceTable(overrides);

  return {
    "@context": "https://schema.org",
    "@type": "ItemList",
    itemListElement: [
      {
        "@type": "Product",
        name: machinePackages[0].name,
        description: machinePackages[0].description,
        image: `${SITE_URL}/og-image.jpg`,
        offers: [
          {
            "@type": "Offer",
            price: price("single"),
            priceValidUntil,
            priceCurrency: "USD",
            itemCondition: "https://schema.org/NewCondition",
            availability: "https://schema.org/InStock",
            name: "Machine Only",
          },
          {
            "@type": "Offer",
            price: price("single", ["non-alcoholic"]),
            priceValidUntil,
            priceCurrency: "USD",
            itemCondition: "https://schema.org/NewCondition",
            availability: "https://schema.org/InStock",
            name: table.mixerLabel("non-alcoholic"),
          },
          {
            "@type": "Offer",
            price: price("single", ["margarita"]),
            priceValidUntil,
            priceCurrency: "USD",
            itemCondition: "https://schema.org/NewCondition",
            availability: "https://schema.org/InStock",
            name: table.mixerLabel("margarita"),
          },
          {
            "@type": "Offer",
            price: price("single", ["pina-colada"]),
            priceValidUntil,
            priceCurrency: "USD",
            itemCondition: "https://schema.org/NewCondition",
            availability: "https://schema.org/InStock",
            name: table.mixerLabel("pina-colada"),
          },
          {
            "@type": "Offer",
            price: price("single", ["strawberry-daiquiri"]),
            priceValidUntil,
            priceCurrency: "USD",
            itemCondition: "https://schema.org/NewCondition",
            availability: "https://schema.org/InStock",
            name: table.mixerLabel("strawberry-daiquiri"),
          },
        ],
      },
      {
        "@type": "Product",
        name: machinePackages[1].name,
        description: machinePackages[1].description,
        image: `${SITE_URL}/og-image.jpg`,
        offers: [
          {
            "@type": "Offer",
            price: price("double"),
            priceValidUntil,
            priceCurrency: "USD",
            itemCondition: "https://schema.org/NewCondition",
            availability: "https://schema.org/InStock",
            name: "Machine Only",
          },
          {
            "@type": "Offer",
            price: price("double", ["non-alcoholic", "non-alcoholic"]),
            priceValidUntil,
            priceCurrency: "USD",
            itemCondition: "https://schema.org/NewCondition",
            availability: "https://schema.org/InStock",
            name: `2x ${table.mixerLabel("non-alcoholic")}`,
          },
          {
            "@type": "Offer",
            price: price("double", ["margarita", "margarita"]),
            priceValidUntil,
            priceCurrency: "USD",
            itemCondition: "https://schema.org/NewCondition",
            availability: "https://schema.org/InStock",
            name: `2x ${table.mixerLabel("margarita")}`,
          },
          {
            "@type": "Offer",
            price: price("double", ["pina-colada", "pina-colada"]),
            priceValidUntil,
            priceCurrency: "USD",
            itemCondition: "https://schema.org/NewCondition",
            availability: "https://schema.org/InStock",
            name: `2x ${table.mixerLabel("pina-colada")}`,
          },
          {
            "@type": "Offer",
            price: price("double", [
              "strawberry-daiquiri",
              "strawberry-daiquiri",
            ]),
            priceValidUntil,
            priceCurrency: "USD",
            itemCondition: "https://schema.org/NewCondition",
            availability: "https://schema.org/InStock",
            name: `2x ${table.mixerLabel("strawberry-daiquiri")}`,
          },
        ],
      },
      {
        "@type": "Product",
        name: machinePackages[2].name,
        description: machinePackages[2].description,
        image: `${SITE_URL}/og-image.jpg`,
        offers: [
          {
            "@type": "Offer",
            price: price("triple"),
            priceValidUntil,
            priceCurrency: "USD",
            itemCondition: "https://schema.org/NewCondition",
            availability: "https://schema.org/InStock",
            name: "Machine Only",
          },
          {
            "@type": "Offer",
            price: price("triple", [
              "non-alcoholic",
              "non-alcoholic",
              "non-alcoholic",
            ]),
            priceValidUntil,
            priceCurrency: "USD",
            itemCondition: "https://schema.org/NewCondition",
            availability: "https://schema.org/InStock",
            name: `3x ${table.mixerLabel("non-alcoholic")}`,
          },
          {
            "@type": "Offer",
            price: price("triple", ["margarita", "margarita", "margarita"]),
            priceValidUntil,
            priceCurrency: "USD",
            itemCondition: "https://schema.org/NewCondition",
            availability: "https://schema.org/InStock",
            name: `3x ${table.mixerLabel("margarita")}`,
          },
          {
            "@type": "Offer",
            price: price("triple", [
              "pina-colada",
              "pina-colada",
              "pina-colada",
            ]),
            priceValidUntil,
            priceCurrency: "USD",
            itemCondition: "https://schema.org/NewCondition",
            availability: "https://schema.org/InStock",
            name: `3x ${table.mixerLabel("pina-colada")}`,
          },
          {
            "@type": "Offer",
            price: price("triple", [
              "strawberry-daiquiri",
              "strawberry-daiquiri",
              "strawberry-daiquiri",
            ]),
            priceValidUntil,
            priceCurrency: "USD",
            itemCondition: "https://schema.org/NewCondition",
            availability: "https://schema.org/InStock",
            name: `3x ${table.mixerLabel("strawberry-daiquiri")}`,
          },
        ],
      },
      {
        "@type": "Product",
        name: machinePackages[3].name,
        description: machinePackages[3].description,
        image: `${SITE_URL}/og-image.jpg`,
        offers: [
          {
            "@type": "Offer",
            price: price("quad"),
            priceValidUntil,
            priceCurrency: "USD",
            itemCondition: "https://schema.org/NewCondition",
            availability: "https://schema.org/InStock",
            name: "Machine Only",
          },
          {
            "@type": "Offer",
            price: price("quad", [
              "non-alcoholic",
              "non-alcoholic",
              "non-alcoholic",
              "non-alcoholic",
            ]),
            priceValidUntil,
            priceCurrency: "USD",
            itemCondition: "https://schema.org/NewCondition",
            availability: "https://schema.org/InStock",
            name: `4x ${table.mixerLabel("non-alcoholic")}`,
          },
          {
            "@type": "Offer",
            price: price("quad", [
              "margarita",
              "margarita",
              "margarita",
              "margarita",
            ]),
            priceValidUntil,
            priceCurrency: "USD",
            itemCondition: "https://schema.org/NewCondition",
            availability: "https://schema.org/InStock",
            name: `4x ${table.mixerLabel("margarita")}`,
          },
          {
            "@type": "Offer",
            price: price("quad", [
              "pina-colada",
              "pina-colada",
              "pina-colada",
              "pina-colada",
            ]),
            priceValidUntil,
            priceCurrency: "USD",
            itemCondition: "https://schema.org/NewCondition",
            availability: "https://schema.org/InStock",
            name: `4x ${table.mixerLabel("pina-colada")}`,
          },
          {
            "@type": "Offer",
            price: price("quad", [
              "strawberry-daiquiri",
              "strawberry-daiquiri",
              "strawberry-daiquiri",
              "strawberry-daiquiri",
            ]),
            priceValidUntil,
            priceCurrency: "USD",
            itemCondition: "https://schema.org/NewCondition",
            availability: "https://schema.org/InStock",
            name: `4x ${table.mixerLabel("strawberry-daiquiri")}`,
          },
        ],
      },
    ],
  };
}

export const metadata: Metadata = {
  alternates: { canonical: "/pricing" },
  title: "Pricing | SATX Ritas Rentals - Frozen Drink Machine Rentals",
  description:
    "Transparent pricing for frozen drink machine rentals in San Antonio. Professional delivery, setup and pickup, priced by your ZIP code. Single, double, triple and quad tank machines available with various mixer options.",
  openGraph: {
    title: "Pricing | SATX Ritas Rentals - Frozen Drink Machine Rentals",
    description:
      "Transparent pricing for frozen drink machine rentals in San Antonio. Professional delivery, setup and pickup, priced by your ZIP code. Single, double, triple and quad tank machines available with various mixer options.",
    url: `${SITE_URL}/pricing`,
    images: [`${SITE_URL}/og-image.jpg`],
    type: "website",
  },
};

// Without this the page is prerendered and today's prices are frozen into
// the build, which is exactly how /long-term-lease hid lease-tier edits until
// the next deploy.
export const revalidate = 60;

export default async function PricingPage() {
  const settings = await getPublicSettingsSafe("Pricing page");
  // The flat term of the delivery charge. Every order pays it; only the
  // distance surcharge on top varies, and that needs a ZIP this page has not
  // been given. So the Offer prices below are the cheapest an order can be.
  //
  // Read from `deliveryZones.baseFee`, never from `fees.deliveryFee` — the
  // latter is the retired flat charge and still defaults to the same $20, so
  // the two agree until the first time an admin moves the base fee and then
  // disagree silently.
  const baseDeliveryFee =
    settings.deliveryZones?.baseFee ?? DEFAULT_BASE_DELIVERY_FEE;
  const overrides: PricingOverrides = {
    ...settings.fees,
    deliveryFee: baseDeliveryFee,
    machines: settings.machines as PricingOverrides["machines"],
    mixers: settings.mixers as PricingOverrides["mixers"],
  };
  const table = publicPriceTable(overrides);

  // Far enough ahead that the value is never already past, close enough that
  // it tracks the prices actually being served.
  const priceValidUntil = offerPriceValidUntil();
  const jsonLd = buildJsonLd(overrides, priceValidUntil);

  return (
    <>
      <ViewItemListTracker
        listName="pricing_page"
        items={machinePackages.map((pkg) => ({
          item_id: `machine-${pkg.type}`,
          item_name: pkg.name,
          item_category: "machine",
          price: table.machineBasePrice(pkg.type),
        }))}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />
      {/* Only the service-area pages emitted breadcrumbs, so the main funnel
          pages gave Google no trail to render in the SERP. */}
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(
            breadcrumbJsonLd([{ name: "Pricing", path: "/pricing" }]),
          ),
        }}
      />
      <div className="min-h-screen relative overflow-hidden bg-linear-to-br from-light via-margarita/10 to-teal/20 dark:from-charcoal dark:via-margarita/5 dark:to-teal/10">
        {/* Decorative Elements */}
        <div className="absolute inset-0 pointer-events-none">
          <div className="absolute top-20 left-10 w-32 h-32 bg-orange/10 dark:bg-orange/5 rounded-full blur-2xl animate-pulse" />
          <div className="absolute bottom-20 right-10 w-40 h-40 bg-pink/10 dark:bg-pink/5 rounded-full blur-3xl animate-pulse" />
          <div className="absolute top-40 right-20 w-24 h-24 bg-margarita/10 dark:bg-margarita/5 rounded-full blur-xl animate-pulse" />
        </div>

        {/* Header */}
        <div className="mx-auto max-w-7xl">
          <div className="text-center pt-8">
            <div className="mb-4 inline-block">
              <span className="inline-block px-4 py-2 rounded-full bg-margarita/20 dark:bg-margarita/10 text-charcoal dark:text-white text-sm font-semibold tracking-wide uppercase animate-bounce">
                💎 Premium Service
              </span>
            </div>
            <h1 className="text-5xl md:text-6xl font-extrabold text-charcoal dark:text-white mb-2 tracking-tight">
              Transparent
              <span className="block text-transparent bg-clip-text bg-linear-to-r from-margarita via-teal to-orange mt-2 pb-2">
                Pricing & Service
              </span>
            </h1>
          </div>

          {/* Service Details */}
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
            <div className="grid md:grid-cols-3 gap-8 mb-8">
              <div className="bg-white/80 dark:bg-charcoal/50 backdrop-blur-xs rounded-2xl p-8 shadow-xl">
                <div className="text-4xl mb-4">🚚</div>
                <h3 className="text-xl font-bold text-charcoal dark:text-white mb-2">
                  Professional Delivery
                </h3>
                <p className="text-charcoal/70 dark:text-white/70">
                  We handle all the heavy lifting. Our team will deliver your
                  machine at your preferred time, ensuring it arrives safely and
                  ready for setup.
                </p>
              </div>
              <div className="bg-white/80 dark:bg-charcoal/50 backdrop-blur-xs rounded-2xl p-8 shadow-xl">
                <div className="text-4xl mb-4">⚙️</div>
                <h3 className="text-xl font-bold text-charcoal dark:text-white mb-2">
                  Expert Setup
                </h3>
                <p className="text-charcoal/70 dark:text-white/70">
                  Our technicians will professionally install and configure your
                  machine, provide operational training, and ensure everything
                  is working perfectly.
                </p>
              </div>
              <div className="bg-white/80 dark:bg-charcoal/50 backdrop-blur-xs rounded-2xl p-8 shadow-xl">
                <div className="text-4xl mb-4">✨</div>
                <h3 className="text-xl font-bold text-charcoal dark:text-white mb-2">
                  Hassle-free Pickup
                </h3>
                <p className="text-charcoal/70 dark:text-white/70">
                  When your event is over, we will handle the cleanup and
                  pickup. No need to worry about cleaning or returning the
                  machine yourself.
                </p>
              </div>
            </div>

            {/* Pricing Breakdown */}
            <div className="bg-white/90 dark:bg-charcoal/50 backdrop-blur-xs rounded-2xl p-8 shadow-xl mb-8">
              <h2 className="text-3xl font-bold text-charcoal dark:text-white mb-8 text-center">
                Understanding Our Pricing
              </h2>

              {/* Per-day pricing callout */}
              <div className="bg-margarita/10 dark:bg-margarita/20 border border-margarita/30 rounded-xl p-4 mb-8 text-center">
                <p className="text-charcoal dark:text-white font-medium">
                  📅 Machine and mixer rates are{" "}
                  <span className="font-bold text-orange">per day</span> — your
                  total is calculated as rate × number of rental days. Delivery
                  is two one-time charges: a ${formatPrice(baseDeliveryFee)}{" "}
                  delivery and setup fee every order pays, plus a distance
                  surcharge set by your ZIP code. Both are quoted before you
                  book. Party extras are also priced per day.
                </p>
              </div>

              <div className="max-w-3xl mx-auto">
                <div className="grid grid-cols-3 gap-8 mb-8">
                  <div className="relative">
                    <Image
                      src="/vevor-15l-slushy-3.webp"
                      alt="Single Tank Frozen Drink Machine"
                      width={800}
                      height={600}
                      sizes="(min-width: 768px) 33vw, 100vw"
                      className="w-full h-full object-cover rounded-lg"
                    />
                  </div>
                  <div className="relative">
                    <Image
                      src="/vevor-30l-slushy-4.webp"
                      alt="Double Tank Frozen Drink Machine"
                      width={800}
                      height={600}
                      sizes="(min-width: 768px) 33vw, 100vw"
                      className="w-full h-full object-cover rounded-lg"
                    />
                  </div>
                  <div className="relative">
                    <Image
                      src="/vevor-45l-slushy-1.webp"
                      alt="Triple Tank Frozen Drink Machine"
                      width={800}
                      height={600}
                      sizes="(min-width: 768px) 33vw, 100vw"
                      className="w-full h-full object-cover rounded-lg"
                    />
                  </div>
                </div>

                <div className="text-charcoal/70 dark:text-white/70">
                  <h4 className="text-lg font-semibold text-charcoal dark:text-white mb-4">
                    Machine Options
                  </h4>
                  <div className="grid grid-cols-2 lg:grid-cols-4 gap-8 mb-8">
                    <div>
                      <p className="font-medium text-charcoal dark:text-white mb-2">
                        15L Single Tank Machine
                      </p>
                      <p className="mb-2">
                        Perfect for intimate gatherings and smaller events. Up
                        to 1 mixer flavor.
                      </p>
                      <p className="font-semibold">
                        ${formatPrice(table.machineBasePrice("single"))}/day
                      </p>
                    </div>
                    <div>
                      <p className="font-medium text-charcoal dark:text-white mb-2">
                        30L Double Tank Machine
                      </p>
                      <p className="mb-2">
                        Ideal for larger events. Each tank can hold a different
                        flavor. Up to 2 mixers.
                      </p>
                      <p className="font-semibold">
                        ${formatPrice(table.machineBasePrice("double"))}/day
                      </p>
                    </div>
                    <div>
                      <p className="font-medium text-charcoal dark:text-white mb-2">
                        45L Triple Tank Machine
                      </p>
                      <p className="mb-2">
                        The ultimate machine for large events and variety. Up to
                        3 different flavors.
                      </p>
                      <p className="font-semibold">
                        ${formatPrice(table.machineBasePrice("triple"))}/day
                      </p>
                    </div>
                    <div>
                      <p className="font-medium text-charcoal dark:text-white mb-2">
                        60L Quad Tank Machine
                      </p>
                      <p className="mb-2">
                        Our biggest machine, for the biggest crowds. Up to 4
                        different flavors.
                      </p>
                      <p className="font-semibold">
                        ${formatPrice(table.machineBasePrice("quad"))}/day
                      </p>
                    </div>
                  </div>

                  <h4 className="text-lg font-semibold text-charcoal dark:text-white mb-4">
                    Mixer Options{" "}
                    <span className="text-sm font-normal text-charcoal/70 dark:text-white/60">
                      (per tank, per day)
                    </span>
                  </h4>
                  <div className="grid grid-cols-2 gap-4 mb-8">
                    <div>
                      <p>
                        <span className="font-medium">
                          {table.mixerLabel("non-alcoholic")}:
                        </span>{" "}
                        ${formatPrice(table.mixerPrice("non-alcoholic"))}/day
                      </p>
                      <p className="text-xs text-charcoal/70 dark:text-white/60 mb-2">
                        {mixerDetails["non-alcoholic"].description}
                      </p>
                      <p>
                        <span className="font-medium">
                          {table.mixerLabel("margarita")}:
                        </span>{" "}
                        ${formatPrice(table.mixerPrice("margarita"))}/day
                      </p>
                      <p className="text-xs text-charcoal/70 dark:text-white/60">
                        {mixerDetails["margarita"].description}
                      </p>
                    </div>
                    <div>
                      <p>
                        <span className="font-medium">
                          {table.mixerLabel("pina-colada")}:
                        </span>{" "}
                        ${formatPrice(table.mixerPrice("pina-colada"))}/day
                      </p>
                      <p className="text-xs text-charcoal/70 dark:text-white/60 mb-2">
                        {mixerDetails["pina-colada"].description}
                      </p>
                      <p>
                        <span className="font-medium">
                          {table.mixerLabel("strawberry-daiquiri")}:
                        </span>{" "}
                        ${formatPrice(table.mixerPrice("strawberry-daiquiri"))}
                        /day
                      </p>
                      <p className="text-xs text-charcoal/70 dark:text-white/60">
                        {mixerDetails["strawberry-daiquiri"].description}
                      </p>
                    </div>
                  </div>

                  <h4 className="text-lg font-semibold text-charcoal dark:text-white mb-4">
                    Fees
                  </h4>
                  <div className="grid grid-cols-3 gap-4 mb-8">
                    <p>
                      {/* Two terms, and both have to be named. "Included" was
                          true of the setup and false of the delivery: every
                          order pays the flat fee, so a $0 ZIP read as free
                          delivery here and was billed $20 at checkout. The
                          figure is read from Settings rather than typed,
                          because quoting a hardcoded one is what made this page
                          disagree with checkout the first time. */}
                      <span className="font-medium">Delivery & Setup:</span>
                      <br />${formatPrice(baseDeliveryFee)} + distance surcharge
                      by ZIP
                    </p>
                    <p>
                      <span className="font-medium">Sales Tax:</span>
                      <br />
                      8.25%
                    </p>
                    <p>
                      <span className="font-medium">Processing:</span>
                      <br />
                      3%
                    </p>
                  </div>

                  <div className="text-center mt-8">
                    <Link
                      href="/order"
                      className="inline-block px-8 py-4 bg-margarita hover:bg-margarita/90 text-white font-semibold rounded-lg transition-colors text-lg"
                    >
                      Start Your Order
                    </Link>
                  </div>
                </div>
              </div>
            </div>

            {/* Party Extras */}
            <div className="bg-white/90 dark:bg-charcoal/50 backdrop-blur-xs rounded-2xl p-8 shadow-xl mb-8">
              <h2 className="text-3xl font-bold text-charcoal dark:text-white mb-2 text-center">
                Party Extras
              </h2>
              <p className="text-charcoal/70 dark:text-white/70 text-center mb-8">
                Add-ons to make your event even more memorable — all priced per
                day.
              </p>
              <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-6">
                {extraItems.map((item) => (
                  <div
                    key={item.id}
                    className="bg-white dark:bg-charcoal/30 rounded-xl overflow-hidden shadow-md flex flex-col"
                  >
                    <div className="relative w-full aspect-square">
                      {item.image && (
                        <Image
                          src={item.image}
                          alt={item.name}
                          fill
                          sizes="(min-width: 768px) 25vw, 50vw"
                          className="object-cover"
                        />
                      )}
                    </div>
                    <div className="p-4 flex flex-col flex-1">
                      <h3 className="font-bold text-charcoal dark:text-white mb-1">
                        {item.name}
                      </h3>
                      <p className="text-sm text-charcoal/70 dark:text-white/70 flex-1 mb-3">
                        {item.description}
                      </p>
                      <div className="flex items-center justify-between">
                        <span className="text-lg font-bold text-orange">
                          ${formatPrice(item.price)}/day
                        </span>
                        {item.allowQuantity && (
                          <span className="text-xs text-charcoal/70 dark:text-white/60 bg-margarita/10 px-2 py-1 rounded-full">
                            Quantity available
                          </span>
                        )}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
              <div className="text-center mt-8">
                <Link
                  href="/order"
                  className="inline-block px-8 py-4 bg-margarita hover:bg-margarita/90 text-white font-semibold rounded-lg transition-colors text-lg"
                >
                  Add Extras to Your Order
                </Link>
              </div>
            </div>

            {/* Value Proposition */}
            <div className="bg-linear-to-r from-margarita/20 to-teal/20 dark:from-margarita/10 dark:to-teal/10 rounded-2xl p-8 shadow-xl">
              <h2 className="text-3xl font-bold text-charcoal dark:text-white mb-6 text-center">
                Why Our Service Stands Out
              </h2>
              <div className="grid md:grid-cols-2 gap-8">
                <div className="space-y-4">
                  <div className="flex items-start">
                    <svg
                      className="w-6 h-6 text-margarita dark:text-margarita-dark mr-3 shrink-0 mt-1"
                      fill="none"
                      stroke="currentColor"
                      viewBox="0 0 24 24"
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth="2"
                        d="M5 13l4 4L19 7"
                      />
                    </svg>
                    <div>
                      <h3 className="font-semibold text-charcoal dark:text-white">
                        24/7 Support
                      </h3>
                      <p className="text-charcoal/70 dark:text-white/70">
                        Technical assistance available throughout your rental
                        period
                      </p>
                    </div>
                  </div>
                  <div className="flex items-start">
                    <svg
                      className="w-6 h-6 text-margarita dark:text-margarita-dark mr-3 shrink-0 mt-1"
                      fill="none"
                      stroke="currentColor"
                      viewBox="0 0 24 24"
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth="2"
                        d="M5 13l4 4L19 7"
                      />
                    </svg>
                    <div>
                      <h3 className="font-semibold text-charcoal dark:text-white">
                        Professional Training
                      </h3>
                      <p className="text-charcoal/70 dark:text-white/70">
                        On-site instruction for proper machine operation
                      </p>
                    </div>
                  </div>
                  <div className="flex items-start">
                    <svg
                      className="w-6 h-6 text-margarita dark:text-margarita-dark mr-3 shrink-0 mt-1"
                      fill="none"
                      stroke="currentColor"
                      viewBox="0 0 24 24"
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth="2"
                        d="M5 13l4 4L19 7"
                      />
                    </svg>
                    <div>
                      <h3 className="font-semibold text-charcoal dark:text-white">
                        Quality Equipment
                      </h3>
                      <p className="text-charcoal/70 dark:text-white/70">
                        Commercial-grade machines maintained to the highest
                        standards
                      </p>
                    </div>
                  </div>
                </div>
                <div className="space-y-4">
                  <div className="flex items-start">
                    <svg
                      className="w-6 h-6 text-margarita dark:text-margarita-dark mr-3 shrink-0 mt-1"
                      fill="none"
                      stroke="currentColor"
                      viewBox="0 0 24 24"
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth="2"
                        d="M5 13l4 4L19 7"
                      />
                    </svg>
                    <div>
                      <h3 className="font-semibold text-charcoal dark:text-white">
                        Sanitized Equipment
                      </h3>
                      <p className="text-charcoal/70 dark:text-white/70">
                        Thoroughly cleaned and sanitized before every rental
                      </p>
                    </div>
                  </div>
                  <div className="flex items-start">
                    <svg
                      className="w-6 h-6 text-margarita dark:text-margarita-dark mr-3 shrink-0 mt-1"
                      fill="none"
                      stroke="currentColor"
                      viewBox="0 0 24 24"
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth="2"
                        d="M5 13l4 4L19 7"
                      />
                    </svg>
                    <div>
                      <h3 className="font-semibold text-charcoal dark:text-white">
                        Flexible Scheduling
                      </h3>
                      <p className="text-charcoal/70 dark:text-white/70">
                        Delivery and pickup times that work with your event
                        schedule
                      </p>
                    </div>
                  </div>
                  <div className="flex items-start">
                    <svg
                      className="w-6 h-6 text-margarita dark:text-margarita-dark mr-3 shrink-0 mt-1"
                      fill="none"
                      stroke="currentColor"
                      viewBox="0 0 24 24"
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth="2"
                        d="M5 13l4 4L19 7"
                      />
                    </svg>
                    <div>
                      <h3 className="font-semibold text-charcoal dark:text-white">
                        No Hidden Fees
                      </h3>
                      <p className="text-charcoal/70 dark:text-white/70">
                        Delivery, setup and pickup all priced up front — the
                        delivery fee and your ZIP&rsquo;s surcharge are both
                        quoted before you book
                      </p>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Booking CTA */}
            <BookingCTA className="mt-8" />
          </div>
        </div>
      </div>
    </>
  );
}
