import type { TimePreference } from "@/lib/specific-time-charge";

export type { TimePreference };
export type MachineType = "single" | "double" | "triple" | "quad";
export type MachineCapacity = 15 | 30 | 45 | 60;
export type MixerType =
  "non-alcoholic" | "margarita" | "pina-colada" | "strawberry-daiquiri";
export type PaymentStatus = "pending" | "completed" | "failed" | "refunded";
export type RentalStatus =
  | "pending"
  | "pending_payment"
  | "confirmed"
  | "in-progress"
  | "completed"
  | "cancelled";

export interface CustomerAddress {
  street: string;
  city: string;
  state: string;
  zipCode: string;
}

export interface Customer {
  name: string;
  email: string;
  phone: string;
  address: CustomerAddress;
}

export interface Payment {
  paypalTransactionId: string | null;
  amount: number;
  status: PaymentStatus;
  date: Date;
}

// Import the ExtraItem interface from the order types
import { ExtraItem } from "@/components/order/types";

export interface MargaritaRental {
  _id?: string; // MongoDB document ID
  machineType: MachineType;
  capacity: MachineCapacity;
  selectedMixers: MixerType[];
  selectedExtras?: ExtraItem[]; // Array of extra items with optional quantity
  price: number;
  rentalDate: string;
  rentalTime: string;
  /** Absent on orders taken before preferences were stored — read through
   * `legPreference()`. */
  rentalTimePreference?: TimePreference;
  returnDate: string;
  returnTime: string;
  returnTimePreference?: TimePreference;
  customer: Customer;
  payment?: Payment;
  status: RentalStatus;
  notes?: string;
  createdAt?: Date;
  updatedAt?: Date;
  paypalOrderId?: string;
  isServiceDiscount?: boolean; // Flag for service personnel discount
}
