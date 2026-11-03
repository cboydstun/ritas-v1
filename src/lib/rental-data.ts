import type { MachineCapacity, MachineType } from "@/types";
export type MixerType =
  "non-alcoholic" | "margarita" | "pina-colada" | "strawberry-daiquiri";

export interface MixerDetails {
  label: string;
  description: string;
  price: number;
}

export interface MachinePackage {
  type: MachineType;
  capacity: MachineCapacity;
  name: string;
  description: string;
  basePrice: number;
  maxMixers: number;
  features: string[];
}

export const mixerDetails: Record<MixerType, MixerDetails> = {
  "non-alcoholic": {
    label: "Kool Aid Grape or Cherry Mixer",
    description:
      "½ gal concentrate + 2 gal water = ~2.5 gal of drink. Naturally alcohol-free — perfect for all ages.",
    price: 19.95,
  },
  margarita: {
    label: "Margarita Mixer",
    description:
      "½ gal concentrate + 2 gal water = ~2.5 gal of drink. Add your own tequila (max 1.75L/tank) — alcohol not included.",
    price: 19.95,
  },
  "pina-colada": {
    label: "Piña Colada Mixer",
    description:
      "½ gal concentrate + 2 gal water = ~2.5 gal of drink. Add your own rum (max 1.75L/tank) — alcohol not included.",
    price: 24.95,
  },
  "strawberry-daiquiri": {
    label: "Strawberry Daiquiri Mixer",
    description:
      "½ gal concentrate + 2 gal water = ~2.5 gal of drink. Add your own rum (max 1.75L/tank) — alcohol not included.",
    price: 24.95,
  },
};

export const machinePackages: MachinePackage[] = [
  {
    type: "single",
    capacity: 15,
    name: "15L Single Tank Machine",
    description: "Perfect for smaller gatherings and parties",
    basePrice: 124.95,
    maxMixers: 1,
    features: [
      "15L Capacity",
      "Single Tank System",
      "Easy to Use Controls",
      "Professional Setup & Training",
      "Cleaning Included",
      "24/7 Support",
    ],
  },
  {
    type: "double",
    capacity: 30,
    name: "30L Double Tank Machine",
    description: "Ideal for larger events and multiple flavors",
    basePrice: 149.95,
    maxMixers: 2,
    features: [
      "30L Total Capacity",
      "Dual Tank System",
      "Two Different Flavors",
      "Professional Setup & Training",
      "Cleaning Included",
      "24/7 Support",
      "Temperature Control",
    ],
  },
  {
    type: "triple",
    capacity: 45,
    name: "45L Triple Tank Machine",
    description: "The ultimate machine for large events and variety",
    basePrice: 174.95,
    maxMixers: 3,
    features: [
      "45L Total Capacity",
      "Triple Tank System",
      "Three Different Flavors",
      "Professional Setup & Training",
      "Cleaning Included",
      "24/7 Support",
      "Temperature Control",
    ],
  },
  {
    type: "quad",
    capacity: 60,
    name: "60L Quad Tank Machine",
    description: "Our biggest machine: four flavors for the biggest crowds",
    basePrice: 199.95,
    maxMixers: 4,
    features: [
      "60L Total Capacity",
      "Quad Tank System",
      "Four Different Flavors",
      "Professional Setup & Training",
      "Cleaning Included",
      "24/7 Support",
      "Temperature Control",
    ],
  },
];

/** Every machine type, smallest first. The one ordered list of the catalogue. */
export const MACHINE_TYPES: readonly MachineType[] = machinePackages.map(
  (p) => p.type,
);

/** The catalogue entry for a machine type. Throws on an unknown type. */
export function machinePackageFor(type: MachineType): MachinePackage {
  const pkg = machinePackages.find((p) => p.type === type);
  if (!pkg) throw new Error(`Unknown machine type: ${type}`);
  return pkg;
}

/**
 * How many mixers (tanks) a machine takes. Every limit — the order form, the
 * zod schema, the Rental model validator, the notification copy — reads this,
 * so a new machine is one `machinePackages` entry, not a hunt for ternaries
 * that silently fall back to three.
 */
export function maxMixersFor(type: MachineType): number {
  return machinePackageFor(type).maxMixers;
}

/** A machine's capacity in litres. */
export function capacityFor(type: MachineType): MachineCapacity {
  return machinePackageFor(type).capacity;
}

const SHORT_LABELS: Record<MachineType, string> = {
  single: "Single",
  double: "Double",
  triple: "Triple",
  quad: "Quad",
};

/** "Single" | "Double" | "Triple" | "Quad" — as in "45L Triple Tank Machine". */
export function machineShortLabel(type: string): string {
  return SHORT_LABELS[type as MachineType] ?? "Single";
}
