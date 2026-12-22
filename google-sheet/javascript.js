/**
 * Str1kers Benchmarking — Google Sheets Automated NEW-Price Updater (Strict v2)
 * ==============================================================================
 * Uses Serper.dev Google Shopping API to fetch brand-new US retail prices
 * strictly from major trusted retailers (Amazon, Newegg, Best Buy, B&H,
 * Micro Center, Walmart, Adorama), blocking prebuilt PCs, bundles, coolers,
 * waterblocks, wrong variants, and used/refurbished listings.
 *
 * SETUP:
 * 1. Open your Google Sheet -> Extensions -> Apps Script.
 * 2. Press Ctrl+A / Cmd+A, delete everything, paste this entire file, and Save.
 * 3. Reload your Google Sheet -> open "Str1kers Prices" menu:
 *      a) Click "Reset Sheet to Clean Baseline Prices" (clears any corrupted rows).
 *      b) Click "2. Update All New Prices Now" to pull verified brand-new prices.
 *      c) Click "3. Enable Weekly Auto-Update (Recommended)".
 */

// Optional: Paste your Serper API key here, OR set it via the Sheet menu.
const FALLBACK_SERPER_API_KEY = '';

// Delay between API calls (ms)
const REQUEST_DELAY_MS = 150;

// Safety guard so large sheets finish cleanly before Apps Script's 6-minute limit
const MAX_RUN_MS = 310000;

// Always block used, refurbished, prebuilt PCs, laptops, and bundles across ALL part categories
const EXCLUDE_COMMON_REGEX = /\b(refurbished|pre-owned|preowned|open-box|open box|used|renewed|reconditioned|recertified|damaged|for parts|box only|empty box|laptop|notebook|macbook|chromebook|desktop|gaming pc|desktop pc|mini pc|mini-pc|prebuilt|custom build|computer|system|workstation|server|barebone|cyberpowerpc|ibuypower|skytech|clx|alienware|omen|legion|victus|optiplex|inspiron|thinkcentre|abs cyclone|abs stratos|msi codex|msi aegis|rog strix g|nzxt player|windows 11|win 11|win11|combo|bundle|monitor)\b/i;

// Extra exclusions applied ONLY when searching for standalone CPUs or GPUs
const EXCLUDE_CPU_GPU_EXTRAS_REGEX = /\b(tower|1tb|2tb|4tb|512gb|ssd|nvme|hdd|ddr4|ddr5|liquid cooled|aio|cable|adapter|bracket|riser|backplate|waterblock|water block|heatsink|cooler|thermal paste|fan replacement|replacement fan|motherboard|mobo|kit|power supply|psu|case|chassis|memory|ram|b650|b550|x670|x870|z790|z890|b760|b860)\b/i;

// Only accept major trusted US retailers (never fall back to unverified 3rd-party sites)
const TRUSTED_RETAILER_REGEX = /\b(amazon|newegg|best buy|b&h|bhphoto|micro center|walmart|target|adorama|antonline|asus|msi|gigabyte|nvidia|amd|intel|corsair|nzxt|thermaltake|coolermaster|cooler master|seasonic|crucial|samsung|western digital|wd|kingston|g\.skill|fractal|lian li)\b/i;

// Block known used/resale marketplaces even if they appear in source strings
const EXCLUDE_SOURCE_REGEX = /\b(ebay|mercari|poshmark|offerup|aliexpress|temu|wish|facebook|back market|swappa|craigslist|jawa|stockx|goat|refurb|renewed)\b/i;

// Clean Dec 2026 baseline NEW retail prices (used for Reset & sanity band anchoring)
const BASELINE_NEW_PRICES = {
  // CPUs and GPUs from index.html
  'i7-4790k': 45, 'r5-1600': 50, 'i7-8700k': 95, 'r3-4100': 65, 'r5-2600x': 75, 'r5-3600': 85,
  'r5-5500': 85, 'r5-5600': 115, 'r5-5600x': 135, 'r7-5700x': 155, 'r7-5800x': 169, 'r7-5700x3d': 210,
  'r7-5800x3d': 329, 'r5-7500f': 165, 'r5-7600': 185, 'r5-7600x': 199, 'r5-9600x': 230, 'r7-7700x': 270,
  'r7-9700x': 315, 'r7-7800x3d': 390, 'r7-9800x3d': 475, 'r9-9900x': 449, 'r9-9950x': 629,
  'r9-9950x3d': 699, 'i3-12100f': 80, 'i5-12400f': 115, 'i5-12600kf': 155, 'i7-12700k': 210,
  'i5-13400f': 155, 'i5-14400f': 165, 'i5-13600kf': 215, 'i5-14600k': 245, 'i7-14700k': 345,
  'i9-14900k': 465, 'u5-245k': 295, 'u7-265k': 375, 'u9-285k': 589,
  'gtx-1050ti': 75, 'rx-570': 85, 'rx-5500xt': 149, 'rx-580': 119, 'gtx-1060': 115, 'gtx-1070': 135,
  'gtx-1080ti': 195, 'gtx-1650': 139, 'rx-6400': 149, 'rx-6600': 269, 'rx-6650xt': 319, 'rx-7600': 419,
  'rx-6700xt': 449, 'rx-6800xt': 549, 'rx-7700xt': 529, 'rx-7800xt': 649, 'rx-9060xt-16': 699,
  'rx-9070': 880, 'rx-9070xt': 1060, 'rx-7900xt': 1099, 'rx-7900xtx': 1399, 'arc-a380': 139,
  'arc-b570': 290, 'arc-b580': 379, 'rtx-2060': 219, 'rtx-2070s': 245, 'rtx-2080ti': 399,
  'rtx-3050-8': 229, 'rtx-3060-12': 399, 'rtx-3060ti': 499, 'rtx-3070': 579, 'rtx-3080': 699,
  'rtx-4060': 460, 'rtx-4060ti-8': 549, 'rtx-4070': 799, 'rtx-4070s': 899, 'rtx-4070ti-s': 1049,
  'rtx-4080s': 1750, 'rtx-4090': 3499, 'rtx-5060': 525, 'rtx-5060ti-16': 799, 'rtx-5070': 850,
  'rtx-5070ti': 1499, 'rtx-5080': 1999, 'rtx-5090': 4299,
  // GPUs (legacy and extra desktop variants)
  'rtx-5060ti-8': 565, 'rx-6750xt': 459, 'rx-7600xt': 469, 'rx-9060xt-8': 509, 'rx-7900gre': 749,
  'arc-a580': 199, 'arc-a750': 259, 'arc-a770-16': 369,
  // GPUs (Extra Modern Desktop Variants)
  'rtx-4080': 1699, 'rtx-4070tis': 1299, 'rtx-4070ti': 1199, 'rtx-4060ti-16': 649,
  'rtx-3090ti': 1599, 'rtx-3090': 1399, 'rtx-3080ti': 1099, 'rtx-3080-12': 899,
  'rtx-3080-10': 849, 'rtx-3070ti': 649, 'rtx-3060-8': 349, 'rtx-3050-6': 189,
  'rx-6950xt': 949, 'rx-6900xt': 899, 'rx-6800': 619,
  'rx-6700': 389, 'rx-6600xt': 319, 'rx-6500xt': 179,
  'arc-a770-8': 329,
  // CPUs (legacy and extra desktop variants)
  'r9-9900x3d': 599, 'r9-9900x': 449, 'r9-9950x': 629, 'r5-9600': 210,
  'r9-7950x3d': 569, 'r9-7900x3d': 449, 'r5-7600x3d': 299, 'r9-7950x': 479,
  'r9-7900x': 359, 'r9-7900': 349, 'r7-7700': 259,
  'r7-8700g': 279, 'r7-8700f': 239, 'r5-8600g': 189, 'r5-8500g': 149, 'r5-8400f': 145,
  'r5-5600x3d': 229, 'r5-5500x3d': 189, 'r9-5950x': 329,
  'r9-5900xt': 299, 'r9-5900x': 249, 'r7-5800xt': 179, 'r7-5800x': 169,
  'r5-5600xt': 149, 'r5-5600x': 135, 'r7-5700g': 159, 'r7-5700': 139,
  'r5-5600gt': 125, 'r5-5600g': 119, 'r3-5300g': 89,
  'u7-265kf': 355, 'u5-245kf': 275,
  'i9-14900ks': 649, 'i9-14900kf': 439, 'i9-14900': 499, 'i7-14700kf': 325,
  'i7-14700': 339, 'i5-14600kf': 225, 'i5-14500': 219, 'i5-14400': 189,
  'i3-14100f': 99, 'i3-14100': 119,
  'i9-13900ks': 549, 'i9-13900k': 439, 'i9-13900kf': 419, 'i7-13700k': 319,
  'i7-13700kf': 299, 'i7-13700': 309, 'i5-13600k': 239, 'i5-13500': 209,
  'i5-13400': 175, 'i3-13100f': 89,
  'i9-12900ks': 369, 'i9-12900k': 299, 'i9-12900kf': 279,
  'i7-12700kf': 209, 'i7-12700': 225, 'i5-12600k': 179,
  'i5-12500': 155, 'i5-12400': 135, 'i3-12100': 99,
  // Motherboards
  'mobo-b550m': 90, 'mobo-b550': 115, 'mobo-b650m': 135, 'mobo-b650': 165, 'mobo-x870': 245,
  'mobo-b760m-d4': 95, 'mobo-b760-d5': 145, 'mobo-z790-d5': 205, 'mobo-b860': 175, 'mobo-z890': 255,
  // Memory (RAM)
  'ram-16-ddr4': 42, 'ram-32-ddr4': 80, 'ram-32-ddr5': 105, 'ram-64-ddr5': 195,
  // Storage (NVMe SSD)
  'ssd-1tb-gen4': 65, 'ssd-2tb-gen4': 120, 'ssd-2tb-pro': 155,
  // CPU Coolers
  'cooler-air-single': 22, 'cooler-air-dual': 38, 'cooler-aio-360': 95,
  // PC Cases
  'case-matx-mesh': 58, 'case-atx-mesh': 78, 'case-atx-prem': 115,
  // Power Supplies (PSU)
  'psu-550w': 52, 'psu-650w': 68, 'psu-750w': 88, 'psu-850w': 112, 'psu-1000w': 148
};

// Supporting PC Build Finder parts catalog (for 1-click Sheet append & strict Shopping queries)
const SUPPORTING_PARTS_CATALOG = [
  // Motherboards
  { id: 'mobo-b550m', type: 'mobo', name: 'B550M Micro-ATX WiFi', query: 'B550M Micro ATX WiFi AM4 motherboard', require: /\bb550m?\b/i, extraExclude: /\b(cpu|ram|bundle|cooler|case)\b/i },
  { id: 'mobo-b550', type: 'mobo', name: 'B550 ATX Gaming Board', query: 'B550 ATX AM4 gaming motherboard', require: /\bb550\b/i, extraExclude: /\b(b550m|micro|matx|cpu|ram|bundle)\b/i },
  { id: 'mobo-b650m', type: 'mobo', name: 'B650M Micro-ATX WiFi', query: 'B650M Micro ATX WiFi AM5 motherboard', require: /\bb650m?\b/i, extraExclude: /\b(cpu|ram|bundle|cooler|case)\b/i },
  { id: 'mobo-b650', type: 'mobo', name: 'B650 / B850 ATX WiFi', query: 'B650 ATX WiFi AM5 motherboard', require: /\b(b650|b850)\b/i, extraExclude: /\b(b650m|b850m|micro|matx|cpu|ram|bundle)\b/i },
  { id: 'mobo-x870', type: 'mobo', name: 'X870 ATX Enthusiast WiFi', query: 'X870 ATX WiFi AM5 motherboard', require: /\bx870e?\b/i, extraExclude: /\b(cpu|ram|bundle)\b/i },
  { id: 'mobo-b760m-d4', type: 'mobo', name: 'B760M Micro-ATX DDR4', query: 'B760M Micro ATX DDR4 LGA1700 motherboard', require: /\bb760m?\b/i, extraExclude: /\b(ddr5|cpu|ram|bundle)\b/i },
  { id: 'mobo-b760-d5', type: 'mobo', name: 'B760 ATX WiFi DDR5', query: 'B760 ATX WiFi DDR5 LGA1700 motherboard', require: /\bb760\b/i, extraExclude: /\b(ddr4|b760m|micro|matx|cpu|ram|bundle)\b/i },
  { id: 'mobo-z790-d5', type: 'mobo', name: 'Z790 ATX WiFi DDR5', query: 'Z790 ATX WiFi DDR5 LGA1700 motherboard', require: /\bz790\b/i, extraExclude: /\b(ddr4|cpu|ram|bundle)\b/i },
  { id: 'mobo-b860', type: 'mobo', name: 'B860 ATX WiFi DDR5', query: 'B860 ATX WiFi LGA1851 motherboard', require: /\bb860\b/i, extraExclude: /\b(cpu|ram|bundle)\b/i },
  { id: 'mobo-z890', type: 'mobo', name: 'Z890 ATX Enthusiast WiFi', query: 'Z890 ATX WiFi LGA1851 motherboard', require: /\bz890\b/i, extraExclude: /\b(cpu|ram|bundle)\b/i },
  // Memory (RAM)
  { id: 'ram-16-ddr4', type: 'ram', name: '16GB (2x8GB) DDR4-3600 CL16 Kit', query: '16GB 2x8GB DDR4 3600 desktop memory RAM', require: /\b16\s*gb\b.*\bddr4\b|\bddr4\b.*\b16\s*gb\b/i, extraExclude: /\b(sodimm|so-dimm|laptop|ecc|server|32gb|64gb)\b/i },
  { id: 'ram-32-ddr4', type: 'ram', name: '32GB (2x16GB) DDR4-3600 CL16 Kit', query: '32GB 2x16GB DDR4 3600 desktop memory RAM', require: /\b32\s*gb\b.*\bddr4\b|\bddr4\b.*\b32\s*gb\b/i, extraExclude: /\b(sodimm|so-dimm|laptop|ecc|server|16gb|64gb)\b/i },
  { id: 'ram-32-ddr5', type: 'ram', name: '32GB (2x16GB) DDR5-6000 CL30 Kit', query: '32GB 2x16GB DDR5 6000 CL30 desktop RAM', require: /\b32\s*gb\b.*\bddr5\b|\bddr5\b.*\b32\s*gb\b/i, extraExclude: /\b(sodimm|so-dimm|laptop|ecc|server|64gb|16gb)\b/i },
  { id: 'ram-64-ddr5', type: 'ram', name: '64GB (2x32GB) DDR5-6000 CL30 Kit', query: '64GB 2x32GB DDR5 6000 desktop RAM', require: /\b64\s*gb\b.*\bddr5\b|\bddr5\b.*\b64\s*gb\b/i, extraExclude: /\b(sodimm|so-dimm|laptop|ecc|server|32gb|128gb)\b/i },
  // Storage (NVMe SSD)
  { id: 'ssd-1tb-gen4', type: 'storage', name: '1TB PCIe 4.0 NVMe SSD', query: '1TB PCIe 4.0 NVMe M.2 internal SSD', require: /\b1\s*tb\b.*(nvme|m\.2|ssd)/i, extraExclude: /\b(external|portable|usb|enclosure|heatsink only|2tb|4tb|500gb|sata)\b/i },
  { id: 'ssd-2tb-gen4', type: 'storage', name: '2TB PCIe 4.0 NVMe SSD', query: '2TB PCIe 4.0 NVMe M.2 internal SSD', require: /\b2\s*tb\b.*(nvme|m\.2|ssd)/i, extraExclude: /\b(external|portable|usb|enclosure|heatsink only|1tb|4tb|sata)\b/i },
  { id: 'ssd-2tb-pro', type: 'storage', name: '2TB PCIe 4.0 Pro NVMe SSD', query: 'Samsung 990 Pro WD Black SN850X 2TB NVMe SSD', require: /\b2\s*tb\b.*(nvme|m\.2|ssd|pro|sn850x)/i, extraExclude: /\b(external|portable|usb|enclosure|1tb|4tb|sata)\b/i },
  // CPU Coolers
  { id: 'cooler-air-single', type: 'cooler', name: 'Single-Tower Air Cooler (120mm)', query: 'Thermalright Assassin X 120 CPU air cooler', require: /\b(cooler|assassin|hyper 212|ak400)\b/i, extraExclude: /\b(aio|liquid|water|paste only|fan pack|3-pack|bracket)\b/i },
  { id: 'cooler-air-dual', type: 'cooler', name: 'Dual-Tower Air Cooler (120mm)', query: 'Thermalright Peerless Assassin 120 Phantom Spirit CPU cooler', require: /\b(cooler|assassin|phantom spirit|ak620|nh-d15)\b/i, extraExclude: /\b(aio|liquid|water|paste only|bracket)\b/i },
  { id: 'cooler-aio-360', type: 'cooler', name: '360mm AIO Liquid Cooler', query: '360mm AIO liquid CPU cooler', require: /\b360\s*mm?\b.*(aio|liquid|cooler|water)/i, extraExclude: /\b(240mm|280mm|case|chassis|fan only|bracket)\b/i },
  // PC Cases
  { id: 'case-matx-mesh', type: 'case', name: 'Compact Mesh Airflow Case', query: 'Micro ATX mesh airflow PC gaming case', require: /\b(case|chassis|tower)\b/i, extraExclude: /\b(fan pack|power supply|psu|motherboard|gpu|laptop)\b/i },
  { id: 'case-atx-mesh', type: 'case', name: 'Mid-Tower Mesh Airflow Case', query: 'ATX mid tower mesh airflow PC gaming case', require: /\b(case|chassis|mid[- ]?tower)\b/i, extraExclude: /\b(fan pack|power supply|psu|motherboard|gpu|laptop)\b/i },
  { id: 'case-atx-prem', type: 'case', name: 'Premium Mid-Tower Airflow Case', query: 'Lian Li Lancool Fractal North Corsair 4000D ATX PC case', require: /\b(case|chassis|tower|lancool|north|4000d|5000d|h7|o11)\b/i, extraExclude: /\b(fan pack|power supply|psu|motherboard|gpu|bracket|kit)\b/i },
  // Power Supplies (PSU)
  { id: 'psu-550w', type: 'psu', name: '550W 80+ Bronze PSU', query: '550W 80 Plus Bronze ATX power supply', require: /\b550\s*w\b/i, extraExclude: /\b(cable|adapter|tester|ups|battery|case|650w|750w)\b/i },
  { id: 'psu-650w', type: 'psu', name: '650W 80+ Bronze / Gold PSU', query: '650W 80 Plus Gold ATX power supply', require: /\b650\s*w\b/i, extraExclude: /\b(cable|adapter|tester|ups|battery|case|550w|750w)\b/i },
  { id: 'psu-750w', type: 'psu', name: '750W 80+ Gold Modular PSU', query: '750W 80 Plus Gold modular ATX power supply', require: /\b750\s*w\b/i, extraExclude: /\b(cable|adapter|tester|ups|battery|case|650w|850w)\b/i },
  { id: 'psu-850w', type: 'psu', name: '850W 80+ Gold Fully Modular', query: '850W 80 Plus Gold ATX 3.0 3.1 modular power supply', require: /\b850\s*w\b/i, extraExclude: /\b(cable|adapter|tester|ups|battery|case|750w|1000w)\b/i },
  { id: 'psu-1000w', type: 'psu', name: '1000W 80+ Gold Fully Modular', query: '1000W 80 Plus Gold ATX 3.0 3.1 modular power supply', require: /\b1000\s*w\b/i, extraExclude: /\b(cable|adapter|tester|ups|battery|case|850w|1200w)\b/i }
];
const SUPPORTING_PARTS_MAP = {};
SUPPORTING_PARTS_CATALOG.forEach(p => { SUPPORTING_PARTS_MAP[p.id] = p; });

// CPU/GPU catalog matching the current index.html benchmark options
const WEBSITE_CPU_GPU_CATALOG = [
  { id: 'i7-4790k', type: 'cpu', name: 'Intel Core i7-4790K' },
  { id: 'r5-1600', type: 'cpu', name: 'AMD Ryzen 5 1600' },
  { id: 'i7-8700k', type: 'cpu', name: 'Intel Core i7-8700K' },
  { id: 'r3-4100', type: 'cpu', name: 'AMD Ryzen 3 4100' },
  { id: 'r5-2600x', type: 'cpu', name: 'AMD Ryzen 5 2600X' },
  { id: 'r5-3600', type: 'cpu', name: 'AMD Ryzen 5 3600' },
  { id: 'r5-5500', type: 'cpu', name: 'AMD Ryzen 5 5500' },
  { id: 'r5-5600', type: 'cpu', name: 'AMD Ryzen 5 5600' },
  { id: 'r5-5600x', type: 'cpu', name: 'AMD Ryzen 5 5600X' },
  { id: 'r7-5700x', type: 'cpu', name: 'AMD Ryzen 7 5700X' },
  { id: 'r7-5800x', type: 'cpu', name: 'AMD Ryzen 7 5800X' },
  { id: 'r7-5700x3d', type: 'cpu', name: 'AMD Ryzen 7 5700X3D' },
  { id: 'r7-5800x3d', type: 'cpu', name: 'AMD Ryzen 7 5800X3D' },
  { id: 'r5-7500f', type: 'cpu', name: 'AMD Ryzen 5 7500F' },
  { id: 'r5-7600', type: 'cpu', name: 'AMD Ryzen 5 7600' },
  { id: 'r5-7600x', type: 'cpu', name: 'AMD Ryzen 5 7600X' },
  { id: 'r5-9600x', type: 'cpu', name: 'AMD Ryzen 5 9600X' },
  { id: 'r7-7700x', type: 'cpu', name: 'AMD Ryzen 7 7700X' },
  { id: 'r7-9700x', type: 'cpu', name: 'AMD Ryzen 7 9700X' },
  { id: 'r7-7800x3d', type: 'cpu', name: 'AMD Ryzen 7 7800X3D' },
  { id: 'r7-9800x3d', type: 'cpu', name: 'AMD Ryzen 7 9800X3D' },
  { id: 'r9-9900x', type: 'cpu', name: 'AMD Ryzen 9 9900X' },
  { id: 'r9-9950x', type: 'cpu', name: 'AMD Ryzen 9 9950X' },
  { id: 'r9-9950x3d', type: 'cpu', name: 'AMD Ryzen 9 9950X3D' },
  { id: 'i3-12100f', type: 'cpu', name: 'Intel Core i3-12100F' },
  { id: 'i5-12400f', type: 'cpu', name: 'Intel Core i5-12400F' },
  { id: 'i5-12600kf', type: 'cpu', name: 'Intel Core i5-12600KF' },
  { id: 'i7-12700k', type: 'cpu', name: 'Intel Core i7-12700K' },
  { id: 'i5-13400f', type: 'cpu', name: 'Intel Core i5-13400F' },
  { id: 'i5-14400f', type: 'cpu', name: 'Intel Core i5-14400F' },
  { id: 'i5-13600kf', type: 'cpu', name: 'Intel Core i5-13600KF' },
  { id: 'i5-14600k', type: 'cpu', name: 'Intel Core i5-14600K' },
  { id: 'i7-14700k', type: 'cpu', name: 'Intel Core i7-14700K' },
  { id: 'i9-14900k', type: 'cpu', name: 'Intel Core i9-14900K' },
  { id: 'u5-245k', type: 'cpu', name: 'Intel Core Ultra 5 245K' },
  { id: 'u7-265k', type: 'cpu', name: 'Intel Core Ultra 7 265K' },
  { id: 'u9-285k', type: 'cpu', name: 'Intel Core Ultra 9 285K' },
  { id: 'gtx-1050ti', type: 'gpu', name: 'NVIDIA GeForce GTX 1050 Ti (4GB)' },
  { id: 'rx-570', type: 'gpu', name: 'AMD Radeon RX 570 (4GB)' },
  { id: 'rx-5500xt', type: 'gpu', name: 'AMD Radeon RX 5500 XT (8GB)' },
  { id: 'rx-580', type: 'gpu', name: 'AMD Radeon RX 580 (8GB)' },
  { id: 'gtx-1060', type: 'gpu', name: 'NVIDIA GeForce GTX 1060 (6GB)' },
  { id: 'gtx-1070', type: 'gpu', name: 'NVIDIA GeForce GTX 1070 (8GB)' },
  { id: 'gtx-1080ti', type: 'gpu', name: 'NVIDIA GeForce GTX 1080 Ti (11GB)' },
  { id: 'gtx-1650', type: 'gpu', name: 'NVIDIA GeForce GTX 1650 (4GB)' },
  { id: 'rx-6600', type: 'gpu', name: 'AMD Radeon RX 6600 (8GB)' },
  { id: 'rx-6650xt', type: 'gpu', name: 'AMD Radeon RX 6650 XT (8GB)' },
  { id: 'rx-6700xt', type: 'gpu', name: 'AMD Radeon RX 6700 XT (12GB)' },
  { id: 'rx-6800xt', type: 'gpu', name: 'AMD Radeon RX 6800 XT (16GB)' },
  { id: 'rx-7600', type: 'gpu', name: 'AMD Radeon RX 7600 (8GB)' },
  { id: 'rx-7700xt', type: 'gpu', name: 'AMD Radeon RX 7700 XT (12GB)' },
  { id: 'rx-7800xt', type: 'gpu', name: 'AMD Radeon RX 7800 XT (16GB)' },
  { id: 'rx-9060xt-16', type: 'gpu', name: 'AMD Radeon RX 9060 XT (16GB)' },
  { id: 'rx-9070', type: 'gpu', name: 'AMD Radeon RX 9070 (16GB)' },
  { id: 'rx-9070xt', type: 'gpu', name: 'AMD Radeon RX 9070 XT (16GB)' },
  { id: 'rx-7900xt', type: 'gpu', name: 'AMD Radeon RX 7900 XT (20GB)' },
  { id: 'rx-7900xtx', type: 'gpu', name: 'AMD Radeon RX 7900 XTX (24GB)' },
  { id: 'arc-a380', type: 'gpu', name: 'Intel Arc A380 (6GB)' },
  { id: 'rx-6400', type: 'gpu', name: 'AMD Radeon RX 6400 (4GB)' },
  { id: 'arc-b570', type: 'gpu', name: 'Intel Arc B570 (10GB)' },
  { id: 'arc-b580', type: 'gpu', name: 'Intel Arc B580 (12GB)' },
  { id: 'rtx-2060', type: 'gpu', name: 'NVIDIA GeForce RTX 2060 (6GB)' },
  { id: 'rtx-2070s', type: 'gpu', name: 'NVIDIA GeForce RTX 2070 SUPER (8GB)' },
  { id: 'rtx-2080ti', type: 'gpu', name: 'NVIDIA GeForce RTX 2080 Ti (11GB)' },
  { id: 'rtx-3050-8', type: 'gpu', name: 'NVIDIA GeForce RTX 3050 (8GB)' },
  { id: 'rtx-3060-12', type: 'gpu', name: 'NVIDIA GeForce RTX 3060 (12GB)' },
  { id: 'rtx-3060ti', type: 'gpu', name: 'NVIDIA GeForce RTX 3060 Ti (8GB)' },
  { id: 'rtx-3070', type: 'gpu', name: 'NVIDIA GeForce RTX 3070 (8GB)' },
  { id: 'rtx-3080', type: 'gpu', name: 'NVIDIA GeForce RTX 3080 (10GB)' },
  { id: 'rtx-4060', type: 'gpu', name: 'NVIDIA GeForce RTX 4060 (8GB)' },
  { id: 'rtx-4060ti-8', type: 'gpu', name: 'NVIDIA GeForce RTX 4060 Ti (8GB)' },
  { id: 'rtx-4070', type: 'gpu', name: 'NVIDIA GeForce RTX 4070 (12GB)' },
  { id: 'rtx-4070s', type: 'gpu', name: 'NVIDIA GeForce RTX 4070 SUPER (12GB)' },
  { id: 'rtx-4070ti-s', type: 'gpu', name: 'NVIDIA GeForce RTX 4070 Ti SUPER (16GB)' },
  { id: 'rtx-4080s', type: 'gpu', name: 'NVIDIA GeForce RTX 4080 SUPER (16GB)' },
  { id: 'rtx-4090', type: 'gpu', name: 'NVIDIA GeForce RTX 4090 (24GB)' },
  { id: 'rtx-5060', type: 'gpu', name: 'NVIDIA GeForce RTX 5060 (8GB)' },
  { id: 'rtx-5060ti-16', type: 'gpu', name: 'NVIDIA GeForce RTX 5060 Ti (16GB)' },
  { id: 'rtx-5070', type: 'gpu', name: 'NVIDIA GeForce RTX 5070 (12GB)' },
  { id: 'rtx-5070ti', type: 'gpu', name: 'NVIDIA GeForce RTX 5070 Ti (16GB)' },
  { id: 'rtx-5080', type: 'gpu', name: 'NVIDIA GeForce RTX 5080 (16GB)' },
  { id: 'rtx-5090', type: 'gpu', name: 'NVIDIA GeForce RTX 5090 (32GB)' },

  // Extra NVIDIA RTX 40 & 30 GPUs
  { id: 'rtx-4080', type: 'gpu', name: 'NVIDIA GeForce RTX 4080 (16GB)' },
  { id: 'rtx-4070tis', type: 'gpu', name: 'NVIDIA GeForce RTX 4070 Ti SUPER (16GB)' },
  { id: 'rtx-4070ti', type: 'gpu', name: 'NVIDIA GeForce RTX 4070 Ti (12GB)' },
  { id: 'rtx-4060ti-16', type: 'gpu', name: 'NVIDIA GeForce RTX 4060 Ti (16GB)' },
  { id: 'rtx-3090ti', type: 'gpu', name: 'NVIDIA GeForce RTX 3090 Ti (24GB)' },
  { id: 'rtx-3090', type: 'gpu', name: 'NVIDIA GeForce RTX 3090 (24GB)' },
  { id: 'rtx-3080ti', type: 'gpu', name: 'NVIDIA GeForce RTX 3080 Ti (12GB)' },
  { id: 'rtx-3080-12', type: 'gpu', name: 'NVIDIA GeForce RTX 3080 (12GB)' },
  { id: 'rtx-3080-10', type: 'gpu', name: 'NVIDIA GeForce RTX 3080 (10GB)' },
  { id: 'rtx-3070ti', type: 'gpu', name: 'NVIDIA GeForce RTX 3070 Ti (8GB)' },
  { id: 'rtx-3060-8', type: 'gpu', name: 'NVIDIA GeForce RTX 3060 (8GB)' },
  { id: 'rtx-3050-6', type: 'gpu', name: 'NVIDIA GeForce RTX 3050 (6GB)' },
  // Extra AMD RX 6000 & Intel Arc GPUs
  { id: 'rx-6950xt', type: 'gpu', name: 'AMD Radeon RX 6950 XT (16GB)' },
  { id: 'rx-6900xt', type: 'gpu', name: 'AMD Radeon RX 6900 XT (16GB)' },
  { id: 'rx-6800', type: 'gpu', name: 'AMD Radeon RX 6800 (16GB)' },
  { id: 'rx-6700', type: 'gpu', name: 'AMD Radeon RX 6700 (10GB)' },
  { id: 'rx-6600xt', type: 'gpu', name: 'AMD Radeon RX 6600 XT (8GB)' },
  { id: 'rx-6500xt', type: 'gpu', name: 'AMD Radeon RX 6500 XT (4GB)' },
  { id: 'arc-a770-8', type: 'gpu', name: 'Intel Arc A770 (8GB)' },
  // Extra AMD Ryzen 9000 / 8000 / 7000 / 5000 CPUs
  { id: 'r9-9900x3d', type: 'cpu', name: 'AMD Ryzen 9 9900X3D' },
  { id: 'r5-9600', type: 'cpu', name: 'AMD Ryzen 5 9600' },
  { id: 'r9-7950x3d', type: 'cpu', name: 'AMD Ryzen 9 7950X3D' },
  { id: 'r9-7900x3d', type: 'cpu', name: 'AMD Ryzen 9 7900X3D' },
  { id: 'r5-7600x3d', type: 'cpu', name: 'AMD Ryzen 5 7600X3D' },
  { id: 'r9-7950x', type: 'cpu', name: 'AMD Ryzen 9 7950X' },
  { id: 'r9-7900x', type: 'cpu', name: 'AMD Ryzen 9 7900X' },
  { id: 'r9-7900', type: 'cpu', name: 'AMD Ryzen 9 7900' },
  { id: 'r7-7700', type: 'cpu', name: 'AMD Ryzen 7 7700' },
  { id: 'r7-8700g', type: 'cpu', name: 'AMD Ryzen 7 8700G' },
  { id: 'r7-8700f', type: 'cpu', name: 'AMD Ryzen 7 8700F' },
  { id: 'r5-8600g', type: 'cpu', name: 'AMD Ryzen 5 8600G' },
  { id: 'r5-8500g', type: 'cpu', name: 'AMD Ryzen 5 8500G' },
  { id: 'r5-8400f', type: 'cpu', name: 'AMD Ryzen 5 8400F' },
  { id: 'r5-5600x3d', type: 'cpu', name: 'AMD Ryzen 5 5600X3D' },
  { id: 'r5-5500x3d', type: 'cpu', name: 'AMD Ryzen 5 5500X3D' },
  { id: 'r9-5950x', type: 'cpu', name: 'AMD Ryzen 9 5950X' },
  { id: 'r9-5900xt', type: 'cpu', name: 'AMD Ryzen 9 5900XT' },
  { id: 'r9-5900x', type: 'cpu', name: 'AMD Ryzen 9 5900X' },
  { id: 'r7-5800xt', type: 'cpu', name: 'AMD Ryzen 7 5800XT' },
  { id: 'r5-5600xt', type: 'cpu', name: 'AMD Ryzen 5 5600XT' },
  { id: 'r7-5700g', type: 'cpu', name: 'AMD Ryzen 7 5700G' },
  { id: 'r7-5700', type: 'cpu', name: 'AMD Ryzen 7 5700' },
  { id: 'r5-5600gt', type: 'cpu', name: 'AMD Ryzen 5 5600GT' },
  { id: 'r5-5600g', type: 'cpu', name: 'AMD Ryzen 5 5600G' },
  { id: 'r3-5300g', type: 'cpu', name: 'AMD Ryzen 3 5300G' },
  // Extra Intel Core Ultra 200S & 14th / 13th / 12th Gen CPUs
  { id: 'u7-265kf', type: 'cpu', name: 'Intel Core Ultra 7 265KF' },
  { id: 'u5-245kf', type: 'cpu', name: 'Intel Core Ultra 5 245KF' },
  { id: 'i9-14900ks', type: 'cpu', name: 'Intel Core i9-14900KS' },
  { id: 'i9-14900kf', type: 'cpu', name: 'Intel Core i9-14900KF' },
  { id: 'i9-14900', type: 'cpu', name: 'Intel Core i9-14900' },
  { id: 'i7-14700kf', type: 'cpu', name: 'Intel Core i7-14700KF' },
  { id: 'i7-14700', type: 'cpu', name: 'Intel Core i7-14700' },
  { id: 'i5-14600kf', type: 'cpu', name: 'Intel Core i5-14600KF' },
  { id: 'i5-14500', type: 'cpu', name: 'Intel Core i5-14500' },
  { id: 'i5-14400', type: 'cpu', name: 'Intel Core i5-14400' },
  { id: 'i3-14100f', type: 'cpu', name: 'Intel Core i3-14100F' },
  { id: 'i3-14100', type: 'cpu', name: 'Intel Core i3-14100' },
  { id: 'i9-13900ks', type: 'cpu', name: 'Intel Core i9-13900KS' },
  { id: 'i9-13900k', type: 'cpu', name: 'Intel Core i9-13900K' },
  { id: 'i9-13900kf', type: 'cpu', name: 'Intel Core i9-13900KF' },
  { id: 'i7-13700k', type: 'cpu', name: 'Intel Core i7-13700K' },
  { id: 'i7-13700kf', type: 'cpu', name: 'Intel Core i7-13700KF' },
  { id: 'i7-13700', type: 'cpu', name: 'Intel Core i7-13700' },
  { id: 'i5-13600k', type: 'cpu', name: 'Intel Core i5-13600K' },
  { id: 'i5-13500', type: 'cpu', name: 'Intel Core i5-13500' },
  { id: 'i5-13400', type: 'cpu', name: 'Intel Core i5-13400' },
  { id: 'i3-13100f', type: 'cpu', name: 'Intel Core i3-13100F' },
  { id: 'i9-12900ks', type: 'cpu', name: 'Intel Core i9-12900KS' },
  { id: 'i9-12900k', type: 'cpu', name: 'Intel Core i9-12900K' },
  { id: 'i9-12900kf', type: 'cpu', name: 'Intel Core i9-12900KF' },
  { id: 'i7-12700kf', type: 'cpu', name: 'Intel Core i7-12700KF' },
  { id: 'i7-12700', type: 'cpu', name: 'Intel Core i7-12700' },
  { id: 'i5-12600k', type: 'cpu', name: 'Intel Core i5-12600K' },
  { id: 'i5-12500', type: 'cpu', name: 'Intel Core i5-12500' },
  { id: 'i5-12400', type: 'cpu', name: 'Intel Core i5-12400' },
  { id: 'i3-12100', type: 'cpu', name: 'Intel Core i3-12100' }
];


/**
 * Adds the custom "Str1kers Prices" menu to your Google Sheet toolbar on open.
 */
function onOpen() {
  SpreadsheetApp.getUi()
    .createMenu('Str1kers Prices')
    .addItem('1. Set Serper API Key', 'promptForApiKey')
    .addItem('2. Update All New Prices Now', 'updateAllPartPrices')
    .addItem('Organize & Sort Sheet by Category & Brand', 'organizeAndSortSheet')
    .addItem('Sync Website CPUs & GPUs (Append Missing)', 'appendWebsiteCpuGpuRows')
    .addItem('Add Mobo / RAM / SSD / Cooler / Case / PSU Rows', 'appendSupportingPartsRows')
    .addItem('Reset Sheet to Clean Baseline Prices', 'resetToBaselinePrices')
    .addItem('Fix #ERROR! Formulas Now', 'repairAvgFormulas')
    .addSeparator()
    .addItem('3. Enable Weekly Auto-Update (Recommended)', 'installWeeklyTrigger')
    .addItem('Enable Daily Auto-Update (6 AM)', 'installDailyTrigger')
    .addItem('Disable Auto-Update', 'removeAutoTriggers')
    .addToUi();
}

/**
 * Organizes and sorts the entire Sheet cleanly by Category (GPU -> CPU -> Mobo -> RAM ->
 * Storage -> Cooler -> Case -> PSU) and Brand (NVIDIA -> AMD -> Intel for GPUs; AMD -> Intel
 * for CPUs), rebuilds Column G formulas for the new row positions, and applies brand color-coding.
 * Keeps the exact CSV structure so Str1kers Benchmarking continues syncing without interruption.
 */
function organizeAndSortSheet() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const sheet = ss.getSheets()[0];
  const lastRow = sheet.getLastRow();
  if (lastRow < 2) return;

  // Ensure Row 1 headers are exact and clean
  const headers = [['part_id', 'type', 'part_name', 'listing_1', 'listing_2', 'listing_3', 'avg_price', 'last_updated']];
  sheet.getRange(1, 1, 1, 8).setValues(headers);

  const rawRows = sheet.getRange(2, 1, lastRow - 1, 8).getValues();
  const cleanRows = [];

  // Category display order
  const catOrder = {
    gpu: 1,
    cpu: 2,
    mobo: 3,
    ram: 4,
    storage: 5,
    cooler: 6,
    case: 7,
    psu: 8
  };

  const detectType = (id, rawType, name) => {
    const t = String(rawType || '').trim().toLowerCase();
    if (catOrder[t]) return t;
    const s = (String(id || '') + ' ' + String(name || '')).toLowerCase();
    if (/\b(rtx|gtx|rx-|radeon|geforce|arc)\b/.test(s)) return 'gpu';
    if (/\b(ryzen|core i|core ultra|athlon|r3-|r5-|r7-|r9-|i3-|i5-|i7-|i9-|u5-|u7-|u9-)\b/.test(s)) return 'cpu';
    if (/^mobo-|\bmotherboard\b|\bb550|\bb650|\bx870|\bb760|\bz790|\bb860|\bz890/.test(s)) return 'mobo';
    if (/^ram-|\bddr4|\bddr5/.test(s)) return 'ram';
    if (/^ssd-|\bnvme|\bssd\b/.test(s)) return 'storage';
    if (/^cooler-|\bcooler|\baio\b/.test(s)) return 'cooler';
    if (/^case-|\bcase\b|\bchassis\b/.test(s)) return 'case';
    if (/^psu-|\bpsu\b|\bpower supply\b/.test(s)) return 'psu';
    return 'other';
  };

  const detectBrandRank = (type, name) => {
    const n = String(name || '').toLowerCase();
    if (type === 'gpu') {
      if (n.includes('nvidia') || n.includes('rtx') || n.includes('gtx')) return 1;
      if (n.includes('amd') || n.includes('radeon') || n.includes('rx ')) return 2;
      if (n.includes('intel') || n.includes('arc')) return 3;
      return 4;
    }
    if (type === 'cpu') {
      if (n.includes('amd') || n.includes('ryzen') || n.includes('athlon')) return 1;
      if (n.includes('intel') || n.includes('core')) return 2;
      return 3;
    }
    if (type === 'mobo') {
      if (n.includes('b650') || n.includes('x870') || n.includes('am5')) return 1;
      if (n.includes('b550') || n.includes('am4')) return 2;
      if (n.includes('b860') || n.includes('z890') || n.includes('1851')) return 3;
      if (n.includes('b760') || n.includes('z790') || n.includes('1700')) return 4;
      return 5;
    }
    return 1;
  };

  // Groups CPUs by tier family (Ryzen 9/7/5/3, Core Ultra 9/7/5, Core i9/i7/i5/i3)
  // and GPUs by generation series (RTX 50/40/30, RX 9000/7000/6000, Arc B/A)
  const detectFamilyRank = (type, name) => {
    const n = String(name || '').toLowerCase();
    if (type === 'cpu') {
      if (n.includes('ryzen 9')) return 1;
      if (n.includes('ryzen 7')) return 2;
      if (n.includes('ryzen 5')) return 3;
      if (n.includes('ryzen 3')) return 4;
      if (n.includes('core ultra 9')) return 1;
      if (n.includes('core ultra 7')) return 2;
      if (n.includes('core ultra 5')) return 3;
      if (n.includes('core i9')) return 4;
      if (n.includes('core i7')) return 5;
      if (n.includes('core i5')) return 6;
      if (n.includes('core i3')) return 7;
      return 9;
    }
    if (type === 'gpu') {
      if (/\brtx\s*50\d\d/i.test(n)) return 1;
      if (/\brtx\s*40\d\d/i.test(n)) return 2;
      if (/\brtx\s*30\d\d/i.test(n)) return 3;
      if (/\brx\s*9\d{3}/i.test(n)) return 1;
      if (/\brx\s*7\d{3}/i.test(n)) return 2;
      if (/\brx\s*6\d{3}/i.test(n)) return 3;
      if (/\barc\s*b\d{3}/i.test(n)) return 1;
      if (/\barc\s*a\d{3}/i.test(n)) return 2;
      return 9;
    }
    return 1;
  };

  // Extracts core numeric model (e.g., 9950, 14700, 265, 5070, 9070, 580) for sorting within a family
  const extractModelNum = (name) => {
    const cleaned = String(name || '')
      .toLowerCase()
      .replace(/ryzen\s*\d+/g, '')
      .replace(/core\s*ultra\s*\d+/g, '')
      .replace(/core\s*i\d-?/g, '')
      .replace(/\(\d+\s*gb[^)]*\)/g, '');
    const m = cleaned.match(/\b[ab]?(\d{3,5})[a-z]*\b/);
    return m ? parseInt(m[1], 10) : 0;
  };

  // Orders variants cleanly within the same model number (e.g., X3D > XT > X > base; Ti SUPER > Ti > SUPER > base)
  const extractVariantRank = (type, name) => {
    const n = String(name || '').toLowerCase();
    if (type === 'cpu') {
      if (/\d+x3d\b/.test(n)) return 8;
      if (/\d+ks\b/.test(n)) return 7;
      if (/\d+xt\b/.test(n)) return 6;
      if (/\d+[xk]\b/.test(n)) return 5;
      if (/\d+kf\b/.test(n)) return 4;
      if (/\d+gt\b/.test(n)) return 2;
      if (/\d+g\b/.test(n)) return 1;
      if (/\d+f\b/.test(n)) return 0;
      return 3; // standard non-X / non-K
    }
    if (type === 'gpu') {
      if (/\bxtx\b/.test(n)) return 7;
      if (/\bti\s+super\b/.test(n)) return 6;
      if (/\bti\b/.test(n)) return 5;
      if (/\bsuper\b/.test(n)) return 4;
      if (/\bxt\b/.test(n)) return 3;
      if (/\bgre\b/.test(n)) return 2;
      return 1;
    }
    return 0;
  };

  const extractVram = (name) => {
    const m = String(name || '').match(/\((\d+)\s*gb/i);
    return m ? parseInt(m[1], 10) : 0;
  };

  // Deduplicate by part_id and normalize rows
  const seen = {};
  rawRows.forEach(r => {
    const id = String(r[0] || '').trim();
    const name = String(r[2] || '').trim();
    if (!id || !name || seen[id]) return;
    seen[id] = true;

    const type = detectType(id, r[1], name);
    const basePrice = BASELINE_NEW_PRICES[id] || Number(r[6]) || Number(r[3]) || 0;
    cleanRows.push({
      id,
      type,
      name,
      l1: r[3],
      l2: r[4],
      l3: r[5],
      updated: r[7],
      catRank: catOrder[type] || 9,
      brandRank: detectBrandRank(type, name),
      familyRank: detectFamilyRank(type, name),
      modelNum: extractModelNum(name),
      variantRank: extractVariantRank(type, name),
      vram: extractVram(name),
      basePrice
    });
  });

  // Sort: Category -> Brand -> Series/Family -> Model Number -> Variant -> VRAM
  cleanRows.sort((a, b) => {
    if (a.catRank !== b.catRank) return a.catRank - b.catRank;
    if (a.brandRank !== b.brandRank) return a.brandRank - b.brandRank;
    if (a.familyRank !== b.familyRank) return a.familyRank - b.familyRank;
    if (a.type === 'gpu' || a.type === 'cpu') {
      if (b.modelNum !== a.modelNum) return b.modelNum - a.modelNum;
      if (b.variantRank !== a.variantRank) return b.variantRank - a.variantRank;
      if (b.vram !== a.vram) return b.vram - a.vram;
    } else {
      if (a.basePrice !== b.basePrice) return a.basePrice - b.basePrice;
    }
    return a.name.localeCompare(b.name);
  });

  // Clear old data region and write sorted rows + fresh Column G formulas
  if (lastRow > 1) {
    sheet.getRange(2, 1, lastRow - 1, Math.max(8, sheet.getLastColumn())).clearContent().setBackground(null);
  }

  const outValues = [];
  const outFormulas = [];
  const rowColors = [];

  cleanRows.forEach((item, idx) => {
    const rowNum = idx + 2;
    outValues.push([item.id, item.type, item.name, item.l1, item.l2, item.l3, '', item.updated]);
    outFormulas.push([`=IF(COUNT(D${rowNum}:F${rowNum})>0,ROUND(AVERAGE(D${rowNum}:F${rowNum}),0),"")`]);

    // Soft color-coding by category & brand for easy visual scanning
    let bg = '#ffffff';
    if (item.type === 'gpu') {
      bg = item.brandRank === 1 ? '#eef7ee' : (item.brandRank === 2 ? '#fdf0f0' : '#edf4fc');
    } else if (item.type === 'cpu') {
      bg = item.brandRank === 1 ? '#fff3ec' : '#eef5ff';
    } else {
      bg = idx % 2 === 0 ? '#f7f8fa' : '#ffffff';
    }
    rowColors.push([bg, bg, bg, bg, bg, bg, bg, bg]);
  });

  if (outValues.length > 0) {
    const dataRange = sheet.getRange(2, 1, outValues.length, 8);
    dataRange.setValues(outValues);
    sheet.getRange(2, 7, outFormulas.length, 1).setFormulas(outFormulas);
    dataRange.setBackgrounds(rowColors);
    sheet.getRange(2, 4, outValues.length, 4).setNumberFormat('$#,##0');
  }

  // Format header row & freeze it
  sheet.setFrozenRows(1);
  sheet.getRange(1, 1, 1, 8)
    .setBackground('#14161a')
    .setFontColor('#ffffff')
    .setFontWeight('bold');
  sheet.autoResizeColumns(1, 8);

  SpreadsheetApp.flush();
  try {
    ss.toast(`Organized & color-coded ${outValues.length} parts by Category and Brand!`, 'Str1kers Prices', 6);
  } catch (_) {}
}

/**
 * Prompts for and saves your Serper.dev API key securely in Script Properties.
 */
function promptForApiKey() {
  const ui = SpreadsheetApp.getUi();
  const res = ui.prompt(
    'Set Serper.dev API Key',
    'Paste your free Serper.dev API key (from https://serper.dev/api-key):',
    ui.ButtonSet.OK_CANCEL
  );
  if (res.getSelectedButton() === ui.Button.OK) {
    const key = res.getResponseText().trim();
    if (key) {
      PropertiesService.getScriptProperties().setProperty('SERPER_API_KEY', key);
      SpreadsheetApp.getActiveSpreadsheet().toast('Serper API key saved!', 'Str1kers Prices', 5);
    }
  }
}

/**
 * Retrieves the saved Serper.dev API key from Script Properties or fallback constant.
 */
function getApiKey() {
  const saved = PropertiesService.getScriptProperties().getProperty('SERPER_API_KEY');
  return (saved && saved.trim()) ? saved.trim() : FALLBACK_SERPER_API_KEY.trim();
}

/**
 * Repairs any broken #ERROR! formulas in Column G and clears stray CSV fragments in Columns I-J.
 */
function repairAvgFormulas() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const sheet = ss.getSheets()[0];
  const lastRow = sheet.getLastRow();
  if (lastRow < 2) return;

  const numRows = lastRow - 1;
  const formulas = [];
  for (let r = 2; r <= lastRow; r++) {
    formulas.push([`=IF(COUNT(D${r}:F${r})>0,ROUND(AVERAGE(D${r}:F${r}),0),"")`]);
  }
  sheet.getRange(2, 7, numRows, 1).setFormulas(formulas);

  // Clear any stray split-formula fragments in Columns I-J
  if (sheet.getLastColumn() >= 9) {
    sheet.getRange(2, 9, numRows, 2).clearContent();
  }
  SpreadsheetApp.flush();
}

/**
 * Resets all recognized parts in the Sheet to clean Dec 2026 baseline NEW retail prices
 * and repairs Column G formulas.
 */
function resetToBaselinePrices() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const sheet = ss.getSheets()[0];
  const lastRow = sheet.getLastRow();
  if (lastRow < 2) return;

  const ids = sheet.getRange(2, 1, lastRow - 1, 1).getValues();
  const nowStamp = Utilities.formatDate(new Date(), Session.getScriptTimeZone(), 'yyyy-MM-dd HH:mm');
  let resetCount = 0;

  for (let i = 0; i < ids.length; i++) {
    const rowNum = i + 2;
    const partId = String(ids[i][0] || '').trim();
    const base = BASELINE_NEW_PRICES[partId];
    if (base) {
      sheet.getRange(rowNum, 4, 1, 3).setValues([[base, '', '']]);
      sheet.getRange(rowNum, 7).setFormula(`=IF(COUNT(D${rowNum}:F${rowNum})>0,ROUND(AVERAGE(D${rowNum}:F${rowNum}),0),"")`);
      sheet.getRange(rowNum, 8).setValue('Baseline ' + nowStamp);
      resetCount++;
    }
  }

  repairAvgFormulas();
  try {
    ss.toast(`Reset ${resetCount} parts to clean baseline NEW prices.`, 'Str1kers Prices', 6);
  } catch (_) {}
}

/**
 * Appends any missing Motherboard, RAM, SSD, Cooler, Case, and PSU rows to your existing Sheet
 * with baseline prices and working AVERAGE formulas (no need to re-publish your Sheet!).
 */
function appendSupportingPartsRows() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const sheet = ss.getSheets()[0];
  const lastRow = sheet.getLastRow();
  const existingIds = {};

  if (lastRow >= 2) {
    const colA = sheet.getRange(2, 1, lastRow - 1, 1).getValues();
    colA.forEach(r => {
      const id = String(r[0] || '').trim();
      if (id) existingIds[id] = true;
    });
  }

  const nowStamp = Utilities.formatDate(new Date(), Session.getScriptTimeZone(), 'yyyy-MM-dd HH:mm');
  let nextRow = Math.max(2, lastRow + 1);
  let added = 0;

  SUPPORTING_PARTS_CATALOG.forEach(sp => {
    if (existingIds[sp.id]) return;
    const basePrice = BASELINE_NEW_PRICES[sp.id] || '';
    sheet.getRange(nextRow, 1, 1, 8).setValues([[
      sp.id,
      sp.type,
      sp.name,
      basePrice,
      '',
      '',
      `=IF(COUNT(D${nextRow}:F${nextRow})>0,ROUND(AVERAGE(D${nextRow}:F${nextRow}),0),"")`,
      'Baseline ' + nowStamp
    ]]);
    nextRow++;
    added++;
  });

  SpreadsheetApp.flush();
  try {
    ss.toast(
      added > 0
        ? `Added ${added} supporting part rows (Mobo/RAM/SSD/Cooler/Case/PSU)! Now run "2. Update All New Prices Now".`
        : 'All 28 supporting parts are already in your Sheet!',
      'Str1kers Prices',
      7
    );
  } catch (_) {}
}

/**
 * Appends any missing CPU/GPU options from the current index.html catalog to the existing Sheet.
 */
function appendWebsiteCpuGpuRows() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const sheet = ss.getSheets()[0];
  const lastRow = sheet.getLastRow();
  const existingIds = new Set();

  if (lastRow >= 2) {
    const colA = sheet.getRange(2, 1, lastRow - 1, 1).getValues();
    colA.forEach(r => {
      const id = String(r[0] || '').trim();
      if (id) existingIds.add(id);
    });
  }

  const nowStamp = Utilities.formatDate(new Date(), Session.getScriptTimeZone(), 'yyyy-MM-dd HH:mm');
  let nextRow = Math.max(2, lastRow + 1);
  let added = 0;

  WEBSITE_CPU_GPU_CATALOG.forEach(part => {
    if (existingIds.has(part.id)) return;
    const basePrice = BASELINE_NEW_PRICES[part.id] || '';
    sheet.getRange(nextRow, 1, 1, 8).setValues([[
      part.id,
      part.type,
      part.name,
      basePrice,
      '',
      '',
      `=IF(COUNT(D${nextRow}:F${nextRow})>0,ROUND(AVERAGE(D${nextRow}:F${nextRow}),0),"")`,
      'Baseline ' + nowStamp
    ]]);
    existingIds.add(part.id);
    nextRow++;
    added++;
  });

  SpreadsheetApp.flush();
  try {
    ss.toast(
      added > 0
        ? `Added ${added} website CPU/GPU rows. Now run "2. Update All New Prices Now".`
        : 'All website CPU/GPU rows are already in your Sheet!',
      'Str1kers Prices',
      7
    );
  } catch (_) {}
}

/**
 * Main updater: iterates through every CPU/GPU/Supporting Part row in the active sheet,
 * fetches strictly verified brand-new US retail prices, and updates listing_1..listing_3.
 * If fewer than 2 clean brand-new listings pass all filters, the existing price is preserved.
 */
function updateAllPartPrices() {
  const apiKey = getApiKey();
  if (!apiKey) {
    throw new Error('Missing Serper API key. Use "Str1kers Prices -> 1. Set Serper API Key" first.');
  }

  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const sheet = ss.getSheets()[0];
  const lastRow = sheet.getLastRow();
  if (lastRow < 2) return;

  repairAvgFormulas();

  const data = sheet.getRange(2, 1, lastRow - 1, 7).getValues();
  const nowStamp = Utilities.formatDate(new Date(), Session.getScriptTimeZone(), 'yyyy-MM-dd HH:mm');
  const startTime = Date.now();

  let updatedRows = 0;
  let keptRows = 0;
  let stoppedEarly = false;

  for (let i = 0; i < data.length; i++) {
    if (Date.now() - startTime > MAX_RUN_MS) {
      stoppedEarly = true;
      Logger.log(`Reached safe execution time limit at row ${i + 2}; stopping gracefully.`);
      break;
    }

    const rowNum = i + 2;
    const partId = String(data[i][0] || '').trim();
    const partType = String(data[i][1] || '').trim().toLowerCase();
    const partName = String(data[i][2] || '').trim();

    if (!partId || !partName) continue;

    try {
      const prices = fetchNewRetailPrices(partId, partName, partType, apiKey);

      // Require at least 2 verified brand-new trusted-retailer listings before overwriting
      if (prices.length >= 2) {
        const picks = pickThreeRepresentativePrices(prices);
        sheet.getRange(rowNum, 4, 1, 3).setValues([[
          picks[0] || '',
          picks[1] || '',
          picks[2] || ''
        ]]);
        sheet.getRange(rowNum, 7).setFormula(`=IF(COUNT(D${rowNum}:F${rowNum})>0,ROUND(AVERAGE(D${rowNum}:F${rowNum}),0),"")`);
        sheet.getRange(rowNum, 8).setValue(nowStamp);
        updatedRows++;
      } else {
        keptRows++;
      }
    } catch (err) {
      Logger.log(`Row ${rowNum} (${partName}) error: ${err.message}`);
      keptRows++;
    }

    Utilities.sleep(REQUEST_DELAY_MS);
  }

  SpreadsheetApp.flush();
  Logger.log(`Str1kers Price Sync Complete: ${updatedRows} updated, ${keptRows} kept existing prices.`);

  try {
    ss.toast(
      stoppedEarly
        ? `Updated ${updatedRows} parts before 5-min safety limit (${keptRows} kept existing).`
        : `Updated ${updatedRows} parts with verified NEW prices (${keptRows} kept existing).`,
      'Str1kers Prices',
      8
    );
  } catch (_) {}
}

/**
 * Queries Serper.dev Google Shopping API for brand-new US retail listings
 * matching the exact hardware model or supporting part tier from trusted US retailers only.
 */
function fetchNewRetailPrices(partId, partName, partType, apiKey) {
  const supportDef = SUPPORTING_PARTS_MAP[partId];
  const query = supportDef ? supportDef.query : buildCleanShoppingQuery(partName, partType);
  if (!query) return [];

  const options = {
    method: 'post',
    contentType: 'application/json',
    headers: { 'X-API-KEY': apiKey },
    payload: JSON.stringify({
      q: query,
      gl: 'us',
      hl: 'en',
      num: 20
    }),
    muteHttpExceptions: true
  };

  const response = UrlFetchApp.fetch('https://google.serper.dev/shopping', options);
  if (response.getResponseCode() !== 200) {
    throw new Error(`HTTP ${response.getResponseCode()}`);
  }

  const json = JSON.parse(response.getContentText());
  const items = Array.isArray(json.shopping) ? json.shopping : [];
  if (items.length === 0) return [];

  const isCpuOrGpu = partType === 'cpu' || partType === 'gpu';
  const strictFlags = isCpuOrGpu ? extractStrictModelCheck(partName, partType) : null;
  const band = getPriceBand(partId, partType);
  const trustedPrices = [];

  for (let i = 0; i < items.length; i++) {
    const item = items[i];
    const title = String(item.title || '');
    const source = String(item.source || '');
    const secondHand = String(item.secondHandCondition || '');
    const price = parsePriceNumber(item.price);

    // 1. Reject missing or out-of-band prices
    if (!Number.isFinite(price) || price < band.min || price > band.max) continue;

    // 2. Reject used / second-hand / refurbished / prebuilt / bundle items
    if (secondHand.trim().length > 0) continue;
    if (EXCLUDE_COMMON_REGEX.test(title)) continue;
    if (isCpuOrGpu && EXCLUDE_CPU_GPU_EXTRAS_REGEX.test(title)) continue;
    if (supportDef && supportDef.extraExclude && supportDef.extraExclude.test(title)) continue;
    if (EXCLUDE_SOURCE_REGEX.test(source)) continue;

    // 3. Require major trusted US retailer only
    if (!TRUSTED_RETAILER_REGEX.test(source)) continue;

    // 4. Require exact model / tier match
    if (isCpuOrGpu) {
      if (!matchesStrictModel(title, strictFlags)) continue;
    } else if (supportDef && supportDef.require) {
      if (!supportDef.require.test(title)) continue;
    }

    trustedPrices.push(Math.round(price));
  }

  if (trustedPrices.length < 2) return [];

  // Tight median band (80% to 125% of median) to strip single outliers
  trustedPrices.sort((a, b) => a - b);
  const median = trustedPrices[Math.floor(trustedPrices.length / 2)];
  const filtered = trustedPrices.filter(p => p >= median * 0.80 && p <= median * 1.25);

  return filtered.length >= 2 ? filtered : trustedPrices;
}

/**
 * Returns a realistic [min, max] NEW retail sanity band for each part
 * anchored around its baseline price (prevents prebuilt PCs & accessories).
 */
function getPriceBand(partId, partType) {
  const base = BASELINE_NEW_PRICES[partId];
  if (base) {
    const floor = partType === 'gpu' ? 105 : (partType === 'cpu' ? 50 : 15);
    return {
      min: Math.max(floor, Math.round(base * 0.62)),
      max: Math.round(base * 1.45)
    };
  }
  return partType === 'cpu'
    ? { min: 55, max: 850 }
    : (partType === 'gpu' ? { min: 110, max: 4800 } : { min: 15, max: 400 });
}

/**
 * Parses price strings like "$849.99" or "$1,499.00" into a number.
 */
function parsePriceNumber(raw) {
  const match = String(raw || '').replace(/,/g, '').match(/(\d+(?:\.\d{1,2})?)/);
  return match ? parseFloat(match[1]) : NaN;
}

/**
 * Builds a clean Google Shopping query targeting standalone brand-new hardware.
 */
function buildCleanShoppingQuery(partName, partType) {
  let cleaned = String(partName || '')
    .replace(/\((Laptop|Desktop|Integrated)\)/gi, '')
    .replace(/\(\d+GB(\s+Shared)?\)/gi, '')
    .replace(/\s+/g, ' ')
    .trim();

  // Keep VRAM size for GPUs that ship in both 8GB and 16GB (or split-VRAM) versions
  const vramMatch = String(partName || '').match(/\((\d+GB)\)/i);
  if (partType === 'gpu' && vramMatch && /(5060\s*ti|4060\s*ti|9060\s*xt|a770|3080|3060|3050)/i.test(partName)) {
    cleaned += ' ' + vramMatch[1];
  }

  const suffix = partType === 'gpu' ? 'graphics card' : (partType === 'cpu' ? 'processor' : '');
  return `${cleaned} ${suffix}`.trim();
}

/**
 * Extracts exact brand, model token, VRAM, and variant flags to prevent cross-model contamination.
 */
function extractStrictModelCheck(partName, partType) {
  const lower = String(partName || '').toLowerCase();

  // Extract core model number (e.g. "5070", "9070", "9600x", "7800x3d", "14600k", "285k", "b580")
  const tokens = lower.match(/\b([a-z]?\d{3,5}[a-z]{0,3})\b/g) || [];
  const coreModel = tokens.find(t => !/^(4gb|6gb|8gb|10gb|12gb|16gb|20gb|24gb|32gb)$/.test(t)) || '';

  // Required brand keyword
  let brandKeyword = '';
  if (lower.includes('ryzen')) brandKeyword = 'ryzen';
  else if (lower.includes('radeon')) brandKeyword = 'radeon';
  else if (lower.includes('rtx')) brandKeyword = 'rtx';
  else if (lower.includes('gtx')) brandKeyword = 'gtx';
  else if (lower.includes('arc')) brandKeyword = 'arc';
  else if (lower.includes('intel')) brandKeyword = 'intel';

  // Exact VRAM check for split-VRAM GPUs (6GB / 8GB / 10GB / 12GB / 16GB)
  const vramMatch = lower.match(/\((6gb|8gb|10gb|12gb|16gb)\)/);
  const requiredVram = (partType === 'gpu' && vramMatch && /(5060\s*ti|4060\s*ti|9060\s*xt|a770|3080|3060|3050)/.test(lower))
    ? vramMatch[1]
    : '';

  return {
    coreModel,
    brandKeyword,
    requiredVram,
    wantsTi: /\bti\b/.test(lower),
    wantsSuper: /\bsuper\b/.test(lower),
    wantsXt: /\bxt\b/.test(lower),
    wantsXtx: /\bxtx\b/.test(lower),
    wantsGre: /\bgre\b/.test(lower),
    wantsX3d: /x3d\b/.test(lower)
  };
}

/**
 * Verifies a Google Shopping listing title matches the exact hardware model and variant.
 */
function matchesStrictModel(title, flags) {
  const lower = String(title || '').toLowerCase();

  if (flags.brandKeyword && !lower.includes(flags.brandKeyword)) return false;

  if (flags.coreModel) {
    // Word-boundary match so "5700x" never matches "5700x3d" and "7600" never matches "7600x"
    const modelRe = new RegExp(`\\b${flags.coreModel}\\b`, 'i');
    if (!modelRe.test(lower)) return false;
  }

  if (flags.requiredVram) {
    const vramRe = new RegExp(`\\b${flags.requiredVram.replace('gb', '\\s*gb')}\\b`, 'i');
    if (!vramRe.test(lower)) return false;
  }

  if (!flags.wantsTi && /\bti\b/.test(lower)) return false;
  if (!flags.wantsSuper && /\bsuper\b/.test(lower)) return false;
  if (!flags.wantsXt && /\bxt\b/.test(lower)) return false;
  if (!flags.wantsXtx && /\bxtx\b/.test(lower)) return false;
  if (!flags.wantsGre && /\bgre\b/.test(lower)) return false;
  if (!flags.wantsX3d && /x3d\b/.test(lower)) return false;

  return true;
}

/**
 * Picks up to 3 representative prices (25th percentile, median, 75th percentile)
 * so a single high or low listing never skews the average.
 */
function pickThreeRepresentativePrices(sortedPrices) {
  if (sortedPrices.length <= 3) return sortedPrices;
  const p25 = sortedPrices[Math.floor(sortedPrices.length * 0.25)];
  const p50 = sortedPrices[Math.floor(sortedPrices.length * 0.50)];
  const p75 = sortedPrices[Math.floor(sortedPrices.length * 0.75)];
  return [p25, p50, p75];
}

/**
 * Installs a weekly automatic trigger (Mondays at 6:00 AM) — stretches 2,500 free queries ~10 months.
 */
function installWeeklyTrigger() {
  removeAutoTriggers(true);
  ScriptApp.newTrigger('updateAllPartPrices')
    .timeBased()
    .onWeekDay(ScriptApp.WeekDay.MONDAY)
    .atHour(6)
    .create();

  try {
    SpreadsheetApp.getUi().alert('Weekly auto-update enabled! Your sheet will refresh brand-new prices every Monday around 6:00 AM.');
  } catch (_) {}
}

/**
 * Installs a daily automatic trigger at 6:00 AM local time.
 */
function installDailyTrigger() {
  removeAutoTriggers(true);
  ScriptApp.newTrigger('updateAllPartPrices')
    .timeBased()
    .everyDays(1)
    .atHour(6)
    .create();

  try {
    SpreadsheetApp.getUi().alert('Daily auto-update enabled! Your sheet will refresh brand-new prices every morning around 6:00 AM.');
  } catch (_) {}
}

/**
 * Removes any existing automatic update triggers.
 */
function removeAutoTriggers(silent) {
  const triggers = ScriptApp.getProjectTriggers();
  triggers.forEach(t => {
    if (t.getHandlerFunction() === 'updateAllPartPrices') {
      ScriptApp.deleteTrigger(t);
    }
  });
  if (!silent) {
    try {
      SpreadsheetApp.getUi().alert('Auto-update disabled.');
    } catch (_) {}
  }
}