"use client";

import { useState, useEffect, useId } from "react";
import AdminLayout from "@/components/admin/AdminLayout";
import { leaseTiers as staticLeaseTiers } from "@/lib/lease-data";

interface MixerEntry {
  id: string;
  label: string;
  description: string;
  price: number;
}

type LeaseTierId = "single-15" | "double-30" | "triple-45";

interface LeaseTierSetting {
  monthlyRate: number;
  placementFee: number;
  minimumTermMonths: number;
  bestFor: string;
  features: string[];
  electrical: string;
  spaceRequirements: string;
}

interface SettingsData {
  fees: {
    deliveryFee: number;
    salesTaxRate: number;
    processingFeeRate: number;
    serviceDiscountRate: number;
    minOrderAmount: number;
    specificDeliveryTimeFee: number;
    specificPickupTimeFee: number;
  };
  machines: {
    single: { basePrice: number; inventory: number };
    double: { basePrice: number; inventory: number };
    triple: { basePrice: number; inventory: number };
    quad: { basePrice: number; inventory: number };
  };
  mixers: Record<string, { label: string; description: string; price: number }>;
  extras: Record<string, { price: number }>;
  operations: {
    deliveryWindowStartHour: number;
    deliveryWindowEndHour: number;
  };
  documentation: {
    pdfUrl: string;
    pdfLabel: string;
  };
  leaseTiers: Record<LeaseTierId, LeaseTierSetting>;
}

function slugify(label: string) {
  return label
    .toLowerCase()
    .trim()
    .replace(/\s+/g, "-")
    .replace(/[^a-z0-9-]/g, "");
}

const defaultSettings: SettingsData = {
  fees: {
    deliveryFee: 20,
    salesTaxRate: 0.0825,
    processingFeeRate: 0.03,
    serviceDiscountRate: 0.1,
    minOrderAmount: 0,
    specificDeliveryTimeFee: 25,
    specificPickupTimeFee: 25,
  },
  machines: {
    single: { basePrice: 124.95, inventory: 3 },
    double: { basePrice: 149.95, inventory: 3 },
    triple: { basePrice: 174.95, inventory: 2 },
    quad: { basePrice: 199.95, inventory: 1 },
  },
  mixers: {
    "non-alcoholic": {
      label: "Kool Aid Grape or Cherry Mixer",
      description:
        "½ gal concentrate + 2 gal water = ~2.5 gal of drink. Naturally alcohol-free.",
      price: 19.95,
    },
    margarita: {
      label: "Margarita Mixer",
      description:
        "½ gal concentrate + 2 gal water = ~2.5 gal of drink. Add your own tequila.",
      price: 19.95,
    },
    "pina-colada": {
      label: "Piña Colada Mixer",
      description:
        "½ gal concentrate + 2 gal water = ~2.5 gal of drink. Add your own rum.",
      price: 24.95,
    },
    "strawberry-daiquiri": {
      label: "Strawberry Daiquiri Mixer",
      description:
        "½ gal concentrate + 2 gal water = ~2.5 gal of drink. Add your own rum.",
      price: 24.95,
    },
  },
  extras: {
    "table-chairs": { price: 19.95 },
    "cotton-candy": { price: 49.95 },
    "bounce-castle": { price: 99.95 },
    "popcorn-machine": { price: 49.95 },
  },
  operations: {
    deliveryWindowStartHour: 8,
    deliveryWindowEndHour: 18,
  },
  documentation: {
    pdfUrl: "",
    pdfLabel: "Download Lease Documentation (PDF)",
  },
  leaseTiers: Object.fromEntries(
    staticLeaseTiers.map((t) => [
      t.id,
      {
        monthlyRate: t.monthlyRate,
        placementFee: t.placementFee,
        minimumTermMonths: t.minimumTermMonths,
        bestFor: t.bestFor,
        features: t.features,
        electrical: t.electrical,
        spaceRequirements: t.spaceRequirements,
      },
    ]),
  ) as Record<LeaseTierId, LeaseTierSetting>,
};

function mixersToEntries(
  mixers: Record<string, { label: string; description: string; price: number }>,
): MixerEntry[] {
  return Object.entries(mixers).map(([id, m]) => ({
    id,
    label: m.label ?? id,
    description: m.description ?? "",
    price: m.price,
  }));
}

function entriesToMixers(
  entries: MixerEntry[],
): Record<string, { label: string; description: string; price: number }> {
  return Object.fromEntries(
    entries.map((e) => [
      e.id,
      { label: e.label, description: e.description, price: e.price },
    ]),
  );
}

function NumberInput({
  label,
  value,
  onChange,
  step = "0.01",
  min = "0",
}: {
  label: string;
  value: number;
  onChange: (v: number) => void;
  step?: string;
  min?: string;
}) {
  // The label was a sibling of the input with no htmlFor and no wrapping, so
  // there was no association at all: a screen reader announced every field on
  // this page — the one that sets every price, fee and inventory count — as
  // unlabelled, and clicking the text did not focus the input. useId keeps the
  // pairing unique across the many instances this helper renders.
  const inputId = useId();

  return (
    <div>
      <label
        htmlFor={inputId}
        className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1"
      >
        {label}
      </label>
      <input
        id={inputId}
        type="number"
        step={step}
        min={min}
        value={value}
        onChange={(e) => onChange(parseFloat(e.target.value) || 0)}
        className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md bg-white dark:bg-gray-700 text-gray-900 dark:text-white text-sm"
      />
    </div>
  );
}

function SectionCard({
  title,
  children,
  onSave,
  saving,
  saved,
  fullWidth,
}: {
  title: string;
  children: React.ReactNode;
  onSave: () => void;
  saving: boolean;
  saved: boolean;
  fullWidth?: boolean;
}) {
  return (
    <div className="bg-white dark:bg-gray-800 rounded-lg shadow-sm p-6 mb-6">
      <h2 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">
        {title}
      </h2>
      {fullWidth ? (
        <div className="mb-4">{children}</div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-4">
          {children}
        </div>
      )}
      <div className="flex items-center gap-3">
        <button
          onClick={onSave}
          disabled={saving}
          className="px-4 py-2 bg-teal hover:bg-teal/90 text-white text-sm font-medium rounded-lg transition-colors disabled:opacity-60"
        >
          {saving ? "Saving..." : "Save"}
        </button>
        {saved && (
          <span className="text-sm text-green-600 dark:text-green-400">
            Saved!
          </span>
        )}
      </div>
    </div>
  );
}

export default function SettingsPage() {
  const [settings, setSettings] = useState<SettingsData>(defaultSettings);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState<Record<string, boolean>>({});
  const [saved, setSaved] = useState<Record<string, boolean>>({});

  // Mixer CRUD state
  const [mixerEntries, setMixerEntries] = useState<MixerEntry[]>(
    mixersToEntries(defaultSettings.mixers),
  );
  const [newMixer, setNewMixer] = useState<Omit<MixerEntry, "id">>({
    label: "",
    description: "",
    price: 0,
  });
  const [showAddMixer, setShowAddMixer] = useState(false);

  useEffect(() => {
    fetch("/api/admin/settings")
      .then((res) => {
        if (!res.ok) throw new Error("Failed to fetch settings");
        return res.json();
      })
      .then((data: SettingsData) => {
        setSettings({
          ...data,
          machines: {
            single: {
              basePrice:
                data.machines?.single?.basePrice ??
                defaultSettings.machines.single.basePrice,
              inventory:
                data.machines?.single?.inventory ??
                defaultSettings.machines.single.inventory,
            },
            double: {
              basePrice:
                data.machines?.double?.basePrice ??
                defaultSettings.machines.double.basePrice,
              inventory:
                data.machines?.double?.inventory ??
                defaultSettings.machines.double.inventory,
            },
            triple: {
              basePrice:
                data.machines?.triple?.basePrice ??
                defaultSettings.machines.triple.basePrice,
              inventory:
                data.machines?.triple?.inventory ??
                defaultSettings.machines.triple.inventory,
            },
            quad: {
              basePrice:
                data.machines?.quad?.basePrice ??
                defaultSettings.machines.quad.basePrice,
              inventory:
                data.machines?.quad?.inventory ??
                defaultSettings.machines.quad.inventory,
            },
          },
          leaseTiers: data.leaseTiers ?? defaultSettings.leaseTiers,
          documentation: data.documentation ?? defaultSettings.documentation,
        });
        setMixerEntries(mixersToEntries(data.mixers ?? defaultSettings.mixers));
      })
      .catch((err) =>
        setError(
          err instanceof Error ? err.message : "Failed to load settings",
        ),
      )
      .finally(() => setLoading(false));
  }, []);

  const saveSection = async (
    section: string,
    overrideSettings?: SettingsData,
  ) => {
    setSaving((prev) => ({ ...prev, [section]: true }));
    setSaved((prev) => ({ ...prev, [section]: false }));
    setError(null);

    const payload = overrideSettings ?? settings;

    try {
      const res = await fetch("/api/admin/settings", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      if (!res.ok) {
        const data = await res.json();
        throw new Error(data.message || "Failed to save settings");
      }

      const updated: SettingsData = await res.json();
      setSettings({
        ...updated,
        machines: {
          single: {
            basePrice:
              updated.machines?.single?.basePrice ??
              defaultSettings.machines.single.basePrice,
            inventory:
              updated.machines?.single?.inventory ??
              defaultSettings.machines.single.inventory,
          },
          double: {
            basePrice:
              updated.machines?.double?.basePrice ??
              defaultSettings.machines.double.basePrice,
            inventory:
              updated.machines?.double?.inventory ??
              defaultSettings.machines.double.inventory,
          },
          triple: {
            basePrice:
              updated.machines?.triple?.basePrice ??
              defaultSettings.machines.triple.basePrice,
            inventory:
              updated.machines?.triple?.inventory ??
              defaultSettings.machines.triple.inventory,
          },
          quad: {
            basePrice:
              updated.machines?.quad?.basePrice ??
              defaultSettings.machines.quad.basePrice,
            inventory:
              updated.machines?.quad?.inventory ??
              defaultSettings.machines.quad.inventory,
          },
        },
        leaseTiers: updated.leaseTiers ?? defaultSettings.leaseTiers,
        documentation: updated.documentation ?? defaultSettings.documentation,
      });
      setMixerEntries(
        mixersToEntries(updated.mixers ?? defaultSettings.mixers),
      );
      setSaved((prev) => ({ ...prev, [section]: true }));
      setTimeout(
        () => setSaved((prev) => ({ ...prev, [section]: false })),
        3000,
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to save settings");
    } finally {
      setSaving((prev) => ({ ...prev, [section]: false }));
    }
  };

  const saveMixers = () => {
    const updatedSettings: SettingsData = {
      ...settings,
      mixers: entriesToMixers(mixerEntries),
    };
    setSettings(updatedSettings);
    saveSection("mixers", updatedSettings);
  };

  const updateMixerEntry = (
    index: number,
    field: keyof MixerEntry,
    value: string | number,
  ) => {
    setMixerEntries((prev) => {
      const next = [...prev];
      next[index] = { ...next[index], [field]: value };
      // Auto-update id when label changes (only if id currently matches the old slugified label)
      if (field === "label") {
        const oldSlug = slugify(prev[index].label);
        if (prev[index].id === oldSlug || prev[index].id === "") {
          next[index].id = slugify(value as string);
        }
      }
      return next;
    });
  };

  const deleteMixerEntry = (index: number) => {
    setMixerEntries((prev) => prev.filter((_, i) => i !== index));
  };

  const addMixer = () => {
    if (!newMixer.label.trim()) return;
    const id = slugify(newMixer.label);
    if (mixerEntries.some((e) => e.id === id)) {
      setError(
        `A mixer with the slug "${id}" already exists. Change the label.`,
      );
      return;
    }
    setMixerEntries((prev) => [
      ...prev,
      {
        id,
        label: newMixer.label.trim(),
        description: newMixer.description.trim(),
        price: newMixer.price,
      },
    ]);
    setNewMixer({ label: "", description: "", price: 0 });
    setShowAddMixer(false);
  };

  if (loading) {
    return (
      <AdminLayout>
        <div className="p-6">
          <h1 className="text-2xl font-bold text-gray-900 dark:text-white mb-6">
            Settings
          </h1>
          <div className="space-y-6">
            {[1, 2, 3, 4].map((i) => (
              <div
                key={i}
                className="bg-white dark:bg-gray-800 rounded-lg shadow-sm p-6 animate-pulse"
              >
                <div className="h-5 bg-gray-200 dark:bg-gray-700 rounded-sm w-1/4 mb-4" />
                <div className="grid grid-cols-2 gap-4">
                  {[1, 2].map((j) => (
                    <div
                      key={j}
                      className="h-10 bg-gray-200 dark:bg-gray-700 rounded-sm"
                    />
                  ))}
                </div>
              </div>
            ))}
          </div>
        </div>
      </AdminLayout>
    );
  }

  return (
    <AdminLayout>
      <div className="p-6">
        <div className="mb-6">
          <h1 className="text-2xl font-bold text-gray-900 dark:text-white">
            Settings
          </h1>
          <p className="text-gray-600 dark:text-gray-400 mt-1">
            Manage business values without a code deploy
          </p>
        </div>

        {error && (
          <div className="mb-6 bg-red-100 border border-red-400 text-red-700 px-4 py-3 rounded-sm">
            {error}
          </div>
        )}

        {/* Fees & Rates */}
        <SectionCard
          title="Fees & Rates"
          onSave={() => saveSection("fees")}
          saving={saving.fees ?? false}
          saved={saved.fees ?? false}
        >
          <NumberInput
            label="Delivery Fee ($)"
            value={settings.fees.deliveryFee}
            onChange={(v) =>
              setSettings((s) => ({
                ...s,
                fees: { ...s.fees, deliveryFee: v },
              }))
            }
            step="1"
          />
          <NumberInput
            label="Sales Tax Rate (e.g. 0.0825 = 8.25%)"
            value={settings.fees.salesTaxRate}
            onChange={(v) =>
              setSettings((s) => ({
                ...s,
                fees: { ...s.fees, salesTaxRate: v },
              }))
            }
            step="0.0001"
          />
          <NumberInput
            label="Processing Fee Rate (e.g. 0.03 = 3%)"
            value={settings.fees.processingFeeRate}
            onChange={(v) =>
              setSettings((s) => ({
                ...s,
                fees: { ...s.fees, processingFeeRate: v },
              }))
            }
            step="0.001"
          />
          <NumberInput
            label="Service Discount Rate (e.g. 0.10 = 10%)"
            value={settings.fees.serviceDiscountRate}
            onChange={(v) =>
              setSettings((s) => ({
                ...s,
                fees: { ...s.fees, serviceDiscountRate: v },
              }))
            }
            step="0.01"
          />
          {/* The floor a ZIP falls back to when its fee band carries no
              minimum of its own. The per-band ladder lives in the fee legend
              on /admin/delivery-zones and starts at zero, so today this is the
              only floor there is — and until now it could not be set from
              anywhere. 0 means no minimum. */}
          <NumberInput
            label="Minimum Order ($, 0 = no minimum)"
            value={settings.fees.minOrderAmount}
            onChange={(v) =>
              setSettings((s) => ({
                ...s,
                fees: { ...s.fees, minOrderAmount: v },
              }))
            }
            step="5"
          />
          {/* Charged per leg when the customer pins that leg to a clock time
              on the order form. "Any time" is always free. 0 turns a leg's
              charge off. */}
          <NumberInput
            label="Specific Delivery Time Fee ($)"
            value={settings.fees.specificDeliveryTimeFee}
            onChange={(v) =>
              setSettings((s) => ({
                ...s,
                fees: { ...s.fees, specificDeliveryTimeFee: v },
              }))
            }
            step="1"
          />
          <NumberInput
            label="Specific Pickup Time Fee ($)"
            value={settings.fees.specificPickupTimeFee}
            onChange={(v) =>
              setSettings((s) => ({
                ...s,
                fees: { ...s.fees, specificPickupTimeFee: v },
              }))
            }
            step="1"
          />
        </SectionCard>

        {/* Machine Pricing */}
        <SectionCard
          title="Machine Pricing"
          onSave={() => saveSection("machines")}
          saving={saving.machines ?? false}
          saved={saved.machines ?? false}
        >
          <NumberInput
            label="Single Tank Base Price ($)"
            value={settings.machines.single.basePrice}
            onChange={(v) =>
              setSettings((s) => ({
                ...s,
                machines: {
                  ...s.machines,
                  single: { ...s.machines.single, basePrice: v },
                },
              }))
            }
          />
          <NumberInput
            label="Double Tank Base Price ($)"
            value={settings.machines.double.basePrice}
            onChange={(v) =>
              setSettings((s) => ({
                ...s,
                machines: {
                  ...s.machines,
                  double: { ...s.machines.double, basePrice: v },
                },
              }))
            }
          />
          <NumberInput
            label="Triple Tank Base Price ($)"
            value={settings.machines.triple.basePrice}
            onChange={(v) =>
              setSettings((s) => ({
                ...s,
                machines: {
                  ...s.machines,
                  triple: { ...s.machines.triple, basePrice: v },
                },
              }))
            }
          />
          <NumberInput
            label="Quad Tank Base Price ($)"
            value={settings.machines.quad.basePrice}
            onChange={(v) =>
              setSettings((s) => ({
                ...s,
                machines: {
                  ...s.machines,
                  quad: { ...s.machines.quad, basePrice: v },
                },
              }))
            }
          />
        </SectionCard>

        {/* Machine Inventory */}
        <SectionCard
          title="Machine Inventory"
          onSave={() => saveSection("inventory")}
          saving={saving.inventory ?? false}
          saved={saved.inventory ?? false}
          fullWidth
        >
          <p className="text-sm text-gray-600 dark:text-gray-400 mb-4">
            How many units of each machine you own. Customers will not be able
            to book a machine on dates when all units are already reserved.
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <NumberInput
              label="Single Tank Units"
              value={settings.machines.single.inventory}
              onChange={(v) =>
                setSettings((s) => ({
                  ...s,
                  machines: {
                    ...s.machines,
                    single: {
                      ...s.machines.single,
                      inventory: Math.max(0, Math.round(v)),
                    },
                  },
                }))
              }
              step="1"
              min="0"
            />
            <NumberInput
              label="Double Tank Units"
              value={settings.machines.double.inventory}
              onChange={(v) =>
                setSettings((s) => ({
                  ...s,
                  machines: {
                    ...s.machines,
                    double: {
                      ...s.machines.double,
                      inventory: Math.max(0, Math.round(v)),
                    },
                  },
                }))
              }
              step="1"
              min="0"
            />
            <NumberInput
              label="Triple Tank Units"
              value={settings.machines.triple.inventory}
              onChange={(v) =>
                setSettings((s) => ({
                  ...s,
                  machines: {
                    ...s.machines,
                    triple: {
                      ...s.machines.triple,
                      inventory: Math.max(0, Math.round(v)),
                    },
                  },
                }))
              }
              step="1"
              min="0"
            />
            <NumberInput
              label="Quad Tank Units"
              value={settings.machines.quad.inventory}
              onChange={(v) =>
                setSettings((s) => ({
                  ...s,
                  machines: {
                    ...s.machines,
                    quad: {
                      ...s.machines.quad,
                      inventory: Math.max(0, Math.round(v)),
                    },
                  },
                }))
              }
              step="1"
              min="0"
            />
          </div>
        </SectionCard>

        {/* Mixers — full CRUD */}
        <SectionCard
          title="Mixers"
          onSave={saveMixers}
          saving={saving.mixers ?? false}
          saved={saved.mixers ?? false}
          fullWidth
        >
          {/* Column headers */}
          <div className="hidden sm:grid sm:grid-cols-[1fr_2fr_5rem_2.5rem] gap-2 mb-2 px-1">
            <span className="text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wide">
              Label
            </span>
            <span className="text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wide">
              Description
            </span>
            <span className="text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wide">
              Price ($)
            </span>
            <span />
          </div>

          {/* Existing mixer rows */}
          <div className="space-y-2">
            {mixerEntries.map((entry, i) => (
              <div
                key={entry.id || i}
                className="grid grid-cols-1 sm:grid-cols-[1fr_2fr_5rem_2.5rem] gap-2 items-center p-2 rounded-lg bg-gray-50 dark:bg-gray-700/50"
              >
                <input
                  type="text"
                  value={entry.label}
                  onChange={(e) => updateMixerEntry(i, "label", e.target.value)}
                  placeholder="Label"
                  className="px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md bg-white dark:bg-gray-700 text-gray-900 dark:text-white text-sm w-full"
                />
                <input
                  type="text"
                  value={entry.description}
                  onChange={(e) =>
                    updateMixerEntry(i, "description", e.target.value)
                  }
                  placeholder="Description"
                  className="px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md bg-white dark:bg-gray-700 text-gray-900 dark:text-white text-sm w-full"
                />
                <input
                  type="number"
                  step="0.01"
                  min="0"
                  value={entry.price}
                  onChange={(e) =>
                    updateMixerEntry(
                      i,
                      "price",
                      parseFloat(e.target.value) || 0,
                    )
                  }
                  className="px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md bg-white dark:bg-gray-700 text-gray-900 dark:text-white text-sm w-full"
                />
                <button
                  type="button"
                  onClick={() => deleteMixerEntry(i)}
                  title="Delete mixer"
                  className="flex items-center justify-center w-9 h-9 rounded-md text-red-500 hover:bg-red-50 dark:hover:bg-red-900/30 transition-colors"
                >
                  <svg
                    xmlns="http://www.w3.org/2000/svg"
                    className="h-4 w-4"
                    fill="none"
                    viewBox="0 0 24 24"
                    stroke="currentColor"
                    strokeWidth={2}
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      d="M6 18L18 6M6 6l12 12"
                    />
                  </svg>
                </button>
              </div>
            ))}
          </div>

          {/* Add Mixer form */}
          {showAddMixer ? (
            <div className="mt-3 p-3 border border-dashed border-gray-300 dark:border-gray-600 rounded-lg">
              <p className="text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                New Mixer
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-[1fr_2fr_5rem] gap-2 mb-3">
                <input
                  type="text"
                  value={newMixer.label}
                  onChange={(e) =>
                    setNewMixer((p) => ({ ...p, label: e.target.value }))
                  }
                  placeholder="Label (e.g. Mango Mixer)"
                  className="px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md bg-white dark:bg-gray-700 text-gray-900 dark:text-white text-sm w-full"
                />
                <input
                  type="text"
                  value={newMixer.description}
                  onChange={(e) =>
                    setNewMixer((p) => ({ ...p, description: e.target.value }))
                  }
                  placeholder="Description"
                  className="px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md bg-white dark:bg-gray-700 text-gray-900 dark:text-white text-sm w-full"
                />
                <input
                  type="number"
                  step="0.01"
                  min="0"
                  value={newMixer.price}
                  onChange={(e) =>
                    setNewMixer((p) => ({
                      ...p,
                      price: parseFloat(e.target.value) || 0,
                    }))
                  }
                  placeholder="Price"
                  className="px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md bg-white dark:bg-gray-700 text-gray-900 dark:text-white text-sm w-full"
                />
              </div>
              {newMixer.label && (
                <p className="text-xs text-gray-500 dark:text-gray-400 mb-2">
                  ID:{" "}
                  <code className="font-mono">{slugify(newMixer.label)}</code>
                </p>
              )}
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={addMixer}
                  disabled={!newMixer.label.trim()}
                  className="px-3 py-1.5 bg-teal hover:bg-teal/90 text-white text-sm font-medium rounded-md transition-colors disabled:opacity-50"
                >
                  Add
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setShowAddMixer(false);
                    setNewMixer({ label: "", description: "", price: 0 });
                  }}
                  className="px-3 py-1.5 text-gray-600 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-700 text-sm rounded-md transition-colors"
                >
                  Cancel
                </button>
              </div>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => setShowAddMixer(true)}
              className="mt-3 flex items-center gap-1.5 text-sm text-teal hover:text-teal/80 font-medium transition-colors"
            >
              <svg
                xmlns="http://www.w3.org/2000/svg"
                className="h-4 w-4"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
                strokeWidth={2}
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="M12 4v16m8-8H4"
                />
              </svg>
              Add Mixer
            </button>
          )}
        </SectionCard>

        {/* Party Extras Pricing */}
        <SectionCard
          title="Party Extras Pricing"
          onSave={() => saveSection("extras")}
          saving={saving.extras ?? false}
          saved={saved.extras ?? false}
        >
          <NumberInput
            label="Table & Chairs Set ($)"
            value={settings.extras["table-chairs"]?.price ?? 19.95}
            onChange={(v) =>
              setSettings((s) => ({
                ...s,
                extras: {
                  ...s.extras,
                  "table-chairs": { price: v },
                },
              }))
            }
          />
          <NumberInput
            label="Cotton Candy Machine ($)"
            value={settings.extras["cotton-candy"]?.price ?? 49.95}
            onChange={(v) =>
              setSettings((s) => ({
                ...s,
                extras: {
                  ...s.extras,
                  "cotton-candy": { price: v },
                },
              }))
            }
          />
          <NumberInput
            label="Bounce Castle ($)"
            value={settings.extras["bounce-castle"]?.price ?? 99.95}
            onChange={(v) =>
              setSettings((s) => ({
                ...s,
                extras: {
                  ...s.extras,
                  "bounce-castle": { price: v },
                },
              }))
            }
          />
          <NumberInput
            label="Popcorn Machine ($)"
            value={settings.extras["popcorn-machine"]?.price ?? 49.95}
            onChange={(v) =>
              setSettings((s) => ({
                ...s,
                extras: {
                  ...s.extras,
                  "popcorn-machine": { price: v },
                },
              }))
            }
          />
        </SectionCard>

        {/* Business Operations */}
        <SectionCard
          title="Business Operations"
          onSave={() => saveSection("operations")}
          saving={saving.operations ?? false}
          saved={saved.operations ?? false}
        >
          <NumberInput
            label="Delivery Window Start Hour (0–23)"
            value={settings.operations.deliveryWindowStartHour}
            onChange={(v) =>
              setSettings((s) => ({
                ...s,
                operations: {
                  ...s.operations,
                  deliveryWindowStartHour: Math.round(v),
                },
              }))
            }
            step="1"
            min="0"
          />
          <NumberInput
            label="Delivery Window End Hour (0–23)"
            value={settings.operations.deliveryWindowEndHour}
            onChange={(v) =>
              setSettings((s) => ({
                ...s,
                operations: {
                  ...s.operations,
                  deliveryWindowEndHour: Math.round(v),
                },
              }))
            }
            step="1"
            min="0"
          />
        </SectionCard>

        {/* Long-Term Lease Documentation */}
        <SectionCard
          title="Long-Term Lease Documentation"
          onSave={() => saveSection("documentation")}
          saving={saving.documentation ?? false}
          saved={saved.documentation ?? false}
          fullWidth
        >
          <div className="space-y-4">
            <div>
              <label
                htmlFor="documentation-pdfUrl"
                className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1"
              >
                PDF URL
              </label>
              <input
                id="documentation-pdfUrl"
                type="url"
                value={settings.documentation.pdfUrl}
                onChange={(e) =>
                  setSettings((s) => ({
                    ...s,
                    documentation: {
                      ...s.documentation,
                      pdfUrl: e.target.value,
                    },
                  }))
                }
                placeholder="https://drive.google.com/.../view"
                className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md bg-white dark:bg-gray-700 text-gray-900 dark:text-white text-sm"
              />
              <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
                Paste a URL to your hosted PDF (e.g. Google Drive share link,
                Dropbox, S3). Leave empty to hide the download link from the
                lease page.
              </p>
            </div>
            <div>
              <label
                htmlFor="documentation-pdfLabel"
                className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1"
              >
                Button Label
              </label>
              <input
                id="documentation-pdfLabel"
                type="text"
                value={settings.documentation.pdfLabel}
                onChange={(e) =>
                  setSettings((s) => ({
                    ...s,
                    documentation: {
                      ...s.documentation,
                      pdfLabel: e.target.value,
                    },
                  }))
                }
                placeholder="Download Lease Documentation (PDF)"
                className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md bg-white dark:bg-gray-700 text-gray-900 dark:text-white text-sm"
              />
            </div>
          </div>
        </SectionCard>

        {/* Long-Term Lease Tiers */}
        <SectionCard
          title="Long-Term Lease Tiers"
          onSave={() => saveSection("leaseTiers")}
          saving={saving.leaseTiers ?? false}
          saved={saved.leaseTiers ?? false}
          fullWidth
        >
          <div className="space-y-6">
            {staticLeaseTiers.map((tier) => {
              const id = tier.id as LeaseTierId;
              const current = settings.leaseTiers[id];
              const updateTier = (patch: Partial<LeaseTierSetting>) =>
                setSettings((s) => ({
                  ...s,
                  leaseTiers: {
                    ...s.leaseTiers,
                    [id]: { ...s.leaseTiers[id], ...patch },
                  },
                }));
              return (
                <div
                  key={id}
                  className="border border-gray-200 dark:border-gray-700 rounded-lg p-4"
                >
                  <h3 className="text-md font-semibold text-gray-900 dark:text-white mb-4">
                    {tier.name}
                  </h3>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-4">
                    <NumberInput
                      label="Monthly Rate ($)"
                      value={current.monthlyRate}
                      onChange={(v) => updateTier({ monthlyRate: v })}
                      step="1"
                    />
                    <NumberInput
                      label="Placement Fee ($)"
                      value={current.placementFee}
                      onChange={(v) => updateTier({ placementFee: v })}
                      step="1"
                    />
                    <NumberInput
                      label="Minimum Term (months)"
                      value={current.minimumTermMonths}
                      onChange={(v) =>
                        updateTier({ minimumTermMonths: Math.round(v) })
                      }
                      step="1"
                      min="1"
                    />
                  </div>
                  <div className="mb-4">
                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                      Best For
                    </label>
                    <input
                      type="text"
                      value={current.bestFor}
                      onChange={(e) => updateTier({ bestFor: e.target.value })}
                      className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md bg-white dark:bg-gray-700 text-gray-900 dark:text-white text-sm"
                    />
                  </div>
                  <div className="mb-4">
                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                      Features (one per line)
                    </label>
                    <textarea
                      rows={6}
                      value={current.features.join("\n")}
                      onChange={(e) =>
                        updateTier({
                          features: e.target.value
                            .split("\n")
                            .map((line) => line.trim())
                            .filter((line) => line.length > 0),
                        })
                      }
                      className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md bg-white dark:bg-gray-700 text-gray-900 dark:text-white text-sm font-mono"
                    />
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                        Electrical Requirements
                      </label>
                      <input
                        type="text"
                        value={current.electrical}
                        onChange={(e) =>
                          updateTier({ electrical: e.target.value })
                        }
                        className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md bg-white dark:bg-gray-700 text-gray-900 dark:text-white text-sm"
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                        Space Requirements
                      </label>
                      <input
                        type="text"
                        value={current.spaceRequirements}
                        onChange={(e) =>
                          updateTier({ spaceRequirements: e.target.value })
                        }
                        className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md bg-white dark:bg-gray-700 text-gray-900 dark:text-white text-sm"
                      />
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </SectionCard>
      </div>
    </AdminLayout>
  );
}
