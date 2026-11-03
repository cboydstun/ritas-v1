import { MixerType, MachinePackage } from "@/lib/rental-data";
import { MachineType, type MachineCapacity } from "@/types";

export interface MachineConfig extends MachinePackage {
  image: string;
  isPopular?: boolean;
  guestRange: {
    min: number;
    max: number;
  };
}

export interface MachineAvailability {
  machineType: MachineType;
  capacity: MachineCapacity;
  date: string;
  available: boolean;
  stockCount?: number;
  isLimited?: boolean;
}

export interface MachineCardProps {
  machineType: MachineType;
  name: string;
  capacity: MachineCapacity;
  basePrice: number;
  isSelected: boolean;
  isAvailable?: boolean;
  isPopular?: boolean;
  onSelect: (machineType: MachineType) => void;
  image: string;
  guestRange?: { min: number; max: number };
}

export interface MixerCardProps {
  mixerType: MixerType | null;
  name: string;
  price: number;
  description: string;
  isSelected: boolean;
  tankIndex: number;
  onChange: (mixerType: MixerType | null, tankIndex: number) => void;
  image?: string;
}

// Type guards
export function isMachineType(value: string): value is MachineType {
  return ["single", "double", "triple", "quad"].includes(value);
}

export function isMixerType(value: string): value is MixerType {
  return [
    "non-alcoholic",
    "margarita",
    "pina-colada",
    "strawberry-daiquiri",
  ].includes(value);
}
