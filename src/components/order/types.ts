import type { MachineCapacity, MachineType } from "@/types";
import { MixerType } from "@/lib/rental-data";
// Type-only, so the cycle with ./utils is erased at compile time.
import type { SettingsOverrides } from "./utils";
import type { TimePreference } from "@/lib/specific-time-charge";

export type OrderStep = "date" | "machine" | "details" | "extras" | "review";

export interface ExtraItem {
  id: string;
  name: string;
  description: string;
  price: number;
  image?: string;
  allowQuantity?: boolean;
  quantity?: number;
  pricingType?: "per-day" | "flat";
}

export interface OrderFormData {
  machineType: MachineType;
  capacity: MachineCapacity;
  selectedMixers: MixerType[];
  selectedExtras: ExtraItem[];
  price: number;
  rentalDate: string;
  rentalTime: string;
  rentalTimePreference: TimePreference;
  returnDate: string;
  returnTime: string;
  returnTimePreference: TimePreference;
  customer: {
    name: string;
    email: string;
    phone: string;
    /** Optional SMS opt-in, never required to book. Absent on drafts saved
     * before the checkbox existed. */
    smsConsent?: boolean;
    address: {
      street: string;
      city: string;
      state: string;
      zipCode: string;
    };
  };
  notes: string;
  isServiceDiscount: boolean;
}

export interface StepProps {
  formData: OrderFormData;
  onInputChange: (
    e: React.ChangeEvent<
      HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement
    >,
  ) => void;
  error: string | null;
  agreedToTerms?: boolean;
  setAgreedToTerms?: (value: boolean) => void;
  onAvailabilityError?: (errorMsg: string | null) => void;
  /**
   * Reports whether an availability check is still in flight, so the parent
   * can hold "Next" until the answer lands rather than letting the customer
   * walk to review on a machine the server will refuse.
   */
  onAvailabilityChecking?: (checking: boolean) => void;
  /**
   * The service/military discount is no longer offered to customers — the
   * self-serve checkbox was abused and was hard to reconcile. Nothing in the
   * order wizard sets this. The flag survives only so admins can apply a
   * discount by hand and so `computeOrderTotal` still honours existing
   * bookings that carry it.
   */
  isServiceDiscount?: boolean;
  /** Called just before redirect to success page so the parent can clear the draft */
  onSuccess?: () => void;
  /** Delivery window start hour (0–23), defaults to 8 */
  deliveryWindowStartHour?: number;
  /** Delivery window end hour (0–23), defaults to 18 */
  deliveryWindowEndHour?: number;
  /** Charge for pinning delivery to a clock time; `Settings.fees`, defaults to $25 */
  specificDeliveryTimeFee?: number;
  /** Charge for pinning pickup to a clock time; `Settings.fees`, defaults to $25 */
  specificPickupTimeFee?: number;
  /** Dynamic mixer list from settings; falls back to rental-data defaults when absent */
  mixers?: Array<{
    id: string;
    label: string;
    description: string;
    price: number;
  }>;
  /**
   * Admin pricing overrides from `/api/v1/settings`. Steps that compute or
   * display totals must pass this to `computeOrderTotal`, or they will show
   * hardcoded defaults while the sidebar and the emailed invoice show the
   * real, overridden figures.
   */
  settings?: SettingsOverrides;
}

export const steps: { id: OrderStep; label: string }[] = [
  { id: "date", label: "Select Dates" },
  { id: "machine", label: "Your Machine" },
  { id: "details", label: "Your Details" },
  { id: "extras", label: "Party Extras" },
  { id: "review", label: "Review & Confirm" },
];

export const extraItems: ExtraItem[] = [
  {
    id: "table-chairs",
    name: "Table & Chairs Set",
    description: "Six foot folding table with six folding chairs",
    price: 19.95,
    image: "/table-and-chairs-satx-ritas.webp",
    allowQuantity: true,
    quantity: 1,
  },
  {
    id: "cotton-candy",
    name: "Cotton Candy Machine",
    description:
      "Cotton Candy Machine with 50 servings including pink vanilla and blue raspberry",
    price: 49.95,
    image: "/cotton-candy-satx-ritas.webp",
  },
  {
    id: "bounce-castle",
    name: "Inflatable Bounce Castle",
    description: "An inflatable bounce castle for kids",
    price: 99.95,
    image: "/bounce-house-satx-ritas.webp",
  },
  {
    id: "popcorn-machine",
    name: "Popcorn Machine",
    description: "Popcorn machine with at least 100 servings",
    price: 49.95,
    image: "/popcorn-machine-satx-ritas.webp",
  },
];

export const inputClassName =
  "w-full px-4 py-3 bg-white dark:bg-white border-2 border-transparent rounded-xl focus:outline-hidden focus:border-orange/50 transition-colors text-charcoal";
export const labelClassName =
  "block text-charcoal dark:text-white font-medium mb-2";
