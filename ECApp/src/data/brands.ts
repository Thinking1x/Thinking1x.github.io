import type { Brand } from "@/lib/catalog/types";

/** `house` is the store's own PC builds; its display name comes from `siteConfig.name`. */
export const HOUSE_BRAND = "house";

export const brands: Brand[] = [
  { slug: HOUSE_BRAND, name: "" },
  { slug: "acer", name: "Acer" },
  { slug: "akko", name: "Akko" },
  { slug: "amd", name: "AMD" },
  { slug: "apple", name: "Apple" },
  { slug: "asus", name: "ASUS" },
  { slug: "cooler-master", name: "Cooler Master" },
  { slug: "corsair", name: "Corsair" },
  { slug: "deepcool", name: "DeepCool" },
  { slug: "elgato", name: "Elgato" },
  { slug: "gigabyte", name: "Gigabyte" },
  { slug: "gskill", name: "G.Skill" },
  { slug: "hyperx", name: "HyperX" },
  { slug: "intel", name: "Intel" },
  { slug: "kingston", name: "Kingston" },
  { slug: "lenovo", name: "Lenovo" },
  { slug: "lg", name: "LG" },
  { slug: "lian-li", name: "Lian Li" },
  { slug: "logitech", name: "Logitech" },
  { slug: "msi", name: "MSI" },
  { slug: "noctua", name: "Noctua" },
  { slug: "nzxt", name: "NZXT" },
  { slug: "razer", name: "Razer" },
  { slug: "samsung", name: "Samsung" },
  { slug: "sapphire", name: "Sapphire" },
  { slug: "seagate", name: "Seagate" },
  { slug: "steelseries", name: "SteelSeries" },
  { slug: "ugreen", name: "UGREEN" },
  { slug: "wd", name: "WD" },
  { slug: "xiaomi", name: "Xiaomi" },
];
