// Equipment details: which fields the form offers, and how they are stored in
// the "Specs" (jsonb) column of the "Inventory" table.

export type EquipmentDetail = { label: string; value: string };
export type EquipmentSpecs = { type: string; details: EquipmentDetail[] };

export type EquipmentField = {
  label: string;
  placeholder?: string;
  suggestions?: string[];
};

const BRAND: EquipmentField = { label: "Brand", placeholder: "e.g. Dell" };
const MODEL: EquipmentField = { label: "Model", placeholder: "e.g. Latitude 5440" };
const SERIAL: EquipmentField = { label: "Serial number" };
const WARRANTY: EquipmentField = { label: "Warranty until", placeholder: "e.g. 31 Dec 2027" };
const PROCESSOR: EquipmentField = {
  label: "Processor",
  placeholder: "e.g. Intel Core i7",
  suggestions: [
    "Intel Core i3",
    "Intel Core i5",
    "Intel Core i7",
    "Intel Core i9",
    "Intel Xeon",
    "AMD Ryzen 5",
    "AMD Ryzen 7",
    "AMD Ryzen 9",
    "Apple M2",
    "Apple M3",
    "Apple M3 Pro",
  ],
};
const RAM: EquipmentField = {
  label: "RAM",
  placeholder: "e.g. 8 GB",
  suggestions: ["4 GB", "8 GB", "16 GB", "32 GB", "64 GB", "128 GB"],
};
const STORAGE: EquipmentField = {
  label: "Storage",
  placeholder: "e.g. 512 GB SSD",
  suggestions: ["128 GB SSD", "256 GB SSD", "512 GB SSD", "1 TB SSD", "2 TB SSD", "500 GB HDD", "1 TB HDD", "2 TB HDD"],
};
const GRAPHICS: EquipmentField = { label: "Graphics", placeholder: "e.g. NVIDIA RTX 4060" };
const SCREEN: EquipmentField = { label: "Screen size", placeholder: "e.g. 14 inch" };
const RESOLUTION: EquipmentField = {
  label: "Resolution",
  suggestions: ["Full HD (1920 x 1080)", "QHD (2560 x 1440)", "4K (3840 x 2160)"],
};
const OS: EquipmentField = {
  label: "Operating system",
  suggestions: ["Windows 10 Pro", "Windows 11 Pro", "macOS", "Ubuntu", "Windows Server 2022", "Android", "iOS"],
};
const CONNECTION: EquipmentField = {
  label: "Connection",
  suggestions: ["USB-A", "USB-C", "Bluetooth", "Wireless", "HDMI", "Ethernet", "Wi-Fi"],
};
const COLOR: EquipmentField = { label: "Color" };
const YES_NO = ["Yes", "No"];
const LABEL_STATE = ["Attached and intact", "Damaged", "Missing"];

/** What is checked and handed over with a laptop. */
const LAPTOP_HANDOVER: EquipmentField[] = [
  { label: "Laptop included", suggestions: YES_NO },
  { label: "Laptop charger", suggestions: YES_NO },
  { label: "Charger", placeholder: "Charger model, e.g. Lenovo ADLX90NDC2A" },
  { label: "Mouse", suggestions: YES_NO },
  { label: "Headphones", suggestions: YES_NO },
  { label: "Tamper-evident labels", suggestions: LABEL_STATE },
  { label: "Charger tamper label", suggestions: LABEL_STATE },
  { label: "Battery tamper label", suggestions: LABEL_STATE },
  { label: "Approved by", placeholder: "Name and date" },
  { label: "Received by", placeholder: "Name and date" },
];

/** True for what is checked or handed over, rather than what the item is. */
export function isHandoverDetail(label: string) {
  const wanted = label.trim().toLowerCase();
  return LAPTOP_HANDOVER.some((field) => field.label.toLowerCase() === wanted);
}

export const EQUIPMENT_FIELDS: Record<string, EquipmentField[]> = {
  Laptop: [
    BRAND,
    MODEL,
    PROCESSOR,
    RAM,
    STORAGE,
    GRAPHICS,
    SCREEN,
    RESOLUTION,
    { label: "Touch enabled", suggestions: YES_NO },
    OS,
    { label: "System type", suggestions: ["64-bit", "32-bit"] },
    { label: "Ports", placeholder: "e.g. 3 USB, HDMI, Ethernet" },
    { label: "Wi-Fi", placeholder: "e.g. Intel Wireless-N 2230" },
    { label: "Optical drive", suggestions: YES_NO },
    { label: "Webcam and audio", placeholder: "e.g. Webcam, microphone, speakers" },
    { label: "Sensors", placeholder: "e.g. Fingerprint reader" },
    { label: "Battery", placeholder: "Battery model or condition" },
    SERIAL,
    WARRANTY,
    ...LAPTOP_HANDOVER,
  ],
  "Desktop computer": [BRAND, MODEL, PROCESSOR, RAM, STORAGE, GRAPHICS, OS, SERIAL, WARRANTY],
  Server: [BRAND, MODEL, PROCESSOR, RAM, STORAGE, OS, { label: "Rack location" }, SERIAL, WARRANTY],
  "Phone or tablet": [BRAND, MODEL, PROCESSOR, RAM, STORAGE, SCREEN, OS, { label: "IMEI" }, SERIAL, WARRANTY],
  "Monitor or projector": [BRAND, MODEL, SCREEN, RESOLUTION, { label: "Refresh rate", placeholder: "e.g. 75 Hz" }, CONNECTION, SERIAL, WARRANTY],
  "Network equipment": [BRAND, MODEL, { label: "Ports", placeholder: "e.g. 24" }, { label: "Speed", placeholder: "e.g. 1 Gbps" }, CONNECTION, { label: "IP address" }, SERIAL, WARRANTY],
  "Storage device": [BRAND, MODEL, STORAGE, CONNECTION, SERIAL, WARRANTY],
  "Computer accessory": [BRAND, MODEL, CONNECTION, COLOR, SERIAL, WARRANTY],
  "Printer or scanner": [BRAND, MODEL, { label: "Print type", suggestions: ["Laser", "Inkjet"] }, { label: "Ink or toner" }, CONNECTION, SERIAL, WARRANTY],
  "Software license": [{ label: "Publisher" }, { label: "Version" }, { label: "Plan" }, { label: "Seats" }, { label: "Renewal date" }],
  Furniture: [BRAND, MODEL, { label: "Material" }, { label: "Size", placeholder: "e.g. 120 x 60 cm" }, COLOR, WARRANTY],
  "Kitchen appliance": [BRAND, MODEL, { label: "Capacity", placeholder: "e.g. 28 litre" }, { label: "Power", placeholder: "e.g. 1200 W" }, COLOR, SERIAL, WARRANTY],
  "Pantry supply": [BRAND, { label: "Pack size" }, { label: "Flavor" }, { label: "Expiry date" }],
  Other: [BRAND, MODEL, { label: "Size" }, COLOR, SERIAL, WARRANTY],
};

export const EQUIPMENT_TYPES = Object.keys(EQUIPMENT_FIELDS);

const TYPE_HINTS: [RegExp, string][] = [
  [/laptop|notebook/i, "Laptop"],
  [/desktop|workstation|\bpcs?\b/i, "Desktop computer"],
  [/server/i, "Server"],
  [/phone|tablet|mobile|test device/i, "Phone or tablet"],
  [/monitor|display|projector|screen/i, "Monitor or projector"],
  [/network|router|switch/i, "Network equipment"],
  [/storage|drive/i, "Storage device"],
  [/accessor|keyboard|mouse|headset/i, "Computer accessory"],
  [/print|scan/i, "Printer or scanner"],
  [/licen[sc]e|software|subscription/i, "Software license"],
  [/furniture|chair|desk/i, "Furniture"],
  [/appliance/i, "Kitchen appliance"],
  [/pantry|snack|grocer|supplies/i, "Pantry supply"],
];

/** The equipment type a category name suggests, or "" if it suggests none. */
export function guessEquipmentType(categoryName: string) {
  return TYPE_HINTS.find(([pattern]) => pattern.test(categoryName))?.[1] ?? "";
}

/** Reads details from the form or the database, dropping anything unusable. */
export function parseSpecs(input: unknown): EquipmentSpecs | null {
  let raw = input;
  if (typeof raw === "string") {
    try {
      raw = JSON.parse(raw);
    } catch {
      return null;
    }
  }
  if (!raw || typeof raw !== "object") return null;

  const { type, details } = raw as { type?: unknown; details?: unknown };
  const clean = (Array.isArray(details) ? details : [])
    .map((detail) => ({
      label: String(detail?.label ?? "").trim().slice(0, 60),
      value: String(detail?.value ?? "").trim().slice(0, 300),
    }))
    .filter((detail) => detail.label && detail.value)
    .slice(0, 40);
  const knownType = typeof type === "string" && EQUIPMENT_TYPES.includes(type) ? type : "";

  return knownType || clean.length > 0 ? { type: knownType, details: clean } : null;
}
