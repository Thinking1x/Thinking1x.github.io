import type { Product } from "@/lib/catalog/types";

/**
 * SAMPLE DATA for development until the database lands (ROADMAP phase 1).
 * Brands and model names are real; prices, stock, ratings and sold counts are
 * invented, and specs are summarised. Verify everything before launch, and do not
 * publish these ratings as real reviews.
 *
 * Only products with a real photo are listed (see `npm run catalog:sync`); products
 * without one were removed on 2026-11-28.
 */

type Draft = Omit<Product, "id" | "images" | "warrantyMonths"> & { warrantyMonths?: number };

const draft = (p: Draft): Product => ({
  id: p.slug,
  images: [],
  warrantyMonths: p.warrantyMonths ?? 36,
  ...p,
});

export const sampleProducts: Product[] = [
  // ── Laptops ────────────────────────────────────────────────────────────────
  draft({
    slug: "asus-tuf-gaming-a15-fa507nv", sku: "LT-ASU-FA507", category: "laptops", brand: "asus",
    name: "ASUS TUF Gaming A15 FA507NV (Ryzen 7 7735HS · RTX 4060)",
    summary: { vi: "Bền bỉ chuẩn quân đội, RTX 4060 chơi tốt game AAA ở 1080p.", en: "Military-grade durability, with an RTX 4060 that handles AAA games at 1080p." },
    price: 23_990_000, stock: 8, sold: 286, rating: 4.6, reviewCount: 74, listedAt: "2026-02-20", warrantyMonths: 24,
    specs: { cpu: "AMD Ryzen 7 7735HS", gpu: "GeForce RTX 4060 8 GB", ram: "16 GB DDR5", storage: "512 GB SSD", display: '15.6" FHD IPS 144 Hz', weight: "2.2 kg" },
  }),
  draft({
    slug: "msi-katana-15-b13vfk", sku: "LT-MSI-KAT15", category: "laptops", brand: "msi",
    name: "MSI Katana 15 B13VFK (i7-13620H · RTX 4060)",
    summary: { vi: "Core i7 10 nhân và RTX 4060, bàn phím RGB 4 vùng.", en: "A 10-core Core i7 and RTX 4060 with a 4-zone RGB keyboard." },
    price: 25_490_000, compareAtPrice: 27_990_000, stock: 5, sold: 158, rating: 4.5, reviewCount: 41, listedAt: "2026-04-02", warrantyMonths: 24,
    specs: { cpu: "Intel Core i7-13620H", gpu: "GeForce RTX 4060 8 GB", ram: "16 GB DDR5", storage: "512 GB SSD", display: '15.6" FHD IPS 144 Hz', weight: "2.25 kg" },
  }),
  draft({
    slug: "asus-rog-strix-g16-g614jv", sku: "LT-ASU-G614", category: "laptops", brand: "asus",
    name: "ASUS ROG Strix G16 G614JV (i7-13650HX · RTX 4060)",
    summary: { vi: "CPU dòng HX hiệu năng cao, màn 16 inch 165 Hz tỉ lệ 16:10.", en: "A high-performance HX-series CPU and a 16-inch 165 Hz 16:10 display." },
    price: 32_990_000, stock: 3, sold: 87, rating: 4.7, reviewCount: 22, listedAt: "2026-05-15", warrantyMonths: 24,
    specs: { cpu: "Intel Core i7-13650HX", gpu: "GeForce RTX 4060 8 GB", ram: "16 GB DDR5", storage: "512 GB SSD", display: '16" FHD+ 165 Hz', weight: "2.5 kg" },
  }),
  // ── Smartphones ────────────────────────────────────────────────────────────
  draft({
    slug: "iphone-16-128gb", sku: "PH-APL-16-128", category: "smartphones", brand: "apple",
    name: "iPhone 16 128GB",
    summary: { vi: "Nút Camera Control mới, chip A18 mạnh mẽ và hỗ trợ Apple Intelligence.", en: "The new Camera Control button, a fast A18 chip and Apple Intelligence support." },
    price: 19_990_000, compareAtPrice: 22_990_000, stock: 30, sold: 1240, rating: 4.8, reviewCount: 356, listedAt: "2026-01-15", warrantyMonths: 12,
    specs: { chip: "Apple A18", display: '6.1" Super Retina XDR', capacity: "128 GB", camera: "48 MP + 12 MP", os: "iOS" },
  }),
  draft({
    slug: "samsung-galaxy-s25-ultra-256gb", sku: "PH-SAM-S25U-256", category: "smartphones", brand: "samsung",
    name: "Samsung Galaxy S25 Ultra 256GB",
    summary: { vi: "Camera 200 MP, bút S Pen tích hợp và Snapdragon 8 Elite for Galaxy.", en: "A 200 MP camera, built-in S Pen and Snapdragon 8 Elite for Galaxy." },
    price: 27_990_000, compareAtPrice: 33_990_000, stock: 18, sold: 930, rating: 4.8, reviewCount: 274, featured: true, listedAt: "2026-02-05", warrantyMonths: 12,
    specs: { chip: "Snapdragon 8 Elite for Galaxy", display: '6.9" Dynamic AMOLED 2X 120 Hz', capacity: "256 GB", camera: "200 MP + 50 MP + 50 MP + 10 MP", battery: "5000 mAh", os: "Android" },
  }),
  // ── CPUs ───────────────────────────────────────────────────────────────────
  draft({
    slug: "amd-ryzen-7-9800x3d", sku: "CPU-AMD-9800X3D", category: "cpus", brand: "amd",
    name: "AMD Ryzen 7 9800X3D",
    summary: { vi: "CPU chơi game nhanh nhất phân khúc nhờ 96 MB L3 3D V-Cache.", en: "The fastest gaming CPU in its class, thanks to 96 MB of 3D V-Cache." },
    price: 12_990_000, stock: 7, sold: 356, rating: 4.9, reviewCount: 98, featured: true, listedAt: "2026-01-08",
    specs: { socket: "AM5", cores: "8", threads: "16", baseClock: "4.7 GHz", boostClock: "5.2 GHz", cache: "96 MB L3", tdp: "120 W", memoryType: "DDR5" },
  }),
  draft({
    slug: "amd-ryzen-5-9600x", sku: "CPU-AMD-9600X", category: "cpus", brand: "amd",
    name: "AMD Ryzen 5 9600X",
    summary: { vi: "6 nhân Zen 5 tiết kiệm điện, hiệu năng đơn nhân rất cao.", en: "Six efficient Zen 5 cores with excellent single-thread performance." },
    price: 5_790_000, compareAtPrice: 6_490_000, stock: 15, sold: 288, rating: 4.7, reviewCount: 64, listedAt: "2026-02-14",
    specs: { socket: "AM5", cores: "6", threads: "12", baseClock: "3.9 GHz", boostClock: "5.4 GHz", cache: "32 MB L3", tdp: "65 W", memoryType: "DDR5" },
  }),
  draft({
    slug: "amd-ryzen-5-7500f", sku: "CPU-AMD-7500F", category: "cpus", brand: "amd",
    name: "AMD Ryzen 5 7500F",
    summary: { vi: "Lựa chọn giá tốt để lên nền tảng AM5 (không có iGPU).", en: "A great-value way onto the AM5 platform (no integrated graphics)." },
    price: 3_490_000, stock: 22, sold: 742, rating: 4.7, reviewCount: 176, listedAt: "2025-12-01",
    specs: { socket: "AM5", cores: "6", threads: "12", baseClock: "3.7 GHz", boostClock: "5.0 GHz", cache: "32 MB L3", tdp: "65 W", memoryType: "DDR5" },
  }),
  draft({
    slug: "intel-core-ultra-7-265k", sku: "CPU-INT-265K", category: "cpus", brand: "intel",
    name: "Intel Core Ultra 7 265K",
    summary: { vi: "20 nhân (8P + 12E), mạnh cho đa nhiệm, dựng video và stream.", en: "20 cores (8P + 12E), strong for multitasking, video editing and streaming." },
    price: 8_990_000, compareAtPrice: 9_990_000, stock: 9, sold: 143, rating: 4.6, reviewCount: 37, listedAt: "2026-03-03",
    specs: { socket: "LGA1851", cores: "20 (8P + 12E)", threads: "20", boostClock: "5.5 GHz", cache: "30 MB", tdp: "125 W", memoryType: "DDR5" },
  }),
  draft({
    slug: "intel-core-ultra-5-245k", sku: "CPU-INT-245K", category: "cpus", brand: "intel",
    name: "Intel Core Ultra 5 245K",
    summary: { vi: "14 nhân hiệu quả cho game và làm việc trên nền tảng LGA1851.", en: "14 efficient cores for gaming and work on the LGA1851 platform." },
    price: 6_490_000, stock: 11, sold: 97, rating: 4.5, reviewCount: 22, listedAt: "2026-03-03",
    specs: { socket: "LGA1851", cores: "14 (6P + 8E)", threads: "14", boostClock: "5.2 GHz", cache: "24 MB", tdp: "125 W", memoryType: "DDR5" },
  }),
  draft({
    slug: "intel-core-i5-14400f", sku: "CPU-INT-14400F", category: "cpus", brand: "intel",
    name: "Intel Core i5-14400F",
    summary: { vi: "CPU phổ thông được ưa chuộng, hỗ trợ cả DDR4 và DDR5.", en: "A popular mainstream CPU that supports both DDR4 and DDR5." },
    price: 3_990_000, compareAtPrice: 4_390_000, stock: 30, sold: 1210, rating: 4.7, reviewCount: 305, listedAt: "2025-11-20",
    specs: { socket: "LGA1700", cores: "10 (6P + 4E)", threads: "16", boostClock: "4.7 GHz", cache: "20 MB", tdp: "65 W", memoryType: "DDR4 / DDR5" },
  }),
  // ── Graphics cards ─────────────────────────────────────────────────────────
  draft({
    slug: "msi-geforce-rtx-5060-ventus-2x-oc-8g", sku: "GPU-MSI-5060-V2X", category: "gpus", brand: "msi",
    name: "MSI GeForce RTX 5060 8G Ventus 2X OC",
    summary: { vi: "Card 2 quạt nhỏ gọn, chơi tốt 1080p với DLSS 4 và Multi Frame Generation.", en: "A compact dual-fan card for 1080p with DLSS 4 and Multi Frame Generation." },
    price: 8_990_000, stock: 16, sold: 410, rating: 4.6, reviewCount: 88, listedAt: "2026-05-28",
    specs: { vram: "8 GB GDDR7", interface: "PCIe 5.0 x8", recommendedPsu: "550 W" },
  }),
  draft({
    slug: "gigabyte-geforce-rtx-5060-ti-windforce-oc-16g", sku: "GPU-GIG-5060TI-WF", category: "gpus", brand: "gigabyte",
    name: "Gigabyte GeForce RTX 5060 Ti Windforce OC 16G",
    summary: { vi: "16 GB VRAM dư dả cho texture cao và AI cục bộ, tản nhiệt Windforce êm.", en: "16 GB of VRAM for high-res textures and local AI, cooled quietly by Windforce." },
    price: 12_990_000, compareAtPrice: 13_990_000, stock: 10, sold: 265, rating: 4.7, reviewCount: 59, listedAt: "2026-04-22",
    specs: { vram: "16 GB GDDR7", interface: "PCIe 5.0 x8", recommendedPsu: "600 W" },
  }),
  draft({
    slug: "asus-prime-geforce-rtx-5070-oc-12gb", sku: "GPU-ASU-5070-PRM", category: "gpus", brand: "asus",
    name: "ASUS Prime GeForce RTX 5070 OC 12GB",
    summary: { vi: "Thiết kế 2.5 slot vừa nhiều vỏ case, mạnh cho 1440p tần số quét cao.", en: "A 2.5-slot design that fits most cases, built for high-refresh 1440p." },
    price: 17_490_000, stock: 7, sold: 198, rating: 4.8, reviewCount: 47, featured: true, listedAt: "2026-03-18",
    specs: { vram: "12 GB GDDR7", interface: "PCIe 5.0 x16", recommendedPsu: "650 W" },
  }),
  draft({
    slug: "asus-tuf-gaming-geforce-rtx-5070-ti-oc-16gb", sku: "GPU-ASU-5070TI-TUF", category: "gpus", brand: "asus",
    name: "ASUS TUF Gaming GeForce RTX 5070 Ti OC 16GB",
    summary: { vi: "Linh kiện chuẩn quân đội, tản 3 quạt mát và êm, sẵn sàng cho 4K.", en: "Military-grade components and a cool, quiet triple-fan cooler, ready for 4K." },
    price: 24_990_000, stock: 4, sold: 76, rating: 4.9, reviewCount: 21, listedAt: "2026-02-26",
    specs: { vram: "16 GB GDDR7", interface: "PCIe 5.0 x16", recommendedPsu: "750 W" },
  }),
  draft({
    slug: "msi-geforce-rtx-5080-16g-gaming-trio-oc", sku: "GPU-MSI-5080-GT", category: "gpus", brand: "msi",
    name: "MSI GeForce RTX 5080 16G Gaming Trio OC",
    summary: { vi: "Hiệu năng 4K cao cấp, tản nhiệt TRI FROZR 4 với đèn RGB tinh tế.", en: "High-end 4K performance with TRI FROZR 4 cooling and understated RGB." },
    price: 36_990_000, stock: 0, sold: 44, rating: 4.8, reviewCount: 13, listedAt: "2026-02-10",
    specs: { vram: "16 GB GDDR7", interface: "PCIe 5.0 x16", recommendedPsu: "850 W" },
  }),
  // ── Motherboards ───────────────────────────────────────────────────────────
  draft({
    slug: "asus-tuf-gaming-b650-plus-wifi", sku: "MB-ASU-B650-TUF", category: "motherboards", brand: "asus",
    name: "ASUS TUF Gaming B650-Plus WiFi",
    summary: { vi: "Bo mạch AM5 bền bỉ, Wi-Fi 6, hai khe M.2 PCIe 4.0.", en: "A durable AM5 board with Wi-Fi 6 and two PCIe 4.0 M.2 slots." },
    price: 4_990_000, stock: 12, sold: 230, rating: 4.7, reviewCount: 52, listedAt: "2025-12-15",
    specs: { socket: "AM5", chipset: "AMD B650", formFactor: "ATX", memoryType: "DDR5", memorySlots: "4" },
  }),
  draft({
    slug: "gigabyte-b760m-aorus-elite-ax", sku: "MB-GIG-B760M-AE", category: "motherboards", brand: "gigabyte",
    name: "Gigabyte B760M Aorus Elite AX",
    summary: { vi: "Micro-ATX cho Intel thế hệ 12–14, DDR5 và Wi-Fi 6E.", en: "Micro-ATX for 12th–14th gen Intel with DDR5 and Wi-Fi 6E." },
    price: 4_290_000, stock: 14, sold: 305, rating: 4.6, reviewCount: 70, listedAt: "2025-11-05",
    specs: { socket: "LGA1700", chipset: "Intel B760", formFactor: "Micro-ATX", memoryType: "DDR5", memorySlots: "4" },
  }),
  draft({
    slug: "asus-rog-strix-z890-e-gaming-wifi", sku: "MB-ASU-Z890-E", category: "motherboards", brand: "asus",
    name: "ASUS ROG Strix Z890-E Gaming WiFi",
    summary: { vi: "Bo mạch cao cấp cho Core Ultra 200S, Wi-Fi 7, Thunderbolt 4.", en: "A premium board for Core Ultra 200S with Wi-Fi 7 and Thunderbolt 4." },
    price: 13_990_000, stock: 3, sold: 34, rating: 4.8, reviewCount: 8, listedAt: "2026-01-25",
    specs: { socket: "LGA1851", chipset: "Intel Z890", formFactor: "ATX", memoryType: "DDR5", memorySlots: "4" },
  }),
  // ── Memory ─────────────────────────────────────────────────────────────────
  draft({
    slug: "kingston-fury-beast-ddr5-32gb-6000", sku: "RAM-KIN-FB-32-6000C36", category: "ram", brand: "kingston",
    name: "Kingston FURY Beast DDR5 32GB (2×16GB) 6000MHz (CL36)",
    summary: { vi: "Kit DDR5 6000 phổ biến, hỗ trợ cả AMD EXPO và Intel XMP.", en: "A popular DDR5-6000 kit with both AMD EXPO and Intel XMP profiles." },
    price: 3_290_000, stock: 30, sold: 640, rating: 4.8, reviewCount: 150, listedAt: "2026-03-10",
    specs: { capacity: "32 GB", kit: "2 × 16 GB", memoryType: "DDR5", speed: "6000 MT/s", latency: "CL36" },
  }),
  draft({
    slug: "gskill-trident-z5-rgb-ddr5-32gb-6000", sku: "RAM-GSK-TZ5R-32-6000", category: "ram", brand: "gskill",
    name: "G.Skill Trident Z5 RGB DDR5 32GB (2×16GB) 6000MHz (CL36)",
    summary: { vi: "Tản nhôm cao cấp với dải LED RGB, chạy ổn định ở 6000 MT/s.", en: "Premium aluminium heatspreaders with an RGB light bar, stable at 6000 MT/s." },
    price: 3_890_000, stock: 16, sold: 290, rating: 4.9, reviewCount: 72, listedAt: "2026-04-02",
    specs: { capacity: "32 GB", kit: "2 × 16 GB", memoryType: "DDR5", speed: "6000 MT/s", latency: "CL36" },
  }),
  draft({
    slug: "corsair-vengeance-rgb-ddr5-64gb-6000", sku: "RAM-COR-VRGB-64-6000", category: "ram", brand: "corsair",
    name: "Corsair Vengeance RGB DDR5 64GB (2×32GB) 6000MHz (CL40)",
    summary: { vi: "64 GB cho dựng video, máy ảo và đa nhiệm nặng.", en: "64 GB for video editing, virtual machines and heavy multitasking." },
    price: 6_490_000, stock: 9, sold: 110, rating: 4.8, reviewCount: 28, listedAt: "2026-05-20",
    specs: { capacity: "64 GB", kit: "2 × 32 GB", memoryType: "DDR5", speed: "6000 MT/s", latency: "CL40" },
  }),
  // ── Storage ────────────────────────────────────────────────────────────────
  draft({
    slug: "samsung-990-pro-1tb", sku: "SSD-SAM-990P-1T", category: "storage", brand: "samsung",
    name: "Samsung 990 Pro 1TB NVMe",
    summary: { vi: "SSD PCIe 4.0 hàng đầu, tốc độ đọc tới 7.450 MB/s.", en: "A top-tier PCIe 4.0 SSD with reads up to 7,450 MB/s." },
    price: 2_890_000, compareAtPrice: 3_290_000, stock: 28, sold: 960, rating: 4.9, reviewCount: 240, featured: true, listedAt: "2025-12-20", warrantyMonths: 60,
    specs: { capacity: "1 TB", interface: "M.2 NVMe PCIe 4.0", readSpeed: "7450 MB/s", writeSpeed: "6900 MB/s" },
  }),
  draft({
    slug: "kingston-nv3-1tb", sku: "SSD-KIN-NV3-1T", category: "storage", brand: "kingston",
    name: "Kingston NV3 1TB NVMe",
    summary: { vi: "SSD PCIe 4.0 giá rẻ, nhanh gấp nhiều lần SSD SATA.", en: "A budget PCIe 4.0 SSD, many times faster than SATA drives." },
    price: 1_490_000, stock: 60, sold: 2100, rating: 4.6, reviewCount: 520, listedAt: "2025-11-15",
    specs: { capacity: "1 TB", interface: "M.2 NVMe PCIe 4.0", readSpeed: "6000 MB/s", writeSpeed: "4000 MB/s" },
  }),
  draft({
    slug: "seagate-barracuda-2tb-7200rpm", sku: "HDD-SEA-BC-2T", category: "storage", brand: "seagate",
    name: "Seagate BarraCuda 2TB 7200rpm",
    summary: { vi: "Ổ cứng HDD 3.5 inch lưu trữ dữ liệu, ảnh và video giá tốt.", en: "A 3.5-inch hard drive for affordable bulk storage of files, photos and video." },
    price: 1_590_000, stock: 24, sold: 680, rating: 4.5, reviewCount: 150, listedAt: "2025-09-01", warrantyMonths: 24,
    specs: { capacity: "2 TB", interface: 'SATA III 3.5"', rpm: "7200 rpm" },
  }),
  // ── Power supplies ─────────────────────────────────────────────────────────
  draft({
    slug: "corsair-rm850x-2024", sku: "PSU-COR-RM850X", category: "psus", brand: "corsair",
    name: "Corsair RM850x (2024) 850W",
    summary: { vi: "Nguồn 80 Plus Gold full modular, ATX 3.1 với cáp 12V-2x6 cho RTX 50.", en: "80 Plus Gold, fully modular, ATX 3.1 with a 12V-2x6 cable for RTX 50 cards." },
    price: 3_690_000, stock: 15, sold: 390, rating: 4.9, reviewCount: 96, listedAt: "2026-01-05", warrantyMonths: 120,
    specs: { wattage: "850 W", efficiency: "80 Plus Gold", modular: "Full modular", formFactor: "ATX 3.1" },
  }),
  draft({
    slug: "msi-mag-a750gl-pcie5", sku: "PSU-MSI-A750GL", category: "psus", brand: "msi",
    name: "MSI MAG A750GL PCIE5 750W",
    summary: { vi: "Nguồn 750 W Gold giá hợp lý, sẵn cáp PCIe 5.0 cho card đồ họa mới.", en: "A well-priced 750 W Gold unit with a native PCIe 5.0 cable for new GPUs." },
    price: 2_290_000, compareAtPrice: 2_590_000, stock: 20, sold: 560, rating: 4.7, reviewCount: 133, listedAt: "2025-12-08", warrantyMonths: 120,
    specs: { wattage: "750 W", efficiency: "80 Plus Gold", modular: "Full modular", formFactor: "ATX 3.0" },
  }),
  // ── Cases ──────────────────────────────────────────────────────────────────
  draft({
    slug: "nzxt-h5-flow-2024", sku: "CASE-NZX-H5F", category: "cases", brand: "nzxt",
    name: "NZXT H5 Flow (2024)",
    summary: { vi: "Mặt trước lưới thoáng khí, đi dây gọn, thiết kế tối giản.", en: "A mesh front for airflow, tidy cable routing and a minimalist look." },
    price: 2_390_000, stock: 17, sold: 430, rating: 4.7, reviewCount: 98, listedAt: "2026-01-18", warrantyMonths: 24,
    specs: { formFactor: "ATX Mid Tower" },
  }),
  draft({
    slug: "lian-li-lancool-216", sku: "CASE-LL-216", category: "cases", brand: "lian-li",
    name: "Lian Li Lancool 216",
    summary: { vi: "Kèm 2 quạt 160 mm phía trước, tản nhiệt xuất sắc trong tầm giá.", en: "Ships with two 160 mm front fans for excellent cooling at the price." },
    price: 2_190_000, compareAtPrice: 2_490_000, stock: 9, sold: 365, rating: 4.8, reviewCount: 87, listedAt: "2025-12-02", warrantyMonths: 24,
    specs: { formFactor: "ATX Mid Tower" },
  }),
  // ── CPU coolers ────────────────────────────────────────────────────────────
  draft({
    slug: "deepcool-ak620", sku: "COOL-DC-AK620", category: "coolers", brand: "deepcool",
    name: "DeepCool AK620",
    summary: { vi: "Tản khí tháp đôi hiệu năng cao, êm ái với giá hợp lý.", en: "A quiet, high-performance dual-tower air cooler at a fair price." },
    price: 1_490_000, stock: 21, sold: 640, rating: 4.8, reviewCount: 150, listedAt: "2025-10-30", warrantyMonths: 24,
    specs: { coolerType: "Air (dual tower)", compatibility: "AM5, AM4, LGA1700, LGA1851" },
  }),
  // ── Monitors ───────────────────────────────────────────────────────────────
  draft({
    slug: "asus-tuf-gaming-vg249q3a", sku: "MON-ASU-VG249Q3A", category: "monitors", brand: "asus",
    name: "ASUS TUF Gaming VG249Q3A 23.8\"",
    summary: { vi: "Màn Fast IPS 180 Hz giá tốt cho game thủ eSports.", en: "A well-priced 180 Hz Fast IPS monitor for eSports players." },
    price: 3_290_000, compareAtPrice: 3_690_000, stock: 19, sold: 870, rating: 4.7, reviewCount: 210, listedAt: "2026-01-22",
    specs: { size: '23.8"', resolution: "1920 × 1080", panel: "Fast IPS", refreshRate: "180 Hz", responseTime: "1 ms" },
  }),
  draft({
    slug: "lg-ultragear-27gr95qe-oled-240hz", sku: "MON-LG-27GR95QE", category: "monitors", brand: "lg",
    name: "LG UltraGear 27GR95QE OLED 240Hz",
    summary: { vi: "OLED 240 Hz phản hồi 0.03 ms — độ tương phản và chuyển động tuyệt hảo.", en: "A 240 Hz OLED with 0.03 ms response — superb contrast and motion clarity." },
    price: 17_990_000, stock: 4, sold: 62, rating: 4.8, reviewCount: 17, featured: true, listedAt: "2026-04-16",
    specs: { size: '26.5"', resolution: "2560 × 1440", panel: "OLED", refreshRate: "240 Hz", responseTime: "0.03 ms" },
  }),
  // ── Keyboards ──────────────────────────────────────────────────────────────
  draft({
    slug: "akko-5075b-plus", sku: "KB-AKK-5075BP", category: "keyboards", brand: "akko",
    name: "Akko 5075B Plus",
    summary: { vi: "Bàn phím cơ 75% ba chế độ kết nối, hotswap, có núm xoay.", en: "A 75% tri-mode mechanical keyboard with hot-swap switches and a knob." },
    price: 1_590_000, stock: 33, sold: 1020, rating: 4.8, reviewCount: 260, listedAt: "2025-12-18", warrantyMonths: 12,
    specs: { layout: "75%", switches: "Akko (hot-swap)", connection: "USB-C / 2.4 GHz / Bluetooth" },
  }),
  draft({
    slug: "logitech-g-pro-x-tkl-lightspeed", sku: "KB-LOG-PROXTKL", category: "keyboards", brand: "logitech",
    name: "Logitech G Pro X TKL Lightspeed",
    summary: { vi: "Bàn phím TKL không dây chuẩn thi đấu chuyên nghiệp.", en: "A wireless tenkeyless keyboard built for pro competition." },
    price: 4_290_000, compareAtPrice: 4_990_000, stock: 8, sold: 190, rating: 4.7, reviewCount: 45, listedAt: "2026-01-09", warrantyMonths: 24,
    specs: { layout: "TKL", switches: "GX (tactile / linear / clicky)", connection: "Lightspeed / Bluetooth / USB" },
  }),
  draft({
    slug: "razer-huntsman-v3-pro-tkl", sku: "KB-RAZ-HV3PTKL", category: "keyboards", brand: "razer",
    name: "Razer Huntsman V3 Pro TKL",
    summary: { vi: "Switch quang học analog chỉnh được điểm nhận phím, Rapid Trigger.", en: "Analog optical switches with adjustable actuation and Rapid Trigger." },
    price: 5_490_000, stock: 0, sold: 74, rating: 4.6, reviewCount: 19, listedAt: "2026-03-26", warrantyMonths: 24,
    specs: { layout: "TKL", switches: "Razer Analog Optical", connection: "USB-C" },
  }),
  // ── Mice ───────────────────────────────────────────────────────────────────
  draft({
    slug: "logitech-g102-lightsync", sku: "MS-LOG-G102", category: "mice", brand: "logitech",
    name: "Logitech G102 Lightsync",
    summary: { vi: "Chuột gaming quốc dân: nhẹ, bền, RGB và giá rất mềm.", en: "Everyone's first gaming mouse: light, durable, RGB and very affordable." },
    price: 399_000, compareAtPrice: 499_000, stock: 90, sold: 5400, rating: 4.7, reviewCount: 1300, listedAt: "2025-08-15", warrantyMonths: 24,
    specs: { dpi: "8,000", connection: "USB", weight: "85 g" },
  }),
  draft({
    slug: "razer-deathadder-v3", sku: "MS-RAZ-DAV3", category: "mice", brand: "razer",
    name: "Razer DeathAdder V3",
    summary: { vi: "Form công thái học huyền thoại, chỉ 59 g, cảm biến Focus Pro 30K.", en: "The legendary ergonomic shape at just 59 g, with a Focus Pro 30K sensor." },
    price: 1_690_000, stock: 14, sold: 380, rating: 4.8, reviewCount: 92, listedAt: "2026-02-12", warrantyMonths: 24,
    specs: { dpi: "30,000", sensor: "Focus Pro 30K", connection: "USB", weight: "59 g" },
  }),
  draft({
    slug: "logitech-g-pro-x-superlight-2", sku: "MS-LOG-PXSL2", category: "mice", brand: "logitech",
    name: "Logitech G Pro X Superlight 2",
    summary: { vi: "Chuột không dây 60 g được game thủ chuyên nghiệp tin dùng.", en: "The 60 g wireless mouse trusted by pro players." },
    price: 3_290_000, compareAtPrice: 3_790_000, stock: 12, sold: 520, rating: 4.9, reviewCount: 140, featured: true, listedAt: "2026-01-28", warrantyMonths: 24,
    specs: { sensor: "HERO 2", connection: "Lightspeed", weight: "60 g" },
  }),
  // ── Headsets ───────────────────────────────────────────────────────────────
  draft({
    slug: "hyperx-cloud-iii", sku: "HS-HYX-CLD3", category: "headsets", brand: "hyperx",
    name: "HyperX Cloud III",
    summary: { vi: "Đệm tai êm, âm thanh cân bằng và micro khử ồn rõ ràng.", en: "Comfortable earcups, balanced sound and a clear noise-cancelling mic." },
    price: 1_990_000, stock: 18, sold: 430, rating: 4.7, reviewCount: 101, listedAt: "2025-12-26", warrantyMonths: 24,
    specs: { driver: "53 mm", connection: "USB-C / USB-A / 3.5 mm", microphone: "Detachable, noise-cancelling" },
  }),
  draft({
    slug: "razer-blackshark-v2-x", sku: "HS-RAZ-BSV2X", category: "headsets", brand: "razer",
    name: "Razer BlackShark V2 X",
    summary: { vi: "Tai nghe eSports nhẹ, cách âm tốt, giá dễ chịu.", en: "A light eSports headset with good isolation at a friendly price." },
    price: 990_000, stock: 2, sold: 890, rating: 4.5, reviewCount: 220, listedAt: "2025-09-18", warrantyMonths: 24,
    specs: { driver: "50 mm", connection: "3.5 mm", microphone: "Cardioid" },
  }),
];
