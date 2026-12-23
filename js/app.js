    (function () {
      "use strict";

      const FIREBASE_CONFIG = {
        apiKey: "AIzaSyB8px5eR1WURidLTuf5bczjSqA5Rj7_z48",
        authDomain: "str1kers-bm.firebaseapp.com",
        projectId: "str1kers-bm",
        appId: "1:1080590746348:web:0d20e56fb8ee6f24405bc9"
      };
      const firebaseReady = Object.values(FIREBASE_CONFIG).every(Boolean) && FIREBASE_CONFIG.apiKey !== 'YOUR_API_KEY';
      const firebaseModules = {};
      let firebaseAuth = null;
      let firestore = null;
      let cloudUser = null;
      let savedPcsUnsubscribe = null;
      let savedPcsWriteQueue = Promise.resolve();
      let cloudSavedPcsReady = false;

      /* =====================================================================
         1. CORE HARDWARE, GAME & CONSOLE DATABASES
      ===================================================================== */
      const CPUS = [
        { id: 'r3-4100', name: 'AMD Ryzen 3 4100', vendor: 'AMD', socket: 'AM4', cores: 4, score: 68, tdp: 65, price: 65 },
        { id: 'r5-2600x', name: 'AMD Ryzen 5 2600X', vendor: 'AMD', socket: 'AM4', cores: 6, score: 78, tdp: 95, price: 75 },
        { id: 'r5-3600', name: 'AMD Ryzen 5 3600', vendor: 'AMD', socket: 'AM4', cores: 6, score: 94, tdp: 65, price: 85 },
        { id: 'r5-5500', name: 'AMD Ryzen 5 5500', vendor: 'AMD', socket: 'AM4', cores: 6, score: 108, tdp: 65, price: 85 },
        { id: 'r5-5600', name: 'AMD Ryzen 5 5600', vendor: 'AMD', socket: 'AM4', cores: 6, score: 122, tdp: 65, price: 115 },
        { id: 'r5-5600x', name: 'AMD Ryzen 5 5600X', vendor: 'AMD', socket: 'AM4', cores: 6, score: 126, tdp: 65, price: 135 },
        { id: 'r7-5700x', name: 'AMD Ryzen 7 5700X', vendor: 'AMD', socket: 'AM4', cores: 8, score: 132, tdp: 65, price: 155 },
        { id: 'r7-5800x', name: 'AMD Ryzen 7 5800X', vendor: 'AMD', socket: 'AM4', cores: 8, score: 136, tdp: 105, price: 169 },
        { id: 'r7-5700x3d', name: 'AMD Ryzen 7 5700X3D', vendor: 'AMD', socket: 'AM4', cores: 8, score: 158, tdp: 105, price: 210 },
        { id: 'r7-5800x3d', name: 'AMD Ryzen 7 5800X3D', vendor: 'AMD', socket: 'AM4', cores: 8, score: 165, tdp: 105, price: 329 },
        { id: 'r5-7500f', name: 'AMD Ryzen 5 7500F', vendor: 'AMD', socket: 'AM5', cores: 6, score: 154, tdp: 65, price: 165 },
        { id: 'r5-7600', name: 'AMD Ryzen 5 7600', vendor: 'AMD', socket: 'AM5', cores: 6, score: 160, tdp: 65, price: 185 },
        { id: 'r5-7600x', name: 'AMD Ryzen 5 7600X', vendor: 'AMD', socket: 'AM5', cores: 6, score: 166, tdp: 105, price: 199 },
        { id: 'r5-9600x', name: 'AMD Ryzen 5 9600X', vendor: 'AMD', socket: 'AM5', cores: 6, score: 178, tdp: 65, price: 230 },
        { id: 'r7-7700x', name: 'AMD Ryzen 7 7700X', vendor: 'AMD', socket: 'AM5', cores: 8, score: 172, tdp: 105, price: 270 },
        { id: 'r7-9700x', name: 'AMD Ryzen 7 9700X', vendor: 'AMD', socket: 'AM5', cores: 8, score: 186, tdp: 65, price: 315 },
        { id: 'r7-7800x3d', name: 'AMD Ryzen 7 7800X3D', vendor: 'AMD', socket: 'AM5', cores: 8, score: 205, tdp: 120, price: 390 },
        { id: 'r7-9800x3d', name: 'AMD Ryzen 7 9800X3D', vendor: 'AMD', socket: 'AM5', cores: 8, score: 224, tdp: 120, price: 475 },
        { id: 'r9-9950x3d', name: 'AMD Ryzen 9 9950X3D', vendor: 'AMD', socket: 'AM5', cores: 16, score: 232, tdp: 170, price: 699 },
        { id: 'i3-12100f', name: 'Intel Core i3-12100F', vendor: 'Intel', socket: 'LGA1700', cores: 4, score: 104, tdp: 58, price: 80 },
        { id: 'i5-12400f', name: 'Intel Core i5-12400F', vendor: 'Intel', socket: 'LGA1700', cores: 6, score: 128, tdp: 65, price: 115 },
        { id: 'i5-13400f', name: 'Intel Core i5-13400F', vendor: 'Intel', socket: 'LGA1700', cores: 10, score: 140, tdp: 65, price: 155 },
        { id: 'i5-14400f', name: 'Intel Core i5-14400F', vendor: 'Intel', socket: 'LGA1700', cores: 10, score: 146, tdp: 65, price: 165 },
        { id: 'i5-13600kf', name: 'Intel Core i5-13600KF', vendor: 'Intel', socket: 'LGA1700', cores: 14, score: 168, tdp: 125, price: 215 },
        { id: 'i5-14600k', name: 'Intel Core i5-14600K', vendor: 'Intel', socket: 'LGA1700', cores: 14, score: 176, tdp: 125, price: 245 },
        { id: 'i7-14700k', name: 'Intel Core i7-14700K', vendor: 'Intel', socket: 'LGA1700', cores: 20, score: 194, tdp: 125, price: 345 },
        { id: 'i9-14900k', name: 'Intel Core i9-14900K', vendor: 'Intel', socket: 'LGA1700', cores: 24, score: 204, tdp: 125, price: 465 },
        { id: 'u5-245k', name: 'Intel Core Ultra 5 245K', vendor: 'Intel', socket: 'LGA1851', cores: 14, score: 170, tdp: 125, price: 295 },
        { id: 'u7-265k', name: 'Intel Core Ultra 7 265K', vendor: 'Intel', socket: 'LGA1851', cores: 20, score: 184, tdp: 125, price: 375 },
        { id: 'u9-285k', name: 'Intel Core Ultra 9 285K', vendor: 'Intel', socket: 'LGA1851', cores: 24, score: 196, tdp: 125, price: 589 }
      ];

      const GPUS = [
        { id: 'rx-5500xt', name: 'AMD Radeon RX 5500 XT (8GB)', vendor: 'AMD', vram: 8, score: 54, tdp: 130, price: 149, rtTier: 0 },
        { id: 'rx-580', name: 'AMD Radeon RX 580 (8GB)', vendor: 'AMD', vram: 8, score: 52, tdp: 185, price: 119, rtTier: 0 },
        { id: 'gtx-1060', name: 'NVIDIA GeForce GTX 1060 (6GB)', vendor: 'NVIDIA', vram: 6, score: 50, tdp: 120, price: 115, rtTier: 0 },
        { id: 'gtx-1650', name: 'NVIDIA GeForce GTX 1650 (4GB)', vendor: 'NVIDIA', vram: 4, score: 38, tdp: 75, price: 139, rtTier: 0 },
        { id: 'rx-6400', name: 'AMD Radeon RX 6400 (4GB)', vendor: 'AMD', vram: 4, score: 42, tdp: 53, price: 149, rtTier: 1 },
        { id: 'rx-6600', name: 'AMD Radeon RX 6600 (8GB)', vendor: 'AMD', vram: 8, score: 88, tdp: 132, price: 269, rtTier: 1 },
        { id: 'rx-6650xt', name: 'AMD Radeon RX 6650 XT (8GB)', vendor: 'AMD', vram: 8, score: 102, tdp: 180, price: 319, rtTier: 1 },
        { id: 'rx-7600', name: 'AMD Radeon RX 7600 (8GB)', vendor: 'AMD', vram: 8, score: 108, tdp: 165, price: 419, rtTier: 1 },
        { id: 'rx-6700xt', name: 'AMD Radeon RX 6700 XT (12GB)', vendor: 'AMD', vram: 12, score: 124, tdp: 230, price: 449, rtTier: 1 },
        { id: 'rx-7700xt', name: 'AMD Radeon RX 7700 XT (12GB)', vendor: 'AMD', vram: 12, score: 148, tdp: 245, price: 529, rtTier: 1 },
        { id: 'rx-7800xt', name: 'AMD Radeon RX 7800 XT (16GB)', vendor: 'AMD', vram: 16, score: 176, tdp: 263, price: 649, rtTier: 1 },
        { id: 'rx-9060xt-16', name: 'AMD Radeon RX 9060 XT (16GB)', vendor: 'AMD', vram: 16, score: 162, tdp: 160, price: 699, rtTier: 2 },
        { id: 'rx-9070', name: 'AMD Radeon RX 9070 (16GB)', vendor: 'AMD', vram: 16, score: 212, tdp: 220, price: 880, rtTier: 2 },
        { id: 'rx-9070xt', name: 'AMD Radeon RX 9070 XT (16GB)', vendor: 'AMD', vram: 16, score: 246, tdp: 304, price: 1060, rtTier: 2 },
        { id: 'rx-7900xt', name: 'AMD Radeon RX 7900 XT (20GB)', vendor: 'AMD', vram: 20, score: 224, tdp: 315, price: 1099, rtTier: 1 },
        { id: 'rx-7900xtx', name: 'AMD Radeon RX 7900 XTX (24GB)', vendor: 'AMD', vram: 24, score: 262, tdp: 355, price: 1399, rtTier: 1 },
        { id: 'arc-a380', name: 'Intel Arc A380 (6GB)', vendor: 'Intel', vram: 6, score: 40, tdp: 75, price: 139, rtTier: 1 },
        { id: 'arc-b570', name: 'Intel Arc B570 (10GB)', vendor: 'Intel', vram: 10, score: 106, tdp: 150, price: 290, rtTier: 2 },
        { id: 'arc-b580', name: 'Intel Arc B580 (12GB)', vendor: 'Intel', vram: 12, score: 122, tdp: 190, price: 379, rtTier: 2 },
        { id: 'rtx-2060', name: 'NVIDIA GeForce RTX 2060 (6GB)', vendor: 'NVIDIA', vram: 6, score: 82, tdp: 160, price: 219, rtTier: 1 },
        { id: 'rtx-2070s', name: 'NVIDIA GeForce RTX 2070 SUPER (8GB)', vendor: 'NVIDIA', vram: 8, score: 108, tdp: 215, price: 245, rtTier: 1 },
        { id: 'rtx-2080ti', name: 'NVIDIA GeForce RTX 2080 Ti (11GB)', vendor: 'NVIDIA', vram: 11, score: 146, tdp: 250, price: 399, rtTier: 1 },
        { id: 'rtx-3050-8', name: 'NVIDIA GeForce RTX 3050 (8GB)', vendor: 'NVIDIA', vram: 8, score: 66, tdp: 130, price: 229, rtTier: 1 },
        { id: 'rtx-3060-12', name: 'NVIDIA GeForce RTX 3060 (12GB)', vendor: 'NVIDIA', vram: 12, score: 96, tdp: 170, price: 399, rtTier: 1 },
        { id: 'rtx-3060ti', name: 'NVIDIA GeForce RTX 3060 Ti (8GB)', vendor: 'NVIDIA', vram: 8, score: 126, tdp: 200, price: 499, rtTier: 1 },
        { id: 'rtx-3070', name: 'NVIDIA GeForce RTX 3070 (8GB)', vendor: 'NVIDIA', vram: 8, score: 140, tdp: 220, price: 579, rtTier: 1 },
        { id: 'rtx-3080', name: 'NVIDIA GeForce RTX 3080 (10GB)', vendor: 'NVIDIA', vram: 10, score: 198, tdp: 320, price: 699, rtTier: 1 },
        { id: 'rtx-4060', name: 'NVIDIA GeForce RTX 4060 (8GB)', vendor: 'NVIDIA', vram: 8, score: 112, tdp: 115, price: 460, rtTier: 2 },
        { id: 'rtx-4060ti-8', name: 'NVIDIA GeForce RTX 4060 Ti (8GB)', vendor: 'NVIDIA', vram: 8, score: 142, tdp: 160, price: 549, rtTier: 2 },
        { id: 'rtx-4070', name: 'NVIDIA GeForce RTX 4070 (12GB)', vendor: 'NVIDIA', vram: 12, score: 184, tdp: 200, price: 799, rtTier: 2 },
        { id: 'rtx-4070s', name: 'NVIDIA GeForce RTX 4070 SUPER (12GB)', vendor: 'NVIDIA', vram: 12, score: 214, tdp: 220, price: 899, rtTier: 2 },
        { id: 'rtx-4070ti-s', name: 'NVIDIA GeForce RTX 4070 Ti SUPER (16GB)', vendor: 'NVIDIA', vram: 16, score: 238, tdp: 285, price: 1049, rtTier: 2 },
        { id: 'rtx-4080s', name: 'NVIDIA GeForce RTX 4080 SUPER (16GB)', vendor: 'NVIDIA', vram: 16, score: 278, tdp: 320, price: 1750, rtTier: 2 },
        { id: 'rtx-4090', name: 'NVIDIA GeForce RTX 4090 (24GB)', vendor: 'NVIDIA', vram: 24, score: 345, tdp: 450, price: 3499, rtTier: 2 },
        { id: 'rtx-5060', name: 'NVIDIA GeForce RTX 5060 (8GB)', vendor: 'NVIDIA', vram: 8, score: 138, tdp: 145, price: 525, rtTier: 2 },
        { id: 'rtx-5060ti-16', name: 'NVIDIA GeForce RTX 5060 Ti (16GB)', vendor: 'NVIDIA', vram: 16, score: 170, tdp: 180, price: 799, rtTier: 2 },
        { id: 'rtx-5070', name: 'NVIDIA GeForce RTX 5070 (12GB)', vendor: 'NVIDIA', vram: 12, score: 228, tdp: 250, price: 850, rtTier: 2 },
        { id: 'rtx-5070ti', name: 'NVIDIA GeForce RTX 5070 Ti (16GB)', vendor: 'NVIDIA', vram: 16, score: 268, tdp: 300, price: 1499, rtTier: 2 },
        { id: 'rtx-5080', name: 'NVIDIA GeForce RTX 5080 (16GB)', vendor: 'NVIDIA', vram: 16, score: 315, tdp: 360, price: 1999, rtTier: 2 },
        { id: 'rtx-5090', name: 'NVIDIA GeForce RTX 5090 (32GB)', vendor: 'NVIDIA', vram: 32, score: 398, tdp: 575, price: 4299, rtTier: 2 }
      ];

      const CONSOLE_PRESETS = [
        { id: 'ps5-pro', name: 'PlayStation 5 Pro', cpuId: 'r5-5500', gpuId: 'rx-7800xt', ram: 16, up: 'quality', perfRes: '1440p', qualRes: '4k', perfUp: 'quality', qualUp: 'quality', perfCap: 120, qualCap: 60, spec: 'Custom AMD Zen 2 (3.85GHz Boost) + RDNA 3/4 Hybrid • 16GB GDDR6 + PSSR' },
        { id: 'ps5', name: 'PlayStation 5', cpuId: 'r5-3600', gpuId: 'rx-6700xt', ram: 16, up: 'balanced', perfRes: '1080p', qualRes: '4k', perfUp: 'performance', qualUp: 'balanced', perfCap: 120, qualCap: 60, spec: 'Custom AMD Zen 2 (8C/16T) + RDNA 2 • 16GB Unified GDDR6' },
        { id: 'xsx', name: 'Xbox Series X', cpuId: 'r5-3600', gpuId: 'rx-6700xt', ram: 16, up: 'balanced', perfRes: '1080p', qualRes: '4k', perfUp: 'performance', qualUp: 'balanced', perfCap: 120, qualCap: 60, spec: 'Custom AMD Zen 2 (8C/16T) + RDNA 2 (52 CU) • 16GB GDDR6' },
        { id: 'xss', name: 'Xbox Series S', cpuId: 'r5-3600', gpuId: 'rx-5500xt', ram: 12, up: 'performance', perfRes: '1080p', qualRes: '1440p', perfUp: 'performance', qualUp: 'balanced', perfCap: 120, qualCap: 30, spec: 'Custom AMD Zen 2 (8C/16T) + RDNA 2 (20 CU) • 10GB GDDR6' },
        { id: 'ps4-pro', name: 'PlayStation 4 Pro', cpuId: 'r3-4100', gpuId: 'rx-580', ram: 8, up: 'performance', perfRes: '1080p', qualRes: '1440p', perfUp: 'performance', qualUp: 'balanced', perfCap: 60, qualCap: 30, spec: 'AMD Jaguar (8C) + Polaris • 8GB GDDR5' },
        { id: 'ps4', name: 'PlayStation 4', cpuId: 'r3-4100', gpuId: 'gtx-1650', ram: 8, up: 'performance', perfRes: '1080p', qualRes: '1080p', perfUp: 'performance', qualUp: 'off', perfCap: 60, qualCap: 30, spec: 'AMD Jaguar (8C) + GCN • 8GB GDDR5' },
        { id: 'xb1x', name: 'Xbox One X', cpuId: 'r3-4100', gpuId: 'rx-580', ram: 12, up: 'balanced', perfRes: '1080p', qualRes: '4k', perfUp: 'performance', qualUp: 'balanced', perfCap: 60, qualCap: 30, spec: 'Custom AMD Jaguar (8C) + Polaris • 12GB GDDR5' },
        { id: 'xb1', name: 'Xbox One / One S', cpuId: 'r3-4100', gpuId: 'gtx-1650', ram: 8, up: 'performance', perfRes: '720p', qualRes: '1080p', perfUp: 'performance', qualUp: 'off', perfCap: 60, qualCap: 30, spec: 'Custom AMD Jaguar (8C) + GCN • 8GB DDR3' },
        { id: 'switch2', name: 'Nintendo Switch 2 (Docked)', cpuId: 'r3-4100', gpuId: 'gtx-1650', ram: 12, up: 'quality', perfRes: '1080p', qualRes: '1440p', perfUp: 'balanced', qualUp: 'quality', perfCap: 120, qualCap: 60, spec: 'Custom NVIDIA Tegra T239 + DLSS • 12GB LPDDR5X' },
        { id: 'switch', name: 'Nintendo Switch (Docked)', cpuId: 'r3-4100', gpuId: 'gtx-1650', ram: 8, up: 'performance', perfRes: '720p', qualRes: '1080p', perfUp: 'performance', qualUp: 'off', perfCap: 60, qualCap: 30, spec: 'NVIDIA Tegra X1 • 4GB LPDDR4' },
        { id: 'steamdeck', name: 'Steam Deck OLED', cpuId: 'r3-4100', gpuId: 'rx-6400', ram: 16, up: 'performance', perfRes: '720p', qualRes: '1080p', perfUp: 'performance', qualUp: 'balanced', perfCap: 90, qualCap: 60, spec: 'AMD Zen 2 (4C/8T) + RDNA 2 (8 CU) • 16GB LPDDR5' },
        { id: 'rog-ally-x', name: 'ROG Ally X', cpuId: 'r5-5500', gpuId: 'rx-6400', ram: 24, up: 'performance', perfRes: '720p', qualRes: '1080p', perfUp: 'performance', qualUp: 'balanced', perfCap: 120, qualCap: 60, spec: 'AMD Ryzen Z1 Extreme • 24GB LPDDR5X' },
        { id: 'legion-go', name: 'Lenovo Legion Go', cpuId: 'r5-5500', gpuId: 'rx-6400', ram: 16, up: 'performance', perfRes: '720p', qualRes: '1080p', perfUp: 'performance', qualUp: 'balanced', perfCap: 144, qualCap: 60, spec: 'AMD Ryzen Z1 Extreme • 16GB LPDDR5X' }
      ];

      const GAMES = [
        { id: 'fortnite', name: 'Fortnite', category: 'Esports', baseCpuFps: 185, baseGpuFps: 210, vramBase: 5, ramSensitive: true, fpsCap: 0, tips: ['Use Performance Mode for maximum competitive FPS.', 'Cap FPS slightly below monitor refresh rate for lower latency.'] },
        { id: 'valorant', name: 'Valorant', category: 'Esports', baseCpuFps: 310, baseGpuFps: 340, vramBase: 3, ramSensitive: false, fpsCap: 0, tips: ['Enable NVIDIA Reflex On+Boost or AMD Anti-Lag.', 'Set Material & Texture quality to Low for consistent 1% lows.'] },
        { id: 'cs2', name: 'Counter-Strike 2', category: 'Esports', baseCpuFps: 260, baseGpuFps: 240, vramBase: 4, ramSensitive: false, fpsCap: 0, tips: ['Use Medium Shadows so you still spot enemy silhouettes.', 'Disable MSAA if GPU-bound at 1440p or 4K.'] },
        { id: 'bo6', name: 'Call of Duty: Black Ops 6', category: 'Shooter', baseCpuFps: 165, baseGpuFps: 175, vramBase: 8, ramSensitive: true, fpsCap: 0, tips: ['Set Spot Shadow Quality to Low for a big FPS boost.', 'Use FidelityFX CAS or DLSS Quality for crisp targets.'] },
        { id: 'apex', name: 'Apex Legends', category: 'Esports', baseCpuFps: 220, baseGpuFps: 215, vramBase: 5, ramSensitive: false, fpsCap: 0, tips: ['Lower Volumetric Lighting and Sun Shadow Coverage.', 'Match Texture Streaming Budget to your GPU VRAM.'] },
        { id: 'pubg', name: 'PUBG: Battlegrounds', category: 'Shooter', baseCpuFps: 175, baseGpuFps: 180, vramBase: 6, ramSensitive: true, fpsCap: 0, tips: ['Keep Textures High and Post-Processing Very Low.', 'DX11 Enhanced offers smoother frametimes on most rigs.'] },
        { id: 'minecraft', name: 'Minecraft (Java)', category: 'Sandbox', baseCpuFps: 240, baseGpuFps: 290, vramBase: 4, ramSensitive: true, fpsCap: 0, tips: ['Use Sodium + Lithium + Iris for massive FPS gains.', 'Allocate 4–6 GB RAM in the launcher for modded packs.'] },
        { id: 'cyberpunk', name: 'Cyberpunk 2077', category: 'AAA', baseCpuFps: 115, baseGpuFps: 98, vramBase: 9, ramSensitive: true, fpsCap: 0, tips: ['Enable DLSS/FSR Quality before lowering texture quality.', 'Volumetric Fog & Screen Space Reflections have the highest cost.'] },
        { id: 'arc-raiders', name: 'ARC Raiders', category: 'Shooter', baseCpuFps: 135, baseGpuFps: 130, vramBase: 8, ramSensitive: true, fpsCap: 0, tips: ['Use DLSS/FSR Balanced at 1440p for smooth combat.', 'Lower Global Illumination one step for 15–20% more FPS.'] },
        { id: 'ac-shadows', name: "Assassin's Creed Shadows", category: 'AAA', baseCpuFps: 105, baseGpuFps: 92, vramBase: 10, ramSensitive: true, fpsCap: 0, tips: ['Lower Volumetric Clouds and Shadows for cleaner frametimes.', 'Enable Frame Generation if base FPS is above 45–50 FPS.'] },
        { id: 'fh6', name: 'Forza Horizon 6', category: 'Racing', baseCpuFps: 145, baseGpuFps: 138, vramBase: 8, ramSensitive: false, fpsCap: 0, tips: ['Use High Environment Geometry to avoid pop-in.', 'MSAA off + DLSS/FSR Quality yields big GPU headroom.'] },
        { id: 'elden-ring', name: 'Elden Ring', category: 'AAA', baseCpuFps: 120, baseGpuFps: 135, vramBase: 6, ramSensitive: false, fpsCap: 60, tips: ['Engine is capped at 60 FPS by default.', 'Keep Ray Tracing off unless you have strong RT cores.'] },
        { id: 'gta5', name: 'Grand Theft Auto V', category: 'AAA', baseCpuFps: 155, baseGpuFps: 175, vramBase: 6, ramSensitive: true, fpsCap: 0, tips: ['Lower Population Variety and Distance Scaling for big CPU savings.', 'Use DLSS/FSR Quality to sharpen distant traffic.'] },
        { id: 'rdr2', name: "Red Dead Redemption 2", category: 'AAA', baseCpuFps: 130, baseGpuFps: 115, vramBase: 8, ramSensitive: true, fpsCap: 0, tips: ['Disable MSAA entirely — it is extremely expensive.', 'Lower Terrain and Water Quality one step for smoother frametimes.'] },
        { id: 'league', name: 'League of Legends', category: 'Esports', baseCpuFps: 330, baseGpuFps: 360, vramBase: 2, ramSensitive: false, fpsCap: 0, tips: ['Play fullscreen with low settings for peak competitive FPS.', 'Cap FPS to your monitor refresh to reduce heat and power.'] },
        { id: 'overwatch-2', name: 'Overwatch 2', category: 'Esports', baseCpuFps: 235, baseGpuFps: 245, vramBase: 4, ramSensitive: false, fpsCap: 0, tips: ['Enable NVIDIA Reflex to cut input latency.', 'Lower Render Scale for stable 1% lows in team fights.'] },
        { id: 'r6-siege', name: "Tom Clancy's Rainbow Six Siege", category: 'Esports', baseCpuFps: 200, baseGpuFps: 210, vramBase: 5, ramSensitive: false, fpsCap: 0, tips: ['Disable V-Sync and cap FPS well above your refresh rate.', 'Turn TAA off for sharper targets at the cost of some aliasing.'] },
        { id: 'bg3', "name": "Baldur's Gate 3", category: 'AAA', baseCpuFps: 110, baseGpuFps: 115, vramBase: 8, ramSensitive: true, fpsCap: 0, tips: ['Disable Volumetric Fog and lower Shadows in cities for smoother frametimes.', 'Fast SSD and extra RAM help with area streaming and load times.'] },
        { id: 'starfield', name: 'Starfield', category: 'AAA', baseCpuFps: 125, baseGpuFps: 130, vramBase: 8, ramSensitive: true, fpsCap: 0, tips: ['Use FSR 2 Quality or DLSS for indoor-to-outdoor transitions.', 'Crowded cities favor CPU single-thread speed and more RAM.'] },
        { id: 'hogwarts', name: 'Hogwarts Legacy', category: 'AAA', baseCpuFps: 115, baseGpuFps: 125, vramBase: 8, ramSensitive: true, fpsCap: 0, tips: ['Lower Population Density in Hogsmeade for better frametimes.', 'Disable Ray Traced Shadows unless you have strong RT cores.'] },
        { id: 'alan-wake-2', name: 'Alan Wake 2', category: 'AAA', baseCpuFps: 100, baseGpuFps: 80, vramBase: 10, ramSensitive: true, fpsCap: 0, tips: ['Path tracing demands an RTX GPU; use DLSS Frame Generation above 45–50 FPS.', 'Keep Mesh Quality high — lowering it barely helps FPS.'] },
        { id: 'rocket-league', name: 'Rocket League', category: 'Racing', baseCpuFps: 250, baseGpuFps: 270, vramBase: 3, ramSensitive: false, fpsCap: 0, tips: ['Disable V-Sync and cap FPS for consistent competitive input feel.', 'Lower Render Quality and Texture Detail for max FPS.'] },
        { id: 'rust', name: 'Rust', category: 'Sandbox', baseCpuFps: 140, baseGpuFps: 150, vramBase: 7, ramSensitive: true, fpsCap: 0, tips: ['Lower Grass Distance and Texture Quality for big FPS gains.', 'Rust is CPU-heavy — fast single-core speed matters most.'] },
        { id: 'msfs-2020', name: 'Microsoft Flight Simulator 2020', category: 'AAA', baseCpuFps: 100, baseGpuFps: 115, vramBase: 8, ramSensitive: true, fpsCap: 0, tips: ['Lower Terrain LOD and Volumetric Clouds for smoother flight.', '32 GB+ RAM helps with large airport sceneries and add-ons.'] },
        { id: 'marvel-rivals', name: 'Marvel Rivals', category: 'Esports', baseCpuFps: 190, baseGpuFps: 200, vramBase: 6, ramSensitive: false, fpsCap: 0, tips: ['Enable NVIDIA Reflex to cut input latency.', 'Lower Shadow Quality and Effects for stable 1% lows in team fights.'] },
        { id: 'dota-2', name: 'Dota 2', category: 'Esports', baseCpuFps: 300, baseGpuFps: 320, vramBase: 4, ramSensitive: false, fpsCap: 0, tips: ['Play fullscreen with low settings for peak competitive FPS.', 'Cap FPS to your monitor refresh to reduce heat and power.'] },
        { id: 'diablo-4', name: 'Diablo IV', category: 'AAA', baseCpuFps: 125, baseGpuFps: 135, vramBase: 8, ramSensitive: true, fpsCap: 0, tips: ['Lower Crowd Density and Shadows in towns for smoother frametimes.', 'Fast SSD helps with dungeon streaming and load times.'] },
        { id: 'black-myth-wukong', name: 'Black Myth: Wukong', category: 'AAA', baseCpuFps: 100, baseGpuFps: 105, vramBase: 10, ramSensitive: true, fpsCap: 0, tips: ['Use DLSS/FSR Quality to sharpen distant scenery.', 'Keep Ray Traced Shadows off unless you have strong RT cores.'] },
        { id: 'monster-hunter-wilds', name: 'Monster Hunter Wilds', category: 'AAA', baseCpuFps: 110, baseGpuFps: 115, vramBase: 9, ramSensitive: true, fpsCap: 0, tips: ['Use DLSS/FSR Balanced at 1440p for smooth combat.', 'Lower Volumetric Clouds for cleaner frametimes.'] },
        { id: 'sims-4', name: 'The Sims 4', category: 'Sandbox', baseCpuFps: 200, baseGpuFps: 220, vramBase: 4, ramSensitive: true, fpsCap: 0, tips: ['Large households and lots favour faster CPU single-core speed.', 'Lower Lot Detail for smoother performance in busy neighbourhoods.'] },
        { id: 'satisfactory', name: 'Satisfactory', category: 'Sandbox', baseCpuFps: 130, baseGpuFps: 140, vramBase: 7, ramSensitive: true, fpsCap: 0, tips: ['Large factories are CPU-heavy — fast single-core speed matters most.', 'Lower Draw Distance and Shadows for big FPS gains.'] },
        { id: 'tekken-8', name: 'Tekken 8', category: 'Esports', baseCpuFps: 240, baseGpuFps: 250, vramBase: 4, ramSensitive: false, fpsCap: 0, tips: ['Enable NVIDIA Reflex to cut input latency.', 'Lower Effects Quality for crisp, consistent frames.'] },
        { id: 'warzone', name: 'Call of Duty: Warzone', category: 'Shooter', baseCpuFps: 150, baseGpuFps: 160, vramBase: 8, ramSensitive: true, fpsCap: 0, tips: ['Set Spot Shadow Quality to Low for a big FPS boost.', 'Use FidelityFX CAS or DLSS Quality for crisp distant targets.'] },
        { id: 'horizon-forbidden-west', name: 'Horizon Forbidden West', category: 'AAA', baseCpuFps: 115, baseGpuFps: 125, vramBase: 8, ramSensitive: true, fpsCap: 0, tips: ['Lower Volumetric Clouds and Shadows for cleaner frametimes.', 'Use DLSS/FSR Quality to sharpen distant scenery.'] }
      ];

      const MC_SHADERS = [
        { id: 'vanilla', name: 'Vanilla (No Shaders)', profile: 'Standard lighting', mult: 1.0 },
        { id: 'makeup', name: 'MakeUp - Ultra Fast', profile: 'Lightweight shadows', mult: 0.72 },
        { id: 'complementary', name: 'Complementary Reimagined', profile: 'Balanced volumetric', mult: 0.50 },
        { id: 'bsl', name: 'BSL Shaders', profile: 'Warm cinematic', mult: 0.46 },
        { id: 'seus-ptgi', name: 'SEUS PTGI (Path Traced)', profile: 'Heavy path tracing', mult: 0.24 }
      ];

      const RES_MULT = { '720p': 1.38, '1080p': 1.0, '1440p': 0.71, '4k': 0.42 };
      const QUAL_MULT = { 'low': 1.42, 'medium': 1.18, 'high': 1.0, 'ultra': 0.78 };
      const UP_MULT = { 'off': 1.0, 'quality': 1.24, 'balanced': 1.38, 'performance': 1.54 };
      const API_CPU_MULT = { 'dx12': 1.0, 'dx11': 0.94, 'perf': 1.22, 'vulkan': 1.06 };
      const API_GPU_MULT = { 'dx12': 1.0, 'dx11': 0.95, 'perf': 1.28, 'vulkan': 1.05 };

      const BENCH_POPULAR_GPUS = ['rtx-5090', 'rtx-5080', 'rtx-4090', 'rtx-4080s', 'rx-9070xt', 'rtx-5070', 'rtx-4070s', 'rx-7800xt', 'rtx-4070', 'rtx-5060', 'rtx-4060', 'rx-7600', 'rx-6600', 'rx-5500xt'];
      const BENCH_POPULAR_CPUS = ['r7-9800x3d', 'r7-7800x3d', 'i9-14900k', 'u9-285k', 'i7-14700k', 'r7-9700x', 'r5-9600x', 'i5-14600k', 'r5-7600', 'r7-5700x3d', 'i5-12400f', 'r5-5600', 'r5-2600x', 'r3-4100'];

      /* =====================================================================
         2. GLOBAL STATE & STORAGE HELPERS
      ===================================================================== */
      function safeGet(key, fallback) {
        try { const v = localStorage.getItem(key); return v !== null ? v : fallback; } catch (_) { return fallback; }
      }

      // Restore user-added custom CPUs, GPUs, and Games from localStorage
      const savedCustomCpus = (() => { try { return JSON.parse(safeGet('str1kers_custom_cpus', '[]')) || []; } catch (_) { return []; } })();
      const savedCustomGpus = (() => { try { return JSON.parse(safeGet('str1kers_custom_gpus', '[]')) || []; } catch (_) { return []; } })();
      const savedCustomGames = (() => { try { return JSON.parse(safeGet('str1kers_custom_games', '[]')) || []; } catch (_) { return []; } })();
      savedCustomCpus.forEach(c => { if (c && c.id && !CPUS.some(x => x.id === c.id)) CPUS.unshift(c); });
      savedCustomGpus.forEach(g => { if (g && g.id && !GPUS.some(x => x.id === g.id)) GPUS.unshift(g); });
      savedCustomGames.forEach(g => { if (g && g.id && !GAMES.some(x => x.id === g.id)) GAMES.unshift(g); });

      function persistCustomData() {
        try {
          localStorage.setItem('str1kers_custom_cpus', JSON.stringify(CPUS.filter(c => String(c.id).startsWith('custom-'))));
          localStorage.setItem('str1kers_custom_gpus', JSON.stringify(GPUS.filter(g => String(g.id).startsWith('custom-'))));
          localStorage.setItem('str1kers_custom_games', JSON.stringify(GAMES.filter(g => String(g.id).startsWith('cg-'))));
        } catch (_) {}
      }

      function togglePinned(gameId) {
        const idx = state.pinnedGames.indexOf(gameId);
        if (idx >= 0) state.pinnedGames.splice(idx, 1);
        else state.pinnedGames.push(gameId);
        try { localStorage.setItem('str1kers_pinned_games', JSON.stringify(state.pinnedGames)); } catch (_) {}
        renderAllPickers();
        renderAll();
      }

      function applyUrlParams() {
        try {
          const p = new URLSearchParams(window.location.search);
          if (p.get('cpu') && CPUS.some(c => c.id === p.get('cpu'))) state.cpu1 = p.get('cpu');
          if (p.get('gpu') && GPUS.some(g => g.id === p.get('gpu'))) state.gpu1 = p.get('gpu');
          if (p.get('ram')) {
            const r = parseInt(p.get('ram'), 10);
            if (!isNaN(r) && r >= 8 && r <= 128) state.ram1 = r;
          }
          if (p.get('game') && GAMES.some(g => g.id === p.get('game'))) state.gameId = p.get('game');
          if (p.get('res') && ['720p', '1080p', '1440p', '4k'].includes(p.get('res'))) state.resolution = p.get('res');
          if (p.get('qual') && ['low', 'medium', 'high', 'ultra'].includes(p.get('qual'))) state.quality = p.get('qual');
          const r1Sel = document.getElementById('ram1Select');
          if (r1Sel) r1Sel.value = String(state.ram1);
        } catch (_) {}
      }

      function syncUrlParams() {
        try {
          const p = new URLSearchParams(window.location.search);
          p.set('cpu', state.cpu1);
          p.set('gpu', state.gpu1);
          p.set('ram', String(state.ram1));
          p.set('game', state.gameId);
          p.set('res', state.resolution);
          p.set('qual', state.quality);
          const next = `${window.location.pathname}?${p.toString()}${window.location.hash || ''}`;
          window.history.replaceState(null, '', next);
        } catch (_) {}
      }

      function copyTextToClipboard(text, btn, defaultLabel) {
        let ok = false;
        try {
          const ta = document.createElement('textarea');
          ta.value = text;
          ta.style.position = 'fixed';
          ta.style.left = '-9999px';
          document.body.appendChild(ta);
          ta.select();
          ok = document.execCommand('copy');
          document.body.removeChild(ta);
        } catch (_) {}
        if (!ok && navigator.clipboard && navigator.clipboard.writeText) {
          navigator.clipboard.writeText(text).catch(() => {});
        }
        if (btn) {
          btn.textContent = 'Copied!';
          setTimeout(() => { btn.textContent = defaultLabel; }, 1600);
        }
      }

      const state = {
        viewMode: 'focused',
        compare: false,
        gameId: 'fortnite',
        cpu1: 'r5-2600x',
        gpu1: 'rx-5500xt',
        ram1: 16,
        upscaling: 'off',
        cpu2: 'r7-5800x',
        gpu2: 'rtx-2080ti',
        ram2: 32,
        upscaling2: 'off',
        resolution: '1080p',
        quality: 'high',
        rayTracing: false,
        frameGen: false,
        renderApi: 'dx12',
        mcShader: 'vanilla',
        compareConsoleId: '',
        consoleMode: 'performance',
        showConsoleEquivInline: false,
        benchMode: 'gpu',
        libSearch: '',
        libCat: 'All',
        pinnedGames: [],
        openPicker: null,
        pickerSearch: '',
        pickerVendor: 'All',
        chwType: 'cpu',
        worthScope: 'gpu',
        worthCpu: 'r7-5700x3d',
        worthGpu: 'rtx-5060',
        worthRam: 32,
        worthPriceManual: false,
        worthPrice: 525,
        worthHz: 144,
        worthEval: 'library',
        worthGameId: 'fortnite',
        worthRes: '1080p',
        worthQual: 'high',
        worthUp1: 'off',
        worthUp2: 'off',
        builderBudget: 1100,
        builderCpuBrand: 'Any',
        builderSocket: 'Any',
        builderGpuBrand: 'Any',
        builderRes: '1440p',
        lastBuiltRig: null,
        saveSource: 'current',
        themeMode: safeGet('str1kers_theme', 'dark'),
        renamingPcId: null,
        savedPcs: (() => { try { return JSON.parse(safeGet('str1kers_saved_pcs', '[]')) || []; } catch (_) { return []; } })(),
        amazonTag: safeGet('rigbench_amz_tag', 'rigbench04-20'),
        amazonDomain: safeGet('rigbench_amz_domain', 'amazon.com'),
        googleSheetUrl: safeGet('rigbench_sheet_url', ''),
        priceApiUrl: safeGet('rigbench_price_api', ''),
        priceCache: (() => { try { return JSON.parse(safeGet('rigbench_price_cache', '{}')) || {}; } catch (_) { return {}; } })(),
        amazonClicks: parseInt(safeGet('rigbench_amz_clicks', '0'), 10) || 0
      };

      // Restore user-pinned games from localStorage
      const savedPinnedGames = (() => { try { return JSON.parse(safeGet('str1kers_pinned_games', '[]')) || []; } catch (_) { return []; } })();
      state.pinnedGames = Array.isArray(savedPinnedGames) ? savedPinnedGames : [];

      // ---- Cross-page state persistence ----
      // Persists the full app state to localStorage so settings / rig selections
      // survive navigation between the separate tab pages.
      const STATE_KEY = 'str1kers_app_state';
      const STATE_UI_ONLY = new Set(['openPicker', 'renamingPcId']);

      function saveState() {
        try {
          const snapshot = {};
          for (const key of Object.keys(state)) {
            if (STATE_UI_ONLY.has(key)) continue;
            snapshot[key] = state[key];
          }
          localStorage.setItem(STATE_KEY, JSON.stringify(snapshot));
        } catch (_) {}
      }

      function loadState() {
        try {
          const raw = localStorage.getItem(STATE_KEY);
          if (!raw) return;
          const saved = JSON.parse(raw);
          if (saved && typeof saved === 'object') {
            for (const key of Object.keys(saved)) {
              if (STATE_UI_ONLY.has(key)) continue;
              state[key] = saved[key];
            }
          }
        } catch (_) {}
      }

      function esc(str) {
        return String(str == null ? '' : str)
          .replace(/&/g, '&amp;')
          .replace(/</g, '&lt;')
          .replace(/>/g, '&gt;')
          .replace(/"/g, '&quot;');
      }

      function shortHw(name) {
        return String(name || '')
          .replace(/^AMD\s+/i, '')
          .replace(/^NVIDIA\s+GeForce\s+/i, '')
          .replace(/^Intel\s+/i, '')
          .replace(/\s*\(\d+GB\)/i, '')
          .trim();
      }

      function buildAmazonUrl(query, addUsedFilter) {
        const params = new URLSearchParams();
        params.set('k', String(query || '').replace(/\(\d+GB\)/gi, '').trim());
        params.set('i', 'computers');
        if (addUsedFilter && state.amazonDomain === 'amazon.com') {
          params.set('rh', 'p_n_condition-type:2224371011');
        }
        if (state.amazonTag) params.set('tag', state.amazonTag);
        return `https://www.${state.amazonDomain || 'amazon.com'}/s?${params.toString()}`;
      }

      function getPartPrice(id, type) {
        const cached = state.priceCache && state.priceCache[id];
        if (cached && Number(cached.price) > 0) return { price: Math.round(Number(cached.price)), source: 'Sheet Avg' };
        const arr = type === 'cpu' ? CPUS : GPUS;
        const found = arr.find(p => p.id === id);
        if (found && found.price) return { price: found.price, source: 'Est. MSRP' };
        const fallback = type === 'cpu' ? 180 : 350;
        return { price: fallback, source: 'Est.' };
      }

      function getUpscaleTech(gpu) {
        if (!gpu) return 'FSR';
        if (gpu.vendor === 'NVIDIA') return 'DLSS';
        if (gpu.vendor === 'Intel') return 'XeSS';
        return 'FSR';
      }

      function getSystemPowerBreakdown(cpu, gpu, ramGb) {
        const cpuW = Math.round(((cpu && cpu.tdp) || 65) * 1.15);
        const gpuW = Math.round(((gpu && gpu.tdp) || 150) * 1.0);
        const ramW = ramGb >= 64 ? 18 : (ramGb >= 32 ? 12 : (ramGb >= 16 ? 8 : 6));
        const sysW = 55 + ramW;
        const totalW = cpuW + gpuW + sysW;
        const recPsu = totalW <= 300 ? 550 : (totalW <= 420 ? 650 : (totalW <= 540 ? 750 : (totalW <= 660 ? 850 : 1000)));
        return { cpuW, gpuW, sysW, totalW, recPsu, isLaptop: false };
      }

      function getPlayTier(fps) {
        if (fps < 30) return { label: 'Unplayable', cls: 'play-unplayable' };
        if (fps < 60) return { label: 'Playable', cls: 'play-playable' };
        if (fps < 144) return { label: 'Smooth', cls: 'play-smooth' };
        if (fps < 200) return { label: 'Silky 144+', cls: 'play-silky' };
        return { label: 'Esports Ready', cls: 'play-esports' };
      }

      function getSystemReqs(game) {
        const minCpu = Math.max(72, Math.round(6800 / game.baseCpuFps));
        const recCpu = Math.max(120, Math.round(11500 / game.baseCpuFps));
        const minGpu = Math.max(52, Math.round(5200 / game.baseGpuFps));
        const recGpu = Math.max(106, Math.round(10800 / game.baseGpuFps));
        return { minCpu, recCpu, minGpu, recGpu, minRam: 8, recRam: game.ramSensitive ? 16 : 8 };
      }

      /* =====================================================================
         3. FPS ESTIMATION ENGINE
      ===================================================================== */
      function estimate(cpu, gpu, ramGb, game, resolution, quality, upscaling, opts) {
        opts = opts || {};
        const rt = opts.rayTracing !== undefined ? opts.rayTracing : state.rayTracing;
        const fg = opts.frameGen !== undefined ? opts.frameGen : state.frameGen;
        const api = opts.renderApi || state.renderApi || 'dx12';

        const isPerf = api === 'perf';
        const effectiveRt = rt && !isPerf;

        let cpuCeil = game.baseCpuFps * (cpu.score / 100) * (API_CPU_MULT[api] || 1.0);
        if (ramGb < 16 && game.ramSensitive) cpuCeil *= 0.86;
        if (effectiveRt) cpuCeil *= 0.90;

        let gpuCeil = game.baseGpuFps * (gpu.score / 100) * (RES_MULT[resolution] || 1.0) * (QUAL_MULT[quality] || 1.0) * (API_GPU_MULT[api] || 1.0);
        if (upscaling && upscaling !== 'off') {
          gpuCeil *= (UP_MULT[upscaling] || 1.0);
        }
        if (game.id === 'minecraft' && state.mcShader !== 'vanilla') {
          const sh = MC_SHADERS.find(s => s.id === state.mcShader);
          if (sh) gpuCeil *= sh.mult;
        }
        if (effectiveRt) {
          const rtPenalty = gpu.rtTier === 2 ? 0.72 : (gpu.rtTier === 1 ? 0.56 : 0.34);
          gpuCeil *= rtPenalty;
        }

        const estVram = Math.max(2, +(game.vramBase * (resolution === '4k' ? 1.45 : (resolution === '1440p' ? 1.2 : (resolution === '720p' ? 0.85 : 1.0))) * (quality === 'ultra' ? 1.25 : (quality === 'low' ? 0.72 : 1.0)) + (effectiveRt ? 1.4 : 0) + (fg ? 0.8 : 0) - (isPerf ? 1.0 : 0)).toFixed(1));
        if (gpu.vram < estVram) {
          gpuCeil *= Math.max(0.58, gpu.vram / estVram);
        }

        let avg = Math.min(cpuCeil, gpuCeil);
        const rawBaseAvg = avg;
        let fgApplied = false;
        if (fg && !isPerf) {
          const fgMult = avg >= 75 ? 1.62 : (avg >= 45 ? 1.48 : 1.38);
          avg *= fgMult;
          fgApplied = true;
        }
        if (game.fpsCap > 0) avg = Math.min(avg, game.fpsCap);
        if (opts.maxFps && opts.maxFps > 0) avg = Math.min(avg, opts.maxFps);

        avg = Math.max(10, Math.round(avg));
        const low = Math.max(8, Math.round(avg * (cpuCeil < gpuCeil ? 0.68 : 0.73)));
        const ms = +(1000 / Math.max(1, avg)).toFixed(1);

        const ratio = cpuCeil / Math.max(1, gpuCeil);
        let balance = 'Balanced';
        if (ratio < 0.78) balance = 'CPU Bound';
        else if (ratio > 1.28) balance = 'GPU Bound';

        return { avg, low, ms, cpuCeil: Math.round(cpuCeil), gpuCeil: Math.round(gpuCeil), estVram, balance, rawBaseAvg: Math.round(rawBaseAvg), fgApplied };
      }

      /* =====================================================================
         4. SEARCHABLE PICKER COMPONENT
      ===================================================================== */
      function renderPicker(containerId, config) {
        const el = document.getElementById(containerId);
        if (!el) return;
        const isOpen = state.openPicker === containerId;
        el.classList.toggle('open', isOpen);
        const sel = config.items.find(i => i.id === config.value) || config.items[0];
        if (!sel) return;

        let filtered = config.items;
        if (isOpen) {
          const q = state.pickerSearch.trim().toLowerCase();
          filtered = config.items.filter(item => {
            const matchV = !config.vendors || state.pickerVendor === 'All' || item.vendor === state.pickerVendor || item.category === state.pickerVendor;
            const matchQ = !q || item.name.toLowerCase().includes(q) || (item.vendor && item.vendor.toLowerCase().includes(q)) || (item.category && item.category.toLowerCase().includes(q));
            return matchV && matchQ;
          });
        }

        el.innerHTML = `
          ${config.label ? `<span class="field-label ${config.accent ? 'accent' : ''}">${esc(config.label)}</span>` : ''}
          <button type="button" class="picker-trigger ${config.accent ? 'accent' : ''}" data-ptoggle="${esc(containerId)}">
            <div class="picker-trigger-text">
              <div class="picker-main">${esc(sel.name)}</div>
              <div class="picker-sub">${esc(config.sub(sel))}</div>
            </div>
            <span class="mono text-muted" style="font-size:11px;">&#9662;</span>
          </button>
          ${isOpen ? `
            <div class="picker-dropdown" data-pdrop="1">
              <div class="picker-search-box">
                <input type="text" class="picker-search-input" data-psearch="1" placeholder="Search ${esc(config.label || 'list')}..." value="${esc(state.pickerSearch)}" />
                ${config.vendors ? `
                  <div class="filter-pills">
                    ${['All'].concat(config.vendors).map(v => `<button type="button" class="filter-pill ${state.pickerVendor === v ? 'active' : ''}" data-pvendor="${esc(v)}">${esc(v)}</button>`).join('')}
                    <span class="picker-count">${filtered.length}</span>
                  </div>
                ` : ''}
              </div>
              <div class="picker-list">
                ${filtered.map(item => {
                  return `
                  <button type="button" class="picker-item ${item.id === config.value ? 'selected' : ''}" data-ppick="${esc(item.id)}" style="display:flex;flex-direction:column;gap:4px;align-items:flex-start;">
                    <div style="display:flex;align-items:center;justify-content:space-between;width:100%;">
                      <div class="item-name" style="min-width:0;overflow:hidden;">${esc(item.name)}</div>
                      <div style="display:flex;align-items:center;gap:6px;">
                        ${config.badge ? `<span class="item-badge">${esc(config.badge(item))}</span>` : ''}
                      </div>
                    </div>
                    <div class="item-meta" style="width:100%;">${esc(config.sub(item))}</div>
                  </button>
                `;
                }).join('') || `<div class="mono text-muted" style="padding:14px;text-align:center;font-size:11px;">No matches found</div>`}
              </div>
            </div>
          ` : ''}
        `;

        const trig = el.querySelector('[data-ptoggle]');
        if (trig) {
          trig.addEventListener('click', e => {
            e.stopPropagation();
            if (state.openPicker === containerId) {
              state.openPicker = null;
            } else {
              state.openPicker = containerId;
              state.pickerSearch = '';
              state.pickerVendor = 'All';
            }
            renderAllPickers();
            const sInp = el.querySelector('[data-psearch]');
            if (sInp) sInp.focus();
          });
        }
        const drop = el.querySelector('[data-pdrop]');
        if (drop) drop.addEventListener('click', e => e.stopPropagation());

        const sInp = el.querySelector('[data-psearch]');
        if (sInp) {
          sInp.addEventListener('input', e => {
            state.pickerSearch = e.target.value;
            renderPicker(containerId, config);
            const next = el.querySelector('[data-psearch]');
            if (next) { next.focus(); next.setSelectionRange(next.value.length, next.value.length); }
          });
        }
        el.querySelectorAll('[data-pvendor]').forEach(btn => {
          btn.addEventListener('click', () => {
            state.pickerVendor = btn.dataset.pvendor;
            renderPicker(containerId, config);
          });
        });
        el.querySelectorAll('[data-ppick]').forEach(btn => {
          btn.addEventListener('click', () => {
            config.onSelect(btn.dataset.ppick);
            state.openPicker = null;
            renderAllPickers();
            renderAll();
          });
        });

        // Position the dropdown fixed right below the trigger button so it
        // always opens downward with an internal scrollbar, no matter the
        // parent layout (flex, grid, etc.).
        if (isOpen) {
          const drop = el.querySelector('[data-pdrop]');
          if (drop) {
            const rect = el.getBoundingClientRect();
            drop.style.position = 'fixed';
            drop.style.left = rect.left + 'px';
            drop.style.width = rect.width + 'px';
            drop.style.top = (rect.bottom + 4) + 'px';
            drop.style.boxSizing = 'border-box';
            drop.style.zIndex = '1001';
          }
        }
      }

      function renderAllPickers() {
        renderPicker('picker-game', {
          label: 'Target Game',
          items: GAMES,
          value: state.gameId,
          vendors: ['Esports', 'Shooter', 'AAA', 'Sandbox', 'Racing'],
          sub: g => `~${g.vramBase}GB VRAM${g.fpsCap ? ` • ${g.fpsCap} FPS Cap` : ''}`,
          badge: g => g.category,
          onSelect: id => { state.gameId = id; }
        });
        renderPicker('picker-cpu1', {
          label: 'Processor (CPU)',
          items: CPUS,
          value: state.cpu1,
          vendors: ['AMD', 'Intel'],
          sub: c => `${c.vendor} • ${c.socket || 'Desktop'} • ${c.cores || 6}C`,
          badge: c => `Idx ${c.score}`,
          onSelect: id => { state.cpu1 = id; }
        });
        renderPicker('picker-gpu1', {
          label: 'Graphics Card (GPU)',
          items: GPUS,
          value: state.gpu1,
          vendors: ['NVIDIA', 'AMD', 'Intel'],
          sub: g => `${g.vendor} • ${g.vram}GB VRAM • ~${g.tdp || 150}W`,
          badge: g => `Idx ${g.score}`,
          onSelect: id => { state.gpu1 = id; }
        });
        renderPicker('picker-cpu2', {
          label: 'Target CPU',
          accent: true,
          items: CPUS,
          value: state.cpu2,
          vendors: ['AMD', 'Intel'],
          sub: c => `${c.vendor} • ${c.socket || 'Desktop'} • ${c.cores || 6}C`,
          badge: c => `Idx ${c.score}`,
          onSelect: id => { state.cpu2 = id; state.compareConsoleId = ''; }
        });
        renderPicker('picker-gpu2', {
          label: 'Target GPU',
          accent: true,
          items: GPUS,
          value: state.gpu2,
          vendors: ['NVIDIA', 'AMD', 'Intel'],
          sub: g => `${g.vendor} • ${g.vram}GB VRAM • ~${g.tdp || 150}W`,
          badge: g => `Idx ${g.score}`,
          onSelect: id => { state.gpu2 = id; state.compareConsoleId = ''; }
        });
        renderPicker('picker-wcpu', {
          label: 'Target CPU Upgrade',
          accent: true,
          items: CPUS,
          value: state.worthCpu,
          vendors: ['AMD', 'Intel'],
          sub: c => `${c.vendor} • ${c.socket || 'Desktop'} • ${c.cores || 6}C`,
          badge: c => `Idx ${c.score}`,
          onSelect: id => { state.worthCpu = id; state.worthPriceManual = false; }
        });
        renderPicker('picker-wgpu', {
          label: 'Target GPU Upgrade',
          accent: true,
          items: GPUS,
          value: state.worthGpu,
          vendors: ['NVIDIA', 'AMD', 'Intel'],
          sub: g => `${g.vendor} • ${g.vram}GB VRAM`,
          badge: g => `Idx ${g.score}`,
          onSelect: id => { state.worthGpu = id; state.worthPriceManual = false; }
        });

        const cmdStrip = document.getElementById('gameBarCard');
        const curRack = document.getElementById('currentRigCard');
        const upRack = document.getElementById('upgradePanel');
        const wRail = document.getElementById('worthRail');
        if (cmdStrip) cmdStrip.classList.toggle('elevated', state.openPicker === 'picker-game');
        if (curRack) curRack.classList.toggle('elevated', state.openPicker === 'picker-cpu1' || state.openPicker === 'picker-gpu1');
        if (upRack) upRack.classList.toggle('elevated', state.openPicker === 'picker-cpu2' || state.openPicker === 'picker-gpu2');
        if (wRail) wRail.classList.toggle('elevated', state.openPicker === 'picker-wcpu' || state.openPicker === 'picker-wgpu');
      }

      /* =====================================================================
         5. RENDERERS (Sync, Focused, Library, Worth, Builder)
      ===================================================================== */
      function syncControls() {
        document.getElementById('dbCountBadge').textContent = `${CPUS.length} CPUs / ${GPUS.length} GPUs / ${GAMES.length} Games`;
        document.getElementById('savedPcsCount').textContent = String(state.savedPcs.length);

        document.getElementById('viewFocusedBtn').classList.toggle('active', state.viewMode === 'focused');
        document.getElementById('viewLibraryBtn').classList.toggle('active', state.viewMode === 'library');
        document.getElementById('viewComparedBtn').classList.toggle('active', state.viewMode === 'compared');
        document.getElementById('viewWorthBtn').classList.toggle('active', state.viewMode === 'worth');
        document.getElementById('viewBuilderBtn').classList.toggle('active', state.viewMode === 'builder');

        document.getElementById('focusedView')?.classList.toggle('hidden', state.viewMode !== 'focused');
        document.getElementById('libraryView')?.classList.toggle('hidden', state.viewMode !== 'library');
        document.getElementById('comparedView')?.classList.toggle('hidden', state.viewMode !== 'compared');
        document.getElementById('worthView')?.classList.toggle('hidden', state.viewMode !== 'worth');
        document.getElementById('builderView')?.classList.toggle('hidden', state.viewMode !== 'builder');

        const showRigs = state.viewMode === 'focused' || state.viewMode === 'library';
        document.getElementById('gameBarCard')?.classList.toggle('hidden', !showRigs);
        document.getElementById('rigsWorkspace')?.classList.toggle('hidden', !showRigs);
        document.getElementById('rigsWorkspace')?.classList.toggle('compare-on', state.compare);
        document.getElementById('upgradePanel')?.classList.toggle('hidden', !state.compare);
        document.getElementById('headerCompareBtn')?.classList.toggle('active', state.compare);
        document.getElementById('panelCompareBtn')?.classList.toggle('active', state.compare);

        document.querySelectorAll('[data-res]').forEach(b => b.classList.toggle('active', b.dataset.res === state.resolution));
        document.querySelectorAll('[data-qual]').forEach(b => b.classList.toggle('active', b.dataset.qual === state.quality));
        document.querySelectorAll('[data-up]').forEach(b => b.classList.toggle('active', b.dataset.up === state.upscaling));
        document.querySelectorAll('[data-up2]').forEach(b => b.classList.toggle('active-emerald', b.dataset.up2 === state.upscaling2));
        document.querySelectorAll('[data-rt]').forEach(b => b.classList.toggle('active', (b.dataset.rt === 'on') === state.rayTracing));
        document.querySelectorAll('[data-fg]').forEach(b => b.classList.toggle('active', (b.dataset.fg === 'on') === state.frameGen));
        document.querySelectorAll('[data-api]').forEach(b => {
          b.classList.remove('active');
          b.classList.toggle('active-emerald', b.dataset.api === state.renderApi);
        });

        const footerDom = document.getElementById('footerDomainSelect');
        if (footerDom) footerDom.value = state.amazonDomain;
        const amzDisc = document.getElementById('amzDisclosure');
        if (amzDisc) amzDisc.textContent = 'As an Amazon Associate I earn from qualifying purchases. FPS results are modeled estimates.';

        const isCon = Boolean(state.compareConsoleId);
        document.getElementById('upPcSelectors').classList.toggle('hidden', isCon);
        document.getElementById('upConsoleCard').classList.toggle('hidden', !isCon);
        document.getElementById('exitConsoleBtn').classList.toggle('hidden', !isCon);
        document.getElementById('copyCurrentRigBtn').classList.toggle('hidden', isCon);
        document.getElementById('saveUpRigBtn').classList.toggle('hidden', isCon);
        document.getElementById('upPanelTag').textContent = isCon ? 'Console Target' : 'Upgraded Rig';
      }

      function renderAll() {
        syncControls();
        syncUrlParams();
        const cpu1 = CPUS.find(c => c.id === state.cpu1) || CPUS[0];
        const gpu1 = GPUS.find(g => g.id === state.gpu1) || GPUS[0];
        const game = GAMES.find(g => g.id === state.gameId) || GAMES[0];
        const cur = estimate(cpu1, gpu1, state.ram1, game, state.resolution, state.quality, state.upscaling);
        const curTier = getPlayTier(cur.avg);
        const apiLabel = state.renderApi === 'perf' ? 'Perf Mode' : state.renderApi.toUpperCase();

        document.getElementById('curRigSpecShort').textContent = `${shortHw(cpu1.name)} / ${shortHw(gpu1.name)}`;
        document.getElementById('curLiveGameName').textContent = game.name;
        document.getElementById('curLiveMode').textContent = `${state.resolution.toUpperCase()} · ${state.quality.toUpperCase()} · ${state.upscaling === 'off' ? 'Native' : state.upscaling} · ${apiLabel}`;
        document.getElementById('curLiveFps').textContent = String(cur.avg);
        document.getElementById('curLiveLow').textContent = `${cur.low} FPS`;
        document.getElementById('curLiveMs').textContent = `${cur.ms} ms`;
        document.getElementById('curLiveBn').textContent = cur.balance;
        const cBadge = document.getElementById('curLivePlayBadge');
        cBadge.textContent = curTier.label;
        cBadge.className = `play-badge ${curTier.cls}`;
        document.getElementById('curTechBadge').textContent = getUpscaleTech(gpu1);
        document.getElementById('curAmzCpuLink').href = buildAmazonUrl(cpu1.name, false);
        document.getElementById('curAmzGpuLink').href = buildAmazonUrl(gpu1.name, false);

        // Quick games bar — pinned games sort to the front
        const pinnedSet = new Set(state.pinnedGames || []);
        const orderedGames = [...GAMES].sort((a, b) => {
          const ap = pinnedSet.has(a.id) ? 0 : 1;
          const bp = pinnedSet.has(b.id) ? 0 : 1;
          return ap - bp || GAMES.indexOf(a) - GAMES.indexOf(b);
        }).slice(0, 8);

        document.getElementById('quickGamesBar').innerHTML = orderedGames.map(g => {
          const isPinned = pinnedSet.has(g.id);
          return `<button type="button" class="quick-game-chip ${g.id === state.gameId ? 'active' : ''} ${isPinned ? 'pinned' : ''}" data-qgame="${esc(g.id)}">${esc(g.name)}${isPinned ? ' <span class="pin-badge" title="Pinned">📌</span>' : ''}</button>`;
        }).join('');
        document.querySelectorAll('[data-qgame]').forEach(btn => {
          btn.addEventListener('click', () => { state.gameId = btn.dataset.qgame; renderAllPickers(); renderAll(); });
        });

        // Console preset dropdown
        const cSel = document.getElementById('consolePresetSelect');
        if (cSel && cSel.options.length <= 1) {
          cSel.innerHTML = `<option value="">vs. Console...</option>` + CONSOLE_PRESETS.map(c => `<option value="${esc(c.id)}">${esc(c.name)}</option>`).join('');
        }
        if (cSel) cSel.value = state.compareConsoleId || '';

        if (state.compare) {
          const con = state.compareConsoleId ? CONSOLE_PRESETS.find(c => c.id === state.compareConsoleId) : null;
          const cpu2 = con ? (CPUS.find(c => c.id === con.cpuId) || CPUS[0]) : (CPUS.find(c => c.id === state.cpu2) || CPUS[0]);
          const gpu2 = con ? (GPUS.find(g => g.id === con.gpuId) || GPUS[0]) : (GPUS.find(g => g.id === state.gpu2) || GPUS[0]);
          const ram2 = con ? con.ram : state.ram2;
          const upRes = con ? (state.consoleMode === 'performance' ? (con.perfRes || '1080p') : (con.qualRes || '4k')) : state.resolution;
          const upQual = con ? (state.consoleMode === 'performance' ? 'medium' : 'high') : state.quality;
          const upScale = con ? (state.consoleMode === 'performance' ? (con.perfUp || 'performance') : (con.qualUp || 'balanced')) : state.upscaling2;
          const upApi = con ? (state.consoleMode === 'performance' ? 'perf' : 'dx12') : state.renderApi;
          const upMaxFps = con ? (state.consoleMode === 'performance' ? (con.perfCap || 120) : (con.qualCap || 60)) : 0;
          const up = estimate(cpu2, gpu2, ram2, game, upRes, upQual, upScale, { renderApi: upApi, maxFps: upMaxFps });
          const diff = up.avg - cur.avg;
          const pct = cur.avg > 0 ? Math.round((diff / cur.avg) * 100) : 0;

          document.getElementById('upLiveGameName').textContent = game.name;
          document.getElementById('upLiveMode').textContent = con
            ? `${state.consoleMode === 'performance' ? `Perf Mode (${upRes.toUpperCase()})` : `Quality Mode (${upRes.toUpperCase()})`} · ${upScale}`
            : `${upRes.toUpperCase()} · ${upQual.toUpperCase()} · ${upScale === 'off' ? 'Native' : upScale} · ${apiLabel}`;
          document.getElementById('upLiveFps').textContent = String(up.avg);
          document.getElementById('upLiveLow').textContent = `${up.low} FPS`;
          document.getElementById('upLiveMs').textContent = `${up.ms} ms`;
          document.getElementById('upLiveBn').textContent = con ? 'Console APU' : up.balance;
          document.getElementById('upLiveGainFps').textContent = `${diff >= 0 ? '+' : ''}${diff} FPS`;
          document.getElementById('upLiveGainPct').textContent = `${pct >= 0 ? '+' : ''}${pct}% vs Current`;
          document.getElementById('upLiveCurFps').textContent = `${cur.avg} FPS`;
          document.getElementById('upAmzCpuLink').href = buildAmazonUrl(cpu2.name, false);
          document.getElementById('upAmzGpuLink').href = buildAmazonUrl(gpu2.name, false);
          document.getElementById('upTechBadge').textContent = getUpscaleTech(gpu2);
          document.getElementById('avgUpliftPill').textContent = `Delta: ${pct >= 0 ? '+' : ''}${pct}%`;
          const upLiveTier = getPlayTier(up.avg);
          document.getElementById('upLivePlayBadge').textContent = upLiveTier.label;
          document.getElementById('upLivePlayBadge').className = `play-badge ${upLiveTier.cls}`;

          // Bottom hero comparison panel (Focused Game view markup only)
          if (document.getElementById('heroCompare')) {
            const curTier = getPlayTier(cur.avg);
            const upTier = getPlayTier(up.avg);
            document.getElementById('cmpCurSpec').textContent = `${shortHw(cpu1.name)} / ${shortHw(gpu1.name)}`;
          document.getElementById('cmpCurMode').textContent = `${state.resolution.toUpperCase()} · ${state.quality.toUpperCase()} · ${state.upscaling === 'off' ? 'Native' : state.upscaling} · ${apiLabel}`;
          document.getElementById('cmpCurFps').textContent = String(cur.avg);
          document.getElementById('cmpCurLow').textContent = `${cur.low} FPS`;
          document.getElementById('cmpCurMs').textContent = `${cur.ms} ms`;
          document.getElementById('cmpCurBn').textContent = cur.balance;
          document.getElementById('cmpCurPlay').textContent = curTier.label;
          document.getElementById('cmpCurPlay').className = `play-badge ${curTier.cls}`;
          document.getElementById('cmpGainFps').textContent = `${diff >= 0 ? '+' : ''}${diff} FPS`;
          document.getElementById('cmpGainPct').textContent = `${pct >= 0 ? '+' : ''}${pct}%`;
          document.getElementById('cmpUpTag').textContent = con ? con.name : 'Upgraded';
          document.getElementById('cmpUpSpec').textContent = `${shortHw(cpu2.name)} / ${shortHw(gpu2.name)}`;
          document.getElementById('cmpUpMode').textContent = con
            ? `${state.consoleMode === 'performance' ? `Perf Mode (${upRes.toUpperCase()})` : `Quality Mode (${upRes.toUpperCase()})`} · ${upScale}`
            : `${upRes.toUpperCase()} · ${upQual.toUpperCase()} · ${upScale === 'off' ? 'Native' : upScale} · ${apiLabel}`;
          document.getElementById('cmpUpFps').textContent = String(up.avg);
          document.getElementById('cmpUpLow').textContent = `${up.low} FPS`;
          document.getElementById('cmpUpMs').textContent = `${up.ms} ms`;
          document.getElementById('cmpUpBn').textContent = con ? 'Console APU' : up.balance;
          document.getElementById('cmpUpPlay').textContent = upTier.label;
          document.getElementById('cmpUpPlay').className = `play-badge ${upTier.cls}`;
          }

          if (con) {
            document.getElementById('upConsoleName').textContent = con.name;
            document.getElementById('upConsoleSummary').textContent = con.spec;
            document.getElementById('upConsoleAmzLink').href = buildAmazonUrl(con.name, false);
            const conNoteEl = document.getElementById('upConsoleModeNote');
            if (conNoteEl) {
              conNoteEl.textContent = state.consoleMode === 'performance'
                ? 'Dynamic lower res + tuned settings for higher FPS'
                : 'Higher resolution & visual fidelity (lower FPS)';
            }
            const eqBox = document.getElementById('upConsoleEquivRig');
            const eqBtn = document.getElementById('viewConsoleEquivBtn');
            if (eqBox) {
              eqBox.classList.toggle('hidden', !state.showConsoleEquivInline);
              if (state.showConsoleEquivInline) {
                const eqPwr = getSystemPowerBreakdown(cpu2, gpu2, ram2);
                document.getElementById('upConEqCpu').textContent = cpu2.name;
                document.getElementById('upConEqGpu').textContent = gpu2.name;
                document.getElementById('upConEqRam').textContent = `${ram2} GB`;
                document.getElementById('upConEqUp').textContent = con.up === 'off' ? 'Native' : con.up.charAt(0).toUpperCase() + con.up.slice(1);
                document.getElementById('upConEqPower').textContent = `~${eqPwr.totalW}W Peak`;
              }
            }
            if (eqBtn) {
              eqBtn.textContent = state.showConsoleEquivInline ? 'Hide Equivalent PC Parts' : 'View Equivalent PC Parts';
            }
          }
        }

        if (state.viewMode === 'focused') renderFocused(cpu1, gpu1, game, cur);
        else if (state.viewMode === 'library') renderLibrary(cpu1, gpu1);
        else if (state.viewMode === 'compared') renderComparedParts();
        else if (state.viewMode === 'worth') renderWorth();
        else if (state.viewMode === 'builder') renderBuilder();

        saveState();
      }

      function renderFocused(cpu1, gpu1, game, cur) {
        document.getElementById('fgCategory').textContent = game.category;
        document.getElementById('fgCapBadge').classList.toggle('hidden', !game.fpsCap);
        document.getElementById('fgTitle').textContent = game.name;
        document.getElementById('fgSettingsText').textContent = `${state.resolution.toUpperCase()} · ${state.quality.toUpperCase()} · ${state.upscaling === 'off' ? 'NATIVE' : state.upscaling.toUpperCase()} · ${state.renderApi.toUpperCase()}`;
        const pBadge = document.getElementById('fgPlayBadge');
        const tier = getPlayTier(cur.avg);
        pBadge.textContent = tier.label;
        pBadge.className = `play-badge ${tier.cls}`;

        document.getElementById('heroSingle').classList.toggle('hidden', state.compare);
        document.getElementById('heroCompare').classList.toggle('hidden', !state.compare);

        document.getElementById('singleAvgFps').textContent = String(cur.avg);
        document.getElementById('singleLowFps').textContent = String(cur.low);
        document.getElementById('singleFrameTime').textContent = `${cur.ms} ms`;
        document.getElementById('singleBnLabel').textContent = cur.balance;
        document.getElementById('singleCpuCeil').textContent = `CPU Ceiling: ~${cur.cpuCeil} FPS`;
        document.getElementById('singleGpuCeil').textContent = `GPU Ceiling: ~${cur.gpuCeil} FPS`;

        document.getElementById('rulerRangeText').textContent = `1% Low: ${cur.low} · Avg: ${cur.avg} · Peak: ~${Math.round(cur.avg * 1.18)} FPS`;
        document.getElementById('rulerFillCur').style.width = `${Math.min(100, Math.round((cur.avg / 240) * 100))}%`;

        // Telemetry sidebar
        const pwr = getSystemPowerBreakdown(cpu1, gpu1, state.ram1);
        document.getElementById('telCpuName').textContent = shortHw(cpu1.name);
        document.getElementById('telGpuVram').textContent = `${gpu1.vram} GB`;
        document.getElementById('telGameVram').textContent = `~${cur.estVram} GB`;
        document.getElementById('telRam').textContent = `${state.ram1} GB`;
        document.getElementById('telCpuW').textContent = `~${pwr.cpuW} W`;
        document.getElementById('telGpuW').textContent = `~${pwr.gpuW} W`;
        document.getElementById('telSysW').textContent = `~${pwr.sysW} W`;
        document.getElementById('telTotalW').textContent = `~${pwr.totalW} W`;

        // Tips
        document.getElementById('tipsGameName').textContent = game.name;
        document.getElementById('tipsList').innerHTML = (game.tips || []).map((t, i) => `<li><span class="tip-idx">0${i + 1}</span><span>${esc(t)}</span></li>`).join('');

        // System requirements
        const req = getSystemReqs(game);
        const cpuOk = cpu1.score >= req.recCpu ? 'pass' : (cpu1.score >= req.minCpu ? 'min' : 'fail');
        const gpuOk = gpu1.score >= req.recGpu ? 'pass' : (gpu1.score >= req.minGpu ? 'min' : 'fail');
        const overall = (cpuOk === 'pass' && gpuOk === 'pass') ? { txt: 'Recommended', cls: 'req-pass' } : ((cpuOk === 'fail' || gpuOk === 'fail') ? { txt: 'Below Min', cls: 'req-fail' } : { txt: 'Minimum', cls: 'req-min' });
        const ob = document.getElementById('reqOverallBadge');
        ob.textContent = overall.txt; ob.className = `req-pill ${overall.cls}`;
        document.getElementById('sysReqList').innerHTML = `
          <div class="req-status-row"><span>CPU (${esc(shortHw(cpu1.name))})</span><span class="req-pill req-${cpuOk}">${cpuOk === 'pass' ? 'Rec' : (cpuOk === 'min' ? 'Min' : 'Low')}</span></div>
          <div class="req-status-row"><span>GPU (${esc(shortHw(gpu1.name))})</span><span class="req-pill req-${gpuOk}">${gpuOk === 'pass' ? 'Rec' : (gpuOk === 'min' ? 'Min' : 'Low')}</span></div>
          <div class="req-status-row"><span>RAM (${state.ram1} GB)</span><span class="req-pill ${state.ram1 >= req.recRam ? 'req-pass' : 'req-min'}">${state.ram1 >= req.recRam ? 'Rec' : 'Min'}</span></div>
        `;

        // 4x4 Matrix
        const resKeys = ['720p', '1080p', '1440p', '4k'];
        const qKeys = ['low', 'medium', 'high', 'ultra'];
        document.getElementById('fpsMatrixBody').innerHTML = resKeys.map(r => `
          <tr>
            <td class="matrix-row-label">${r.toUpperCase()}</td>
            ${qKeys.map(q => {
              const e = estimate(cpu1, gpu1, state.ram1, game, r, q, state.upscaling);
              const act = r === state.resolution && q === state.quality;
              return `<td><button type="button" class="matrix-cell-btn ${act ? 'active' : ''}" data-mres="${r}" data-mqual="${q}"><span class="matrix-fps-val">${e.avg}</span><span class="matrix-sub-val">${e.low} low</span></button></td>`;
            }).join('')}
          </tr>
        `).join('');
        document.querySelectorAll('[data-mres]').forEach(btn => {
          btn.addEventListener('click', () => { state.resolution = btn.dataset.mres; state.quality = btn.dataset.mqual; renderAll(); });
        });

        // Leaderboard
        document.getElementById('benchGameName').textContent = game.name;
        const isGpuMode = state.benchMode === 'gpu';
        const ids = isGpuMode ? BENCH_POPULAR_GPUS : BENCH_POPULAR_CPUS;
        const rows = ids.map(id => {
          const item = (isGpuMode ? GPUS : CPUS).find(x => x.id === id);
          if (!item) return null;
          const res = isGpuMode ? estimate(cpu1, item, state.ram1, game, state.resolution, state.quality, state.upscaling) : estimate(item, gpu1, state.ram1, game, state.resolution, state.quality, state.upscaling);
          return { item, fps: res.avg, isCur: item.id === (isGpuMode ? gpu1.id : cpu1.id) };
        }).filter(Boolean).sort((a, b) => (b.fps - a.fps) || (b.item.score - a.item.score));
        const maxFps = Math.max(1, rows[0] ? rows[0].fps : 100);
        document.getElementById('benchChartList').innerHTML = rows.map(r => `
          <div class="bench-row ${r.isCur ? 'is-current' : ''}">
            <div class="bench-hw-name">${esc(shortHw(r.item.name))}</div>
            <div class="bench-bar-track"><div class="bench-bar-fill" style="width:${Math.round((r.fps / maxFps) * 100)}%;"></div></div>
            <div class="bench-actions"><span class="bench-fps-num">${r.fps} FPS</span></div>
          </div>
        `).join('');

        // Auto-upgrade recommender
        const nextGpu = GPUS.find(g => g.score > gpu1.score + 20) || gpu1;
        const nextEst = estimate(cpu1, nextGpu, state.ram1, game, state.resolution, state.quality, state.upscaling);
        document.getElementById('autoUpTitle').textContent = nextGpu.name;
        document.getElementById('autoUpStats').innerHTML = `${cur.avg} FPS &rarr; <strong class="text-emerald">${nextEst.avg} FPS (+${Math.max(0, nextEst.avg - cur.avg)} FPS)</strong> · Est. ~$${getPartPrice(nextGpu.id, 'gpu').price}`;
        document.getElementById('autoUpAmzBtn').href = buildAmazonUrl(nextGpu.name, false);
        document.getElementById('autoUpCompareBtn').onclick = () => {
          state.cpu2 = cpu1.id; state.gpu2 = nextGpu.id; state.ram2 = state.ram1; state.compare = true; state.compareConsoleId = '';
          renderAllPickers(); renderAll();
        };
      }

      function renderLibrary(cpu1, gpu1) {
        const cats = ['All', ...Array.from(new Set(GAMES.map(g => g.category)))];
        const pillsEl = document.getElementById('libCatPills');
        if (pillsEl) {
          pillsEl.innerHTML = cats.map(c =>
            `<button type="button" class="filter-pill ${state.libCat === c ? 'active' : ''}" data-libcat="${esc(c)}">${esc(c)}</button>`
          ).join('');
          pillsEl.querySelectorAll('[data-libcat]').forEach(btn => {
            btn.addEventListener('click', () => {
              state.libCat = btn.dataset.libcat;
              renderLibrary(cpu1, gpu1);
            });
          });
        }

        const q = (state.libSearch || '').trim().toLowerCase();
        const filtered = GAMES.filter(g => {
          const matchCat = state.libCat === 'All' || g.category === state.libCat;
          const matchQ = !q || g.name.toLowerCase().includes(q) || g.category.toLowerCase().includes(q);
          return matchCat && matchQ;
        });

        document.getElementById('libCount').textContent = String(filtered.length);
        document.getElementById('libGrid').innerHTML = filtered.length
          ? filtered.map(g => {
              const e = estimate(cpu1, gpu1, state.ram1, g, state.resolution, state.quality, state.upscaling);
              const t = getPlayTier(e.avg);
              return `<tr class="clickable" data-libgame="${esc(g.id)}"><td><strong>${esc(g.name)}</strong></td><td class="mono text-muted">${esc(g.category)}</td><td class="mono text-emerald" style="font-weight:700;">${e.avg} FPS</td><td class="mono text-muted">${e.low} low · ${e.balance}</td><td style="text-align:right;"><span class="play-badge ${t.cls}">${t.label}</span></td></tr>`;
            }).join('')
          : `<tr><td colspan="5" class="mono text-muted" style="text-align:center;padding:18px;">No games match your filter.</td></tr>`;

        document.querySelectorAll('[data-libgame]').forEach(tr => {
          tr.addEventListener('click', () => { state.gameId = tr.dataset.libgame; state.viewMode = 'focused'; renderAllPickers(); renderAll(); });
        });
      }

      function renderWorth() {
        const wGameSel = document.getElementById('wGameSelect');
        if (wGameSel && wGameSel.options.length === 0) {
          wGameSel.innerHTML = GAMES.map(g => `<option value="${esc(g.id)}">${esc(g.name)}</option>`).join('');
          wGameSel.value = state.worthGameId;
        }
        const cpu1 = CPUS.find(c => c.id === state.cpu1) || CPUS[0];
        const gpu1 = GPUS.find(g => g.id === state.gpu1) || GPUS[0];
        const cpu2 = (state.worthScope === 'cpu' || state.worthScope === 'both') ? (CPUS.find(c => c.id === state.worthCpu) || cpu1) : cpu1;
        const gpu2 = (state.worthScope === 'gpu' || state.worthScope === 'both') ? (GPUS.find(g => g.id === state.worthGpu) || gpu1) : gpu1;
        const ram2 = state.worthScope === 'ram' ? state.worthRam : state.ram1;
        document.getElementById('wCurrentRigSummary').textContent = `Baseline: ${shortHw(cpu1.name)} + ${shortHw(gpu1.name)} · ${state.ram1}GB RAM`;
        document.getElementById('wCpuWrap').classList.toggle('hidden', !(state.worthScope === 'cpu' || state.worthScope === 'both'));
        document.getElementById('wGpuWrap').classList.toggle('hidden', !(state.worthScope === 'gpu' || state.worthScope === 'both'));
        document.getElementById('wRamWrap').classList.toggle('hidden', state.worthScope !== 'ram');

        if (wGameSel) wGameSel.classList.toggle('hidden', state.worthEval !== 'game');
        const evalGames = state.worthEval === 'game' ? [GAMES.find(g => g.id === state.worthGameId) || GAMES[0]] : GAMES;
        let sumC = 0, sumU = 0, sumLC = 0, sumLU = 0;
        const rows = evalGames.map(g => {
          const c = estimate(cpu1, gpu1, state.ram1, g, state.worthRes, state.worthQual, state.worthUp1);
          const u = estimate(cpu2, gpu2, ram2, g, state.worthRes, state.worthQual, state.worthUp2);
          sumC += c.avg; sumU += u.avg; sumLC += c.low; sumLU += u.low;
          return { g, c, u };
        });
        const avgC = Math.round(sumC / rows.length), avgU = Math.round(sumU / rows.length);
        const diff = avgU - avgC;
        const pct = avgC > 0 ? Math.round((diff / avgC) * 100) : 0;
        const score = Math.max(5, Math.min(98, 40 + pct));

        document.getElementById('wScoreNum').textContent = String(score);
        document.getElementById('wKpiGain').textContent = `${diff >= 0 ? '+' : ''}${diff} FPS`;
        document.getElementById('wKpiPct').textContent = `${pct >= 0 ? '+' : ''}${pct}%`;
        document.getElementById('wKpiLow').textContent = `${sumLU - sumLC >= 0 ? '+' : ''}${Math.round((sumLU - sumLC) / rows.length)} FPS`;
        document.getElementById('wGamesTable').innerHTML = rows.slice(0, 8).map(r => `<tr><td>${esc(r.g.name)}</td><td class="mono" style="text-align:right;">${r.c.avg}</td><td class="mono text-emerald" style="text-align:right;font-weight:700;">${r.u.avg}</td><td class="mono" style="text-align:right;">${r.u.avg - r.c.avg >= 0 ? '+' : ''}${r.u.avg - r.c.avg}</td><td style="text-align:right;"><span class="play-badge ${r.u.avg >= state.worthHz ? 'play-silky' : 'play-smooth'}">${r.u.avg >= state.worthHz ? 'Hits Hz' : 'Below Hz'}</span></td></tr>`).join('');
      }

      function renderBuilder() {
        const bGameSel = document.getElementById('bGameSelect');
        if (bGameSel && bGameSel.options.length === 0) {
          bGameSel.innerHTML = GAMES.map(g => `<option value="${esc(g.id)}">${esc(g.name)}</option>`).join('');
          bGameSel.value = state.gameId;
        }
        document.getElementById('bBudgetVal').textContent = `$${state.builderBudget.toLocaleString()}`;
        const budget = state.builderBudget;
        const ramGb = budget >= 1400 ? 32 : 16;
        const ramCost = ramGb === 32 ? 95 : 55;
        const platformCost = 140 + 85 + 75 + 80; // motherboard + storage + PSU + case
        const fixedCost = ramCost + platformCost;

        // GPU drives FPS most — give it the largest share of the spendable budget
        const spendable = Math.max(0, budget - fixedCost);
        const gpuCap = spendable * 0.6;
        const gpuPool = GPUS.filter(g =>
          (state.builderGpuBrand === 'Any' || g.vendor === state.builderGpuBrand) &&
          g.price <= gpuCap && g.score >= 88
        );
        let gpu = gpuPool.length ? gpuPool.reduce((best, g) => g.score > best.score ? g : best, gpuPool[0]) : GPUS[9];

        // CPU gets what remains after GPU + fixed costs; pick the best score that fits
        const cpuCap = Math.max(0, budget - fixedCost - gpu.price);
        const cpuPool = CPUS.filter(c =>
          (state.builderCpuBrand === 'Any' || c.vendor === state.builderCpuBrand) &&
          (state.builderSocket === 'Any' || c.socket === state.builderSocket) &&
          c.price <= cpuCap
        );
        const cpu = cpuPool.length ? cpuPool.reduce((best, c) => c.score > best.score ? c : best, cpuPool[0]) : CPUS[4];

        // If still meaningfully under budget, spend more on the GPU (biggest FPS impact)
        let total = cpu.price + gpu.price + fixedCost;
        if (total < budget * 0.85) {
          const maxGpuPrice = budget - fixedCost - cpu.price;
          const betterGpuPool = GPUS.filter(g =>
            (state.builderGpuBrand === 'Any' || g.vendor === state.builderGpuBrand) &&
            g.price <= maxGpuPrice && g.score > gpu.score && g.score >= 88
          );
          if (betterGpuPool.length) {
            const betterGpu = betterGpuPool.reduce((best, g) => g.score > best.score ? g : best, betterGpuPool[0]);
            const trialTotal = cpu.price + betterGpu.price + fixedCost;
            if (trialTotal <= budget) { gpu = betterGpu; total = trialTotal; }
          }
        }

        state.lastBuiltRig = { cpu, gpu, ramGb };
        document.getElementById('bTotalCost').textContent = `$${total.toLocaleString()}`;
        document.getElementById('bPartsList').innerHTML = `
          <tr><td class="mono text-muted">CPU</td><td><strong>${esc(cpu.name)}</strong></td><td class="mono" style="text-align:right;">${cpu.tdp || 65}W</td><td class="mono text-emerald" style="text-align:right;">~$${cpu.price}</td></tr>
          <tr><td class="mono text-muted">GPU</td><td><strong>${esc(gpu.name)}</strong></td><td class="mono" style="text-align:right;">${gpu.tdp || 160}W</td><td class="mono text-emerald" style="text-align:right;">~$${gpu.price}</td></tr>
          <tr><td class="mono text-muted">RAM</td><td><strong>${ramGb}GB Dual-Channel Kit</strong></td><td class="mono" style="text-align:right;">10W</td><td class="mono text-emerald" style="text-align:right;">~$${ramGb === 32 ? 95 : 55}</td></tr>
        `;
        const g = GAMES.find(x => x.id === state.gameId) || GAMES[0];
        const est = estimate(cpu, gpu, ramGb, g, state.builderRes, 'high', 'off');
        document.getElementById('bMainGameFps').textContent = `${g.name}: ${est.avg} FPS`;
        document.getElementById('bFpsStrip').innerHTML = GAMES.slice(0, 4).map(x => {
          const e = estimate(cpu, gpu, ramGb, x, state.builderRes, 'high', 'off');
          return `<div class="builder-fps-cell"><div class="stat-label">${esc(x.name)}</div><div class="mono text-emerald" style="font-size:18px;font-weight:700;margin-top:4px;">${e.avg} FPS</div></div>`;
        }).join('');
      }

      function syncGoogleSheetPrices() {
        console.warn('syncGoogleSheetPrices is not implemented — Google Sheet price sync is a stub.');
      }
      function downloadPriceSheetTemplate() {
        console.warn('downloadPriceSheetTemplate is not implemented — price sheet template download is a stub.');
      }

      /* =====================================================================
         5C-2. COMPARED PARTS VIEW (Dedicated Console-to-PC Equivalent Parts)
      ===================================================================== */
      function renderComparedParts() {
        const sel = document.getElementById('cmpConsoleSelect');
        if (sel && sel.options.length !== CONSOLE_PRESETS.length) {
          sel.innerHTML = CONSOLE_PRESETS.map(c => `<option value="${esc(c.id)}">${esc(c.name)}</option>`).join('');
        }
        const conId = state.compareConsoleId || CONSOLE_PRESETS[1].id; // Default to PlayStation 5
        const activeConsole = CONSOLE_PRESETS.find(c => c.id === conId) || CONSOLE_PRESETS[0];
        if (sel && sel.value !== activeConsole.id) sel.value = activeConsole.id;

        const eqCpu = CPUS.find(c => c.id === activeConsole.cpuId) || CPUS[0];
        const eqGpu = GPUS.find(g => g.id === activeConsole.gpuId) || GPUS[0];
        const eqRam = activeConsole.ram;
        const eqPwr = getSystemPowerBreakdown(eqCpu, eqGpu, eqRam);
        const cpuPrice = getPartPrice(eqCpu.id, 'cpu').price;
        const gpuPrice = getPartPrice(eqGpu.id, 'gpu').price;

        document.getElementById('cmpPartsModeBadge').textContent = 'Console Equivalent PC Parts';
        document.getElementById('cmpPartsResBadge').textContent = `${eqRam}GB Unified / RAM`;
        document.getElementById('cmpPartsTitle').textContent = `${activeConsole.name} — Equivalent PC Parts`;
        document.getElementById('cmpPartsSub').textContent = `Closest real-world desktop PC parts used to match ${activeConsole.name} performance.`;
        document.getElementById('cmpPartsTableTag').textContent = `CONSOLE HARDWARE → PC EQUIVALENT · ${activeConsole.name.toUpperCase()}`;

        const conNote = document.getElementById('cmpPartsConsoleNote');
        conNote.classList.remove('hidden');
        conNote.innerHTML = `<strong>${esc(activeConsole.name)} Specs:</strong> ${esc(activeConsole.spec)}<br/><span class="mono text-muted" style="font-size:11px;">Consoles use custom APUs and unified memory — the rig card and table below show the closest desktop PC equivalent build.</span>`;

        // Populate the Equivalent PC Rig Card with live FPS telemetry for the active game
        const activeGame = GAMES.find(g => g.id === state.gameId) || GAMES[0];
        const eqEst = estimate(eqCpu, eqGpu, eqRam, activeGame, state.resolution, state.quality, activeConsole.up);
        const eqTier = getPlayTier(eqEst.avg);
        const apiLabel = state.renderApi === 'perf' ? 'Perf Mode' : state.renderApi.toUpperCase();

        document.getElementById('cmpRigSpecShort').textContent = `${shortHw(eqCpu.name)} / ${shortHw(eqGpu.name)} · ${eqRam}GB`;
        const rigBadge = document.getElementById('cmpRigPlayBadge');
        rigBadge.textContent = eqTier.label;
        rigBadge.className = `play-badge ${eqTier.cls}`;
        document.getElementById('cmpRigGameName').textContent = activeGame.name;
        document.getElementById('cmpRigMode').textContent = `${state.resolution.toUpperCase()} · ${state.quality.toUpperCase()} · ${activeConsole.up === 'off' ? 'Native' : activeConsole.up} · ${apiLabel}`;
        document.getElementById('cmpRigFps').textContent = String(eqEst.avg);
        document.getElementById('cmpRigLow').textContent = `${eqEst.low} FPS`;
        document.getElementById('cmpRigMs').textContent = `${eqEst.ms} ms`;
        document.getElementById('cmpRigBn').textContent = eqEst.balance;
        document.getElementById('cmpRigCpuName').textContent = eqCpu.name;
        document.getElementById('cmpRigCpuMeta').textContent = `${eqCpu.socket || 'Desktop'} • ${eqCpu.cores || 6}C • Idx ${eqCpu.score} • ~${eqPwr.cpuW}W`;
        document.getElementById('cmpRigGpuName').textContent = eqGpu.name;
        document.getElementById('cmpRigGpuMeta').textContent = `${eqGpu.vram}GB VRAM • Idx ${eqGpu.score} • ~${eqPwr.gpuW}W`;
        document.getElementById('cmpRigRam').textContent = `${eqRam} GB`;
        document.getElementById('cmpRigUpPwr').textContent = `${activeConsole.up === 'off' ? 'Native' : activeConsole.up.charAt(0).toUpperCase() + activeConsole.up.slice(1)} • ~${eqPwr.totalW}W (${eqPwr.recPsu}W PSU)`;
        document.getElementById('cmpRigAmzCpu').href = buildAmazonUrl(eqCpu.name, false);
        document.getElementById('cmpRigAmzGpu').href = buildAmazonUrl(eqGpu.name, false);

        const rows = [
          {
            label: 'CPU',
            part: `${esc(eqCpu.name)} <a class="amz-link-inline" href="${buildAmazonUrl(eqCpu.name, false)}" target="_blank" rel="noopener noreferrer sponsored">Amazon &nearr;</a>`,
            note: `Score ${eqCpu.score} • ~${eqPwr.cpuW}W load`,
            price: `~$${cpuPrice.toLocaleString()}`
          },
          {
            label: 'GPU',
            part: `${esc(eqGpu.name)} <a class="amz-link-inline" href="${buildAmazonUrl(eqGpu.name, false)}" target="_blank" rel="noopener noreferrer sponsored">Amazon &nearr;</a>`,
            note: `Score ${eqGpu.score} • ${eqGpu.vram}GB VRAM • ${eqPwr.gpuW ? `~${eqPwr.gpuW}W` : 'Integrated'}`,
            price: `~$${gpuPrice.toLocaleString()}`
          },
          {
            label: 'VRAM',
            part: `${eqGpu.vram} GB`,
            note: 'Matched to console memory budget for textures & ray tracing',
            price: 'Included w/ GPU'
          },
          {
            label: 'System RAM',
            part: `${eqRam} GB`,
            note: 'Equivalent desktop RAM capacity',
            price: eqRam >= 24 ? '~$75' : (eqRam >= 16 ? '~$42' : '~$30')
          },
          {
            label: 'Upscaling',
            part: activeConsole.up === 'off' ? 'Native (Off)' : `${activeConsole.up.charAt(0).toUpperCase() + activeConsole.up.slice(1)}`,
            note: 'Typical dynamic resolution / upscaling target on console',
            price: '—'
          },
          {
            label: 'Est. PC Power Draw',
            part: `~${eqPwr.totalW} W Peak`,
            note: eqPwr.isLaptop ? 'Compact APU envelope' : `Recommended desktop PSU: ${eqPwr.recPsu}W+`,
            price: '—'
          }
        ];

        document.getElementById('cmpPartsTableBody').innerHTML = rows.map(r => `
          <tr>
            <td class="mono text-muted" style="font-size:11px;font-weight:700;">${r.label}</td>
            <td style="font-weight:700;">${r.part}</td>
            <td class="text-muted" style="font-size:12px;">${esc(r.note)}</td>
            <td class="mono text-emerald" style="text-align:right;font-weight:700;">${r.price}</td>
          </tr>
        `).join('');
      }

      /* =====================================================================
         5D. SAVED PCs MANAGER (Name, Save, Load, Compare, Rename, Delete)
      ===================================================================== */
      function persistSavedPcs() {
        try {
          localStorage.setItem('str1kers_saved_pcs', JSON.stringify(state.savedPcs));
        } catch (_) {}
        if (!cloudUser || !firestore || !cloudSavedPcsReady || state.loadingCloudSavedPcs) return;
        const changed = state.savedPcs.filter(pc => !state.syncedSavedPcJson || state.syncedSavedPcJson[pc.id] !== JSON.stringify(pc));
        const removed = state.syncedSavedPcIds ? [...state.syncedSavedPcIds].filter(id => !state.savedPcs.some(pc => pc.id === id)) : [];
        savedPcsWriteQueue = savedPcsWriteQueue.then(async () => {
          const { doc, setDoc, deleteDoc } = firebaseModules.firestore;
          const activeUser = cloudUser;
          if (!activeUser || !cloudSavedPcsReady) return;
          const activeUid = activeUser.uid;
          if (changed.length === 0 && removed.length === 0) return;
          const collectionPath = `users/${activeUid}/builds`;
          await Promise.all(changed.map(pc => setDoc(doc(firestore, collectionPath, pc.id), validateSavedPc(pc))));
          await Promise.all(removed.map(id => deleteDoc(doc(firestore, collectionPath, id))));
          if (cloudUser !== activeUser) return;
          if (!state.syncedSavedPcIds) state.syncedSavedPcIds = new Set();
          if (!state.syncedSavedPcJson) state.syncedSavedPcJson = {};
          changed.forEach(pc => { state.syncedSavedPcIds.add(pc.id); state.syncedSavedPcJson[pc.id] = JSON.stringify(pc); });
          removed.forEach(id => { state.syncedSavedPcIds.delete(id); delete state.syncedSavedPcJson[id]; });
        }).catch(error => {
          console.error('Saved build cloud sync failed:', error);
          showSavedPcError('Cloud sync failed. Your changes remain saved in this browser.');
        });
      }

      function showSavedPcError(message) {
        const err = document.getElementById('savePcError');
        if (!err) return;
        err.textContent = message;
        err.classList.remove('hidden');
      }

      function validateSavedPc(pc) {
        const resolutions = ['720p', '1080p', '1440p', '4k'];
        const qualities = ['low', 'medium', 'high', 'ultra'];
        if (!pc || typeof pc.id !== 'string' || !/^pc-[a-zA-Z0-9-]{1,80}$/.test(pc.id)) throw new Error('Invalid saved build ID.');
        if (typeof pc.name !== 'string' || !pc.name.trim() || pc.name.length > 50) throw new Error('Invalid saved build name.');
        if (typeof pc.cpuId !== 'string' || pc.cpuId.length > 100 || typeof pc.gpuId !== 'string' || pc.gpuId.length > 100) throw new Error('Invalid saved build parts.');
        if (!Number.isInteger(Number(pc.ram)) || Number(pc.ram) < 1 || Number(pc.ram) > 1024) throw new Error('Invalid saved build memory.');
        if (!resolutions.includes(pc.resolution) || !qualities.includes(pc.quality)) throw new Error('Invalid saved build settings.');
        if (!['off', 'quality', 'balanced', 'performance'].includes(pc.upscaling)) throw new Error('Invalid saved build upscaling.');
        if (!Number.isSafeInteger(Number(pc.savedAt)) || Number(pc.savedAt) < 0) throw new Error('Invalid saved build timestamp.');
        if (pc.customCpu && (pc.customCpu.id !== pc.cpuId || typeof pc.customCpu.name !== 'string' || pc.customCpu.name.length > 100)) throw new Error('Invalid saved custom CPU.');
        if (pc.customGpu && (pc.customGpu.id !== pc.gpuId || typeof pc.customGpu.name !== 'string' || pc.customGpu.name.length > 100)) throw new Error('Invalid saved custom GPU.');
        return pc;
      }

      function applyTheme() {
        const mode = state.themeMode;
        const html = document.documentElement;
        let resolved = mode;
        if (mode === 'system') {
          resolved = window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
        }
        if (resolved === 'light') html.setAttribute('data-theme', 'light');
        else html.removeAttribute('data-theme');
        try { localStorage.setItem('str1kers_theme', mode); } catch (_) {}
        updateThemeSegButtons();
      }

      function updateThemeSegButtons() {
        document.querySelectorAll('#settingsModal [data-theme]').forEach(btn => {
          btn.classList.toggle('active', btn.dataset.theme === state.themeMode);
        });
      }

      const themeMedia = window.matchMedia('(prefers-color-scheme: dark)');
      themeMedia.addEventListener('change', () => {
        if (state.themeMode === 'system') applyTheme();
      });

      function updateSettingsAccountUi() {
        const signedIn = Boolean(cloudUser);
        const status = document.getElementById('settingsAccountStatus');
        const signIn = document.getElementById('settingsSignInBtn');
        const signOut = document.getElementById('settingsSignOutBtn');
        if (status) status.textContent = firebaseReady ? (signedIn ? `Signed in as ${cloudUser.email || cloudUser.displayName || 'Google account'}` : 'Signed out · saves stay in this browser') : 'Firebase not configured · local-only saves';
        if (signIn) signIn.classList.toggle('hidden', signedIn || !firebaseReady);
        if (signOut) signOut.classList.toggle('hidden', !signedIn);
      }

      function updateSavedPcAuthUi() {
        const signedIn = Boolean(cloudUser);
        const status = document.getElementById('savedPcsAuthStatus');
        const signIn = document.getElementById('googleSignInBtn');
        const signOut = document.getElementById('googleSignOutBtn');
        const title = document.getElementById('savedPcsListTitle');
        if (status) status.textContent = firebaseReady ? (signedIn ? `Signed in as ${cloudUser.email || cloudUser.displayName || 'Google account'}` : 'Signed out · saves stay in this browser') : 'Firebase not configured · local-only saves';
        if (signIn) signIn.classList.toggle('hidden', signedIn || !firebaseReady);
        if (signOut) signOut.classList.toggle('hidden', !signedIn);
        if (title) title.textContent = signedIn ? 'Your Cloud-Synced Saved Rigs' : 'Your Saved Rigs (Stored in Browser)';
      }

      async function startCloudSavedPcsSync(user, importLocal) {
        if (savedPcsUnsubscribe) savedPcsUnsubscribe();
        cloudSavedPcsReady = false;
        cloudUser = user;
        state.loadingCloudSavedPcs = true;
        const { collection, doc, getDocs, onSnapshot, setDoc } = firebaseModules.firestore;
        const buildsRef = collection(firestore, `users/${user.uid}/builds`);

        // Reads whatever is currently persisted in this browser. Local saved PCs are
        // the source of truth — updating/reloading the website must never delete
        // them just because the cloud copy is empty or out of date.
        const readLocalBuilds = () => {
          try { return JSON.parse(localStorage.getItem('str1kers_saved_pcs') || '[]'); } catch (_) { return []; }
        };

        const applyMergedBuilds = (builds) => {
          state.savedPcs = builds;
          state.syncedSavedPcIds = new Set(builds.map(pc => pc.id));
          state.syncedSavedPcJson = Object.fromEntries(builds.map(pc => [pc.id, JSON.stringify(pc)]));
          try { localStorage.setItem('str1kers_saved_pcs', JSON.stringify(builds)); } catch (_) {}
          cloudSavedPcsReady = true;
          state.loadingCloudSavedPcs = false;
          updateSavedPcAuthUi();
          renderSavedPcsModal();
        };

        const existing = await getDocs(buildsRef);
        if (cloudUser !== user) return;
        const cloudBuilds = existing.docs.map(snapshot => validateSavedPc({ ...snapshot.data(), id: snapshot.id }));

        // Merge: keep every local build, then add builds that exist only in the cloud.
        // Never replace local saves with cloud saves — that wiped saved PCs on every
        // page reload while signed in, including right after a website update.
        const localBuilds = readLocalBuilds();
        const localById = new Map(localBuilds.map(pc => [pc.id, pc]));
        const merged = [...localBuilds];
        cloudBuilds.forEach(pc => { if (!localById.has(pc.id)) merged.push(pc); });

        const cloudIds = new Set(cloudBuilds.map(pc => pc.id));
        const importBuilds = importLocal && Array.isArray(localBuilds) ? localBuilds.filter(pc => !cloudIds.has(pc.id)).map(pc => {
          const id = `pc-${String(pc.id).replace(/^pc-/, '')}`;
          return validateSavedPc({ ...pc, id, savedAt: Number(pc.savedAt) || Date.now() });
        }) : [];
        if (importBuilds.length) {
          await Promise.all(importBuilds.map(pc => setDoc(doc(firestore, `users/${user.uid}/builds`, pc.id), pc)));
          if (cloudUser !== user) return;
          // Imported builds were already local, so `merged` already includes them.
        }
        if (cloudUser !== user) return;
        applyMergedBuilds(merged);

        savedPcsUnsubscribe = onSnapshot(buildsRef, snapshot => {
          if (cloudUser !== user) return;
          const builds = snapshot.docs.map(item => validateSavedPc({ ...item.data(), id: item.id }));
          // Merge live cloud changes too: local-only builds stay, cloud-only builds arrive.
          const current = readLocalBuilds();
          const currentById = new Map(current.map(pc => [pc.id, pc]));
          const synced = [...current];
          builds.forEach(pc => { if (!currentById.has(pc.id)) synced.push(pc); });
          applyMergedBuilds(synced);
        }, error => {
          console.error('Saved build listener failed:', error);
          showSavedPcError('Could not load cloud builds. Check your Firebase setup and Firestore rules.');
        });
        updateSavedPcAuthUi();
        renderSavedPcsModal();
      }

      async function initializeFirebaseSavedPcs() {
        if (!firebaseReady) { updateSavedPcAuthUi(); return; }
        try {
          const [app, auth, firestoreModule] = await Promise.all([
            import('https://www.gstatic.com/firebasejs/11.10.0/firebase-app.js'),
            import('https://www.gstatic.com/firebasejs/11.10.0/firebase-auth.js'),
            import('https://www.gstatic.com/firebasejs/11.10.0/firebase-firestore.js')
          ]);
          firebaseModules.auth = auth;
          firebaseModules.firestore = firestoreModule;
          const firebaseApp = app.initializeApp(FIREBASE_CONFIG);
          firebaseAuth = auth.getAuth(firebaseApp);
          firestore = firestoreModule.getFirestore(firebaseApp);
          auth.onAuthStateChanged(firebaseAuth, user => {
            cloudUser = user;
            updateSavedPcAuthUi();
            if (user) {
              // Never auto-prompt on page load — local saved PCs are the source of truth
              // and are merged into the cloud copy automatically. The Import Backup
              // button in Saved PCs lets users import manually whenever they want.
              startCloudSavedPcsSync(user, false).catch(error => {
                console.error('Cloud saved builds failed to load:', error);
                state.loadingCloudSavedPcs = false;
                showSavedPcError('Could not load cloud builds. Check your Firebase setup and Firestore rules.');
              });
            } else {
              cloudSavedPcsReady = false;
              state.syncedSavedPcIds = null;
              state.syncedSavedPcJson = null;
              if (savedPcsUnsubscribe) { savedPcsUnsubscribe(); savedPcsUnsubscribe = null; }
              // Return to local-only saves without clobbering the local backup.
              state.savedPcs = (() => { try { return JSON.parse(localStorage.getItem('str1kers_saved_pcs') || '[]'); } catch (_) { return []; } })();
              updateSavedPcAuthUi();
              renderSavedPcsModal();
            }
            firstAuthState = false;
          });
        } catch (error) {
          console.error('Firebase initialization failed:', error);
          showSavedPcError('Firebase could not initialize. Local saves still work.');
        }
      }

      function getRigSnapshot(source) {
        let cpuId = state.cpu1;
        let gpuId = state.gpu1;
        let ram = state.ram1;
        let upscaling = state.upscaling;
        let resolution = state.resolution;
        let quality = state.quality;

        if (source === 'upgrade') {
          cpuId = state.cpu2;
          gpuId = state.gpu2;
          ram = state.ram2;
          upscaling = state.upscaling2;
        } else if (source === 'builder' && state.lastBuiltRig) {
          cpuId = state.lastBuiltRig.cpu.id;
          gpuId = state.lastBuiltRig.gpu.id;
          ram = state.lastBuiltRig.ramGb;
          resolution = state.builderRes;
          quality = 'high';
        }

        const cpuObj = CPUS.find(c => c.id === cpuId) || CPUS[0];
        const gpuObj = GPUS.find(g => g.id === gpuId) || GPUS[0];

        return {
          cpuId: cpuObj.id,
          gpuId: gpuObj.id,
          cpuName: cpuObj.name,
          gpuName: gpuObj.name,
          ram,
          upscaling,
          resolution,
          quality,
          // Store custom part definitions so saved custom parts survive page reloads
          customCpu: String(cpuObj.id).startsWith('custom-') ? { ...cpuObj } : null,
          customGpu: String(gpuObj.id).startsWith('custom-') ? { ...gpuObj } : null
        };
      }

      function openSavedPcsModal(source) {
        state.openPicker = null;
        renderAllPickers();
        state.saveSource = source || (state.viewMode === 'builder' ? 'builder' : 'current');
        state.renamingPcId = null;
        const err = document.getElementById('savePcError');
        if (err) err.classList.add('hidden');
        renderSavedPcsModal();
        document.getElementById('savedPcsModal').classList.remove('hidden');
        const inp = document.getElementById('savePcNameInput');
        if (inp) { inp.value = ''; inp.focus(); }
      }

      function loadSavedPc(pc, target) {
        if (!pc) return;
        // Restore custom CPU/GPU into catalogs if they are not already loaded
        if (pc.customCpu && !CPUS.some(c => c.id === pc.customCpu.id)) {
          CPUS.unshift({ ...pc.customCpu });
        }
        if (pc.customGpu && !GPUS.some(g => g.id === pc.customGpu.id)) {
          GPUS.unshift({ ...pc.customGpu });
        }

        const openFocused = () => {
          if (!document.getElementById('focusedView')) { saveState(); location.href = '../Focused-All-Games/'; return false; }
          return true;
        };
        const openWorth = () => {
          if (!document.getElementById('worthView')) { saveState(); location.href = '../worth-upgrade/'; return false; }
          return true;
        };

        if (target === 'upgrade') {
          state.cpu2 = pc.cpuId;
          state.gpu2 = pc.gpuId;
          state.ram2 = pc.ram || 16;
          state.upscaling2 = pc.upscaling || 'off';
          state.compare = true;
          document.getElementById('ram2Select').value = String(state.ram2);
          if (!openFocused()) return;
          state.viewMode = 'focused';
        } else if (target === 'worth') {
          // Load saved PC as the baseline Current Rig and jump straight into Worth Upgrading?
          state.cpu1 = pc.cpuId;
          state.gpu1 = pc.gpuId;
          state.ram1 = pc.ram || 16;
          state.upscaling = pc.upscaling || 'off';
          if (pc.resolution) state.resolution = pc.resolution;
          if (pc.quality) state.quality = pc.quality;
          document.getElementById('ram1Select').value = String(state.ram1);
          state.worthPriceManual = false;
          if (!openWorth()) return;
          state.viewMode = 'worth';
        } else {
          state.cpu1 = pc.cpuId;
          state.gpu1 = pc.gpuId;
          state.ram1 = pc.ram || 16;
          state.upscaling = pc.upscaling || 'off';
          if (pc.resolution) state.resolution = pc.resolution;
          if (pc.quality) state.quality = pc.quality;
          document.getElementById('ram1Select').value = String(state.ram1);
          if (!openFocused()) return;
          state.viewMode = 'focused';
        }

        document.getElementById('savedPcsModal').classList.add('hidden');
        renderAllPickers();
        renderAll();
        window.scrollTo({ top: 0, behavior: 'smooth' });
      }

      function renderSavedPcsModal() {
        document.querySelectorAll('[data-savesrc]').forEach(b => {
          b.classList.toggle('active', b.dataset.savesrc === state.saveSource);
        });

        const snap = getRigSnapshot(state.saveSource);
        const prevEl = document.getElementById('saveRigPreview');
        if (prevEl) {
          prevEl.textContent = `${shortHw(snap.cpuName)} + ${shortHw(snap.gpuName)} · ${snap.ram}GB RAM · ${snap.resolution.toUpperCase()} ${snap.quality.charAt(0).toUpperCase() + snap.quality.slice(1)}`;
        }

        const countEl = document.getElementById('savedPcsModalCount');
        if (countEl) countEl.textContent = `${state.savedPcs.length} saved`;

        const listEl = document.getElementById('savedPcsList');
        if (!listEl) return;

        updateSavedPcAuthUi();
        if (state.savedPcs.length === 0) {
          listEl.innerHTML = `<div class="mono text-muted" style="text-align:center;padding:22px 12px;border:1px dashed var(--border-strong);border-radius:var(--radius-sm);font-size:12px;">No saved PCs yet. Give your rig a name above and click Save PC.</div>`;
          return;
        }

        listEl.innerHTML = state.savedPcs.map(pc => {
          const isRenaming = state.renamingPcId === pc.id;
          const dateStr = pc.savedAt ? new Date(pc.savedAt).toLocaleDateString() : '';
          return `
            <div class="saved-pc-item">
              <div class="space-between" style="align-items:flex-start;">
                <div style="flex:1;min-width:0;">
                  ${isRenaming ? `
                    <div class="flex-row" style="gap:6px;">
                      <input type="text" class="text-input" data-rename-input="${esc(pc.id)}" value="${esc(pc.name)}" maxlength="50" style="height:30px;font-size:12px;flex:1;" />
                      <button type="button" class="saved-pc-btn primary" data-rename-save="${esc(pc.id)}">Save</button>
                      <button type="button" class="saved-pc-btn" data-rename-cancel="1">Cancel</button>
                    </div>
                  ` : `
                    <div style="font-weight:700;font-size:14px;color:var(--text);">${esc(pc.name)}</div>
                  `}
                  <div class="mono text-muted" style="font-size:11px;margin-top:3px;">
                    ${esc(shortHw(pc.cpuName))} + ${esc(shortHw(pc.gpuName))} · ${pc.ram}GB RAM
                  </div>
                </div>
                ${dateStr ? `<span class="mono text-muted" style="font-size:10px;flex-shrink:0;">${esc(dateStr)}</span>` : ''}
              </div>
              <div class="saved-pc-actions">
                <button type="button" class="saved-pc-btn primary" data-load-cur="${esc(pc.id)}">Load as Current</button>
                <button type="button" class="saved-pc-btn" data-upgrade-pc="${esc(pc.id)}">Upgrade PC</button>
                <button type="button" class="saved-pc-btn" data-load-up="${esc(pc.id)}">Compare as Upgrade</button>
                ${!isRenaming ? `<button type="button" class="saved-pc-btn" data-rename-pc="${esc(pc.id)}">Rename</button>` : ''}
                <button type="button" class="saved-pc-btn danger" style="margin-left:auto;" data-delete-pc="${esc(pc.id)}">Delete</button>
              </div>
            </div>
          `;
        }).join('');

        listEl.querySelectorAll('[data-load-cur]').forEach(btn => {
          btn.addEventListener('click', () => {
            const pc = state.savedPcs.find(p => p.id === btn.dataset.loadCur);
            loadSavedPc(pc, 'current');
          });
        });

        listEl.querySelectorAll('[data-upgrade-pc]').forEach(btn => {
          btn.addEventListener('click', () => {
            const pc = state.savedPcs.find(p => p.id === btn.dataset.upgradePc);
            loadSavedPc(pc, 'worth');
          });
        });

        listEl.querySelectorAll('[data-load-up]').forEach(btn => {
          btn.addEventListener('click', () => {
            const pc = state.savedPcs.find(p => p.id === btn.dataset.loadUp);
            loadSavedPc(pc, 'upgrade');
          });
        });

        listEl.querySelectorAll('[data-rename-pc]').forEach(btn => {
          btn.addEventListener('click', () => {
            state.renamingPcId = btn.dataset.renamePc;
            renderSavedPcsModal();
            const inp = listEl.querySelector(`[data-rename-input="${state.renamingPcId}"]`);
            if (inp) { inp.focus(); inp.select(); }
          });
        });

        listEl.querySelectorAll('[data-rename-save]').forEach(btn => {
          btn.addEventListener('click', () => {
            const id = btn.dataset.renameSave;
            const inp = listEl.querySelector(`[data-rename-input="${id}"]`);
            const nextName = inp ? inp.value.trim() : '';
            if (nextName) {
              const pc = state.savedPcs.find(p => p.id === id);
              if (pc) pc.name = nextName;
              persistSavedPcs();
            }
            state.renamingPcId = null;
            renderSavedPcsModal();
          });
        });

        listEl.querySelectorAll('[data-rename-cancel]').forEach(btn => {
          btn.addEventListener('click', () => {
            state.renamingPcId = null;
            renderSavedPcsModal();
          });
        });

        listEl.querySelectorAll('[data-delete-pc]').forEach(btn => {
          btn.addEventListener('click', () => {
            const id = btn.dataset.deletePc;
            state.savedPcs = state.savedPcs.filter(p => p.id !== id);
            persistSavedPcs();
            syncControls();
            renderSavedPcsModal();
          });
        });
      }

      /* =====================================================================
         6. EVENT WIRING & MODALS
      ===================================================================== */
      function bindEvents() {
        const pageOfView = {
          focused: '../Focused-All-Games/',
          library: '../Focused-All-Games/?view=library',
          compared: '../Console-Parts/',
          worth: '../worth-upgrade/',
          builder: '../PC-Build-Finder/',
        };
        const bindViewBtn = (id, view) => {
          const btn = document.getElementById(id);
          const onSamePage = !!document.getElementById(view + 'View');
          if (onSamePage) {
            btn.addEventListener('click', () => {
              state.viewMode = view;
              if (view === 'worth') renderAllPickers();
              renderAll();
            });
          } else {
            btn.addEventListener('click', () => {
              saveState();
              location.href = pageOfView[view];
            });
          }
        };
        bindViewBtn('viewFocusedBtn', 'focused');
        bindViewBtn('viewLibraryBtn', 'library');
        bindViewBtn('viewComparedBtn', 'compared');
        bindViewBtn('viewWorthBtn', 'worth');
        bindViewBtn('viewBuilderBtn', 'builder');

        /* =====================================================================
           Worth Upgrading tab bindings
        ===================================================================== */
        if (document.getElementById('worthView')) {
        document.querySelectorAll('[data-wscope]').forEach(btn => {
          btn.addEventListener('click', () => {
            state.worthScope = btn.dataset.wscope;
            document.querySelectorAll('[data-wscope]').forEach(b => b.classList.toggle('active', b === btn));
            renderAllPickers();
            renderAll();
          });
        });

        document.getElementById('wRamSelect').addEventListener('change', e => {
          state.worthRam = parseInt(e.target.value, 10);
          renderAll();
        });

        document.getElementById('wPriceInput').addEventListener('input', e => {
          const v = parseInt(e.target.value, 10) || 0;
          state.worthPrice = v;
          state.worthPriceManual = true;
          renderAll();
        });

        document.getElementById('wResetPriceBtn').addEventListener('click', () => {
          state.worthPriceManual = false;
          const gpu = GPUS.find(g => g.id === state.worthGpu) || GPUS[0];
          const el = document.getElementById('wPriceInput');
          if (el) el.value = String(gpu.price);
          renderAll();
        });

        document.getElementById('wAvgToggleBtn').addEventListener('click', () => {
          const box = document.getElementById('wAvgBox');
          if (box) box.classList.toggle('hidden');
        });

        document.getElementById('wAvgApplyBtn').addEventListener('click', () => {
          const inp = document.getElementById('wAvgPricesInput');
          const vals = inp.value.split(/[,\s]+/).map(v => parseInt(v, 10)).filter(v => v > 0);
          if (vals.length < 2) { showSavedPcError('Enter at least 2 prices.'); return; }
          const avg = Math.round(vals.reduce((a, b) => a + b, 0) / vals.length);
          state.worthPrice = avg;
          state.worthPriceManual = true;
          document.getElementById('wPriceInput').value = String(avg);
          document.getElementById('wAvgPreview').textContent = `Averaged ${vals.length} prices → ~$${avg}`;
          renderAll();
        });

        document.getElementById('wPsuSelect').addEventListener('change', () => { renderAll(); });

        document.querySelectorAll('[data-whz]').forEach(btn => {
          btn.addEventListener('click', () => {
            state.worthHz = parseInt(btn.dataset.whz, 10);
            document.querySelectorAll('[data-whz]').forEach(b => b.classList.toggle('active', b === btn));
            renderAll();
          });
        });

        document.querySelectorAll('[data-weval]').forEach(btn => {
          btn.addEventListener('click', () => {
            state.worthEval = btn.dataset.weval;
            document.querySelectorAll('[data-weval]').forEach(b => b.classList.toggle('active', b === btn));
            const sel = document.getElementById('wGameSelect');
            if (sel) sel.classList.toggle('hidden', state.worthEval !== 'game');
            renderAll();
          });
        });

        document.getElementById('wGameSelect').addEventListener('change', e => {
          state.worthGameId = e.target.value;
          renderAll();
        });

        document.getElementById('wResSelect').addEventListener('change', e => {
          state.worthRes = e.target.value;
          renderAll();
        });

        document.getElementById('wQualSelect').addEventListener('change', e => {
          state.worthQual = e.target.value;
          renderAll();
        });

        document.querySelectorAll('[data-wup]').forEach(btn => {
          btn.addEventListener('click', () => {
            state.worthUp1 = btn.dataset.wup;
            document.querySelectorAll('[data-wup]').forEach(b => b.classList.toggle('active', b === btn));
            renderAll();
          });
        });

        document.querySelectorAll('[data-wup2]').forEach(btn => {
          btn.addEventListener('click', () => {
            state.worthUp2 = btn.dataset.wup2;
            document.querySelectorAll('[data-wup2]').forEach(b => b.classList.toggle('active-emerald', b === btn));
            renderAll();
          });
        });

        document.getElementById('wOpenCompareBtn').addEventListener('click', () => {
          state.compare = true;
          if (!document.getElementById('focusedView')) { saveState(); location.href = '../Focused-All-Games/'; return; }
          state.viewMode = 'focused';
          renderAllPickers();
          renderAll();
        });
        }

        /* =====================================================================
           PC Build Finder tab bindings
        ===================================================================== */
        const bBudgetSlider = document.getElementById('bBudgetSlider');
        const bBudgetVal = document.getElementById('bBudgetVal');
        if (bBudgetSlider && bBudgetVal) {
          bBudgetSlider.addEventListener('input', e => {
            state.builderBudget = parseInt(e.target.value, 10);
            bBudgetVal.textContent = `$${state.builderBudget.toLocaleString()}`;
            document.querySelectorAll('[data-bbudget]').forEach(b => b.classList.toggle('active', false));
            renderAll();
          });
        }

        document.querySelectorAll('[data-bbudget]').forEach(btn => {
          btn.addEventListener('click', () => {
            const v = parseInt(btn.dataset.bbudget, 10);
            state.builderBudget = v;
            if (bBudgetSlider) bBudgetSlider.value = v;
            if (bBudgetVal) bBudgetVal.textContent = `$${v.toLocaleString()}`;
            document.querySelectorAll('[data-bbudget]').forEach(b => b.classList.toggle('active', b === btn));
            renderAll();
          });
        });

        document.querySelectorAll('[data-bcpu]').forEach(btn => {
          btn.addEventListener('click', () => {
            state.builderCpuBrand = btn.dataset.bcpu;
            document.querySelectorAll('[data-bcpu]').forEach(b => b.classList.toggle('active', b === btn));
            renderAll();
          });
        });

        document.querySelectorAll('[data-bsocket]').forEach(btn => {
          btn.addEventListener('click', () => {
            state.builderSocket = btn.dataset.bsocket;
            document.querySelectorAll('[data-bsocket]').forEach(b => b.classList.toggle('active', b === btn));
            renderAll();
          });
        });

        document.querySelectorAll('[data-bgpu]').forEach(btn => {
          btn.addEventListener('click', () => {
            state.builderGpuBrand = btn.dataset.bgpu;
            document.querySelectorAll('[data-bgpu]').forEach(b => b.classList.toggle('active', b === btn));
            renderAll();
          });
        });

        document.querySelectorAll('[data-bres]').forEach(btn => {
          btn.addEventListener('click', () => {
            state.builderRes = btn.dataset.bres;
            document.querySelectorAll('[data-bres]').forEach(b => b.classList.toggle('active', b === btn));
            renderAll();
          });
        });

        document.querySelectorAll('[data-bfocus]').forEach(btn => {
          btn.addEventListener('click', () => {
            document.querySelectorAll('[data-bfocus]').forEach(b => b.classList.toggle('active', b === btn));
            renderAll();
          });
        });

        if (document.getElementById('bGameSelect')) {
        document.getElementById('bGameSelect').addEventListener('change', e => {
          state.gameId = e.target.value;
          renderAll();
        });

        document.getElementById('bLoadCurrentBtn').addEventListener('click', () => {
          const rig = state.lastBuiltRig;
          if (!rig) return;
          const cpu = CPUS.find(c => c.id === rig.cpu.id) || rig.cpu;
          const gpu = GPUS.find(g => g.id === rig.gpu.id) || rig.gpu;
          state.cpu1 = cpu.id;
          state.gpu1 = gpu.id;
          state.ram1 = rig.ramGb;
          state.compare = false;
          if (!document.getElementById('focusedView')) { saveState(); location.href = '../Focused-All-Games/'; return; }
          state.viewMode = 'focused';
          const r1 = document.getElementById('ram1Select');
          if (r1) r1.value = String(state.ram1);
          renderAllPickers();
          renderAll();
        });

        document.getElementById('bLoadUpgradeBtn').addEventListener('click', () => {
          const rig = state.lastBuiltRig;
          if (!rig) return;
          const cpu = CPUS.find(c => c.id === rig.cpu.id) || rig.cpu;
          const gpu = GPUS.find(g => g.id === rig.gpu.id) || rig.gpu;
          state.cpu2 = cpu.id;
          state.gpu2 = gpu.id;
          state.ram2 = rig.ramGb;
          state.compare = true;
          if (!document.getElementById('focusedView')) { saveState(); location.href = '../Focused-All-Games/'; return; }
          state.viewMode = 'focused';
          const r2 = document.getElementById('ram2Select');
          if (r2) r2.value = String(state.ram2);
          renderAllPickers();
          renderAll();
        });
        }

        const toggleCompare = () => {
          state.compare = !state.compare;
          renderAllPickers();
          renderAll();
        };
        document.getElementById('headerCompareBtn').addEventListener('click', toggleCompare);
        document.getElementById('panelCompareBtn').addEventListener('click', toggleCompare);

        const copyCurBtn = document.getElementById('copyCurrentRigBtn');
        if (copyCurBtn) {
          copyCurBtn.addEventListener('click', () => {
            state.cpu2 = state.cpu1;
            state.gpu2 = state.gpu1;
            state.ram2 = state.ram1;
            state.upscaling2 = state.upscaling;
            state.compareConsoleId = '';
            const r2 = document.getElementById('ram2Select');
            if (r2) r2.value = String(state.ram2);
            renderAllPickers();
            renderAll();
          });
        }

        const benchGpuBtn = document.getElementById('benchModeGpu');
        const benchCpuBtn = document.getElementById('benchModeCpu');
        if (benchGpuBtn && benchCpuBtn) {
          benchGpuBtn.addEventListener('click', () => {
            state.benchMode = 'gpu';
            benchGpuBtn.classList.add('active');
            benchCpuBtn.classList.remove('active');
            renderAll();
          });
          benchCpuBtn.addEventListener('click', () => {
            state.benchMode = 'cpu';
            benchCpuBtn.classList.add('active');
            benchGpuBtn.classList.remove('active');
            renderAll();
          });
        }

        const cmpConsoleSelect = document.getElementById('cmpConsoleSelect');
        if (cmpConsoleSelect) {
          cmpConsoleSelect.addEventListener('change', e => {
            state.compareConsoleId = e.target.value;
            renderComparedParts();
          });
        }
        const cmpToFocused = document.getElementById('cmpPartsToFocusedBtn');
        if (cmpToFocused) {
          cmpToFocused.addEventListener('click', () => {
            if (!document.getElementById('focusedView')) { saveState(); location.href = '../Focused-All-Games/'; return; }
            state.viewMode = 'focused';
            renderAll();
          });
        }
        const cmpLoadEquiv = document.getElementById('cmpPartsLoadEquivBtn');
        if (cmpLoadEquiv) {
          cmpLoadEquiv.addEventListener('click', () => {
            if (!state.compareConsoleId) state.compareConsoleId = CONSOLE_PRESETS[1].id;
            state.compare = true;
            if (!document.getElementById('focusedView')) { saveState(); location.href = '../Focused-All-Games/'; return; }
            state.viewMode = 'focused';
            renderAllPickers();
            renderAll();
          });
        }

        const viewConsoleEquivBtn = document.getElementById('viewConsoleEquivBtn');
        if (viewConsoleEquivBtn) {
          viewConsoleEquivBtn.addEventListener('click', () => {
            state.showConsoleEquivInline = !state.showConsoleEquivInline;
            renderAll();
          });
        }

        const consolePresetSelect = document.getElementById('consolePresetSelect');
        if (consolePresetSelect) {
          consolePresetSelect.addEventListener('change', e => {
            const val = e.target.value;
            state.compareConsoleId = val || '';
            if (val) {
              const preset = CONSOLE_PRESETS.find(c => c.id === val);
              if (preset) {
                state.cpu2 = preset.cpuId;
                state.gpu2 = preset.gpuId;
                state.ram2 = preset.ram;
                state.upscaling2 = preset.up;
                const r2 = document.getElementById('ram2Select');
                if (r2) r2.value = String(state.ram2);
              }
            }
            renderAllPickers();
            renderAll();
          });
        }

        const exitConsoleBtn = document.getElementById('exitConsoleBtn');
        if (exitConsoleBtn) {
          exitConsoleBtn.addEventListener('click', () => {
            state.compareConsoleId = '';
            if (consolePresetSelect) consolePresetSelect.value = '';
            renderAllPickers();
            renderAll();
          });
        }

        document.querySelectorAll('[data-conmode]').forEach(b => {
          b.addEventListener('click', () => {
            state.consoleMode = b.dataset.conmode;
            document.querySelectorAll('[data-conmode]').forEach(btn => {
              btn.classList.toggle('active-emerald', btn.dataset.conmode === state.consoleMode);
            });
            renderAll();
          });
        });

        document.getElementById('ram1Select').addEventListener('change', e => { state.ram1 = parseInt(e.target.value, 10); renderAll(); });
        document.getElementById('ram2Select').addEventListener('change', e => { state.ram2 = parseInt(e.target.value, 10); renderAll(); });

        document.querySelectorAll('[data-res]').forEach(b => b.addEventListener('click', () => { state.resolution = b.dataset.res; renderAll(); }));
        document.querySelectorAll('[data-qual]').forEach(b => b.addEventListener('click', () => { state.quality = b.dataset.qual; renderAll(); }));
        document.querySelectorAll('[data-up]').forEach(b => b.addEventListener('click', () => { state.upscaling = b.dataset.up; renderAll(); }));
        document.querySelectorAll('[data-up2]').forEach(b => b.addEventListener('click', () => { state.upscaling2 = b.dataset.up2; renderAll(); }));
        document.querySelectorAll('[data-rt]').forEach(b => b.addEventListener('click', () => { state.rayTracing = b.dataset.rt === 'on'; renderAll(); }));
        document.querySelectorAll('[data-fg]').forEach(b => b.addEventListener('click', () => { state.frameGen = b.dataset.fg === 'on'; renderAll(); }));
        document.querySelectorAll('[data-api]').forEach(b => b.addEventListener('click', () => { state.renderApi = b.dataset.api; renderAll(); }));

        const libSearchInput = document.getElementById('libSearchInput');
        if (libSearchInput) {
          libSearchInput.addEventListener('input', e => {
            state.libSearch = e.target.value;
            if (state.viewMode === 'library') {
              const c1 = CPUS.find(c => c.id === state.cpu1) || CPUS[0];
              const g1 = GPUS.find(g => g.id === state.gpu1) || GPUS[0];
              renderLibrary(c1, g1);
            }
          });
        }
        // Close pickers on outside click or Escape
        document.addEventListener('click', () => {
          if (state.openPicker) { state.openPicker = null; renderAllPickers(); }
        });
        document.addEventListener('keydown', e => {
          if (e.key === 'Escape') {
            if (state.openPicker) { state.openPicker = null; renderAllPickers(); }
            document.getElementById('customHwModal').classList.add('hidden');
            document.getElementById('customGameModal').classList.add('hidden');
            document.getElementById('affiliateModal').classList.add('hidden');
            document.getElementById('savedPcsModal').classList.add('hidden');
            document.getElementById('privacyModal').classList.add('hidden');
          }
          // Private owner shortcut (Ctrl+Shift+A or Cmd+Shift+A) to open Affiliate & Price Sync settings
          if ((e.ctrlKey || e.metaKey) && e.shiftKey && e.key.toLowerCase() === 'a') {
            e.preventDefault();
            openAffiliateSettings();
          }
        });

        // Saved PCs Modal Listeners
        const savedModal = document.getElementById('savedPcsModal');
        const closeSaved = () => { state.renamingPcId = null; savedModal.classList.add('hidden'); };
        document.getElementById('openSavedPcsBtn').addEventListener('click', () => openSavedPcsModal());
        document.getElementById('saveCurRigBtn').addEventListener('click', () => openSavedPcsModal('current'));
        document.getElementById('saveUpRigBtn').addEventListener('click', () => openSavedPcsModal('upgrade'));
        const bSaveBuildBtn = document.getElementById('bSaveBuildBtn');
        if (bSaveBuildBtn) {
          bSaveBuildBtn.addEventListener('click', () => openSavedPcsModal('builder'));
        }
        const shareBtn = document.getElementById('shareRigBtn');
        if (shareBtn) {
          shareBtn.addEventListener('click', () => {
            syncUrlParams();
            copyTextToClipboard(window.location.href, shareBtn, 'Share Link');
          });
        }
        const copyAffBtn = document.getElementById('bCopyAffBuildBtn');
        if (copyAffBtn) {
          copyAffBtn.addEventListener('click', () => {
            const rig = state.lastBuiltRig;
            if (!rig) return;
            const summary = [
              `Str1kers Benchmarking PC Build (~$${state.builderBudget.toLocaleString()} target)`,
              `CPU: ${rig.cpu.name} — ${buildAmazonUrl(rig.cpu.name, false)}`,
              `GPU: ${rig.gpu.name} — ${buildAmazonUrl(rig.gpu.name, false)}`,
              `RAM: ${rig.ramGb}GB Dual-Channel Kit`
            ].join('\n');
            copyTextToClipboard(summary, copyAffBtn, 'Copy Build + Affiliate Links');
          });
        }
        document.getElementById('closeSavedPcsBtn').addEventListener('click', closeSaved);
        savedModal.addEventListener('click', e => { if (e.target === savedModal) closeSaved(); });

        // Export saved PCs to a JSON file (backup before updating the website)
        document.getElementById('exportSavedPcsBtn').addEventListener('click', () => {
          const data = JSON.stringify(state.savedPcs, null, 2);
          const blob = new Blob([data], { type: 'application/json' });
          const url = URL.createObjectURL(blob);
          const a = document.createElement('a');
          a.href = url;
          a.download = `str1kers-saved-pcs-${new Date().toISOString().slice(0, 10)}.json`;
          document.body.appendChild(a);
          a.click();
          document.body.removeChild(a);
          URL.revokeObjectURL(url);
        });

        // Import saved PCs from a backup JSON file
        document.getElementById('importSavedPcsBtn').addEventListener('click', () => {
          const input = document.getElementById('importSavedPcsInput');
          input.value = '';
          input.click();
        });

        document.getElementById('importSavedPcsInput').addEventListener('change', e => {
          const file = e.target.files?.[0];
          if (!file) return;
          const reader = new FileReader();
          reader.onload = ev => {
            try {
              const imported = JSON.parse(ev.target.result);
              if (!Array.isArray(imported)) throw new Error('Backup file must contain a list of saved builds.');
              const existingIds = new Set(state.savedPcs.map(pc => pc.id));
              const added = imported
                .filter(pc => pc && pc.id && pc.name && pc.cpuId && pc.gpuId)
                .filter(pc => !existingIds.has(pc.id))
                .map(pc => ({ ...pc, id: String(pc.id).startsWith('pc-') ? pc.id : `pc-${pc.id}` }));
              if (!added.length) throw new Error('No new saved builds to import.');
              state.savedPcs = [...state.savedPcs, ...added];
              persistSavedPcs();
              renderSavedPcsModal();
            } catch (err) {
              showSavedPcError('Import failed: ' + err.message);
            }
          };
          reader.readAsText(file);
        });

        async function handleSignIn() {
          if (!firebaseAuth) return;
          try {
            const { GoogleAuthProvider, signInWithPopup } = firebaseModules.auth;
            await signInWithPopup(firebaseAuth, new GoogleAuthProvider());
            closeSettings();
          } catch (error) {
            console.error('Google sign-in failed:', error);
            showSavedPcError('Google sign-in failed. Please try again.');
          }
        }

        async function handleSignOut() {
          if (!firebaseAuth) return;
          try {
            await firebaseModules.auth.signOut(firebaseAuth);
            cloudUser = null;
            cloudSavedPcsReady = false;
            state.syncedSavedPcIds = null;
            state.syncedSavedPcJson = null;
            if (savedPcsUnsubscribe) { savedPcsUnsubscribe(); savedPcsUnsubscribe = null; }
            state.savedPcs = (() => { try { return JSON.parse(localStorage.getItem('str1kers_saved_pcs') || '[]'); } catch (_) { return []; } })();
            updateSavedPcAuthUi();
            updateSettingsAccountUi();
            renderSavedPcsModal();
            closeSettings();
          } catch (error) {
            console.error('Google sign-out failed:', error);
            showSavedPcError('Could not sign out. Please try again.');
          }
        }

        document.getElementById('googleSignInBtn').addEventListener('click', handleSignIn);
        document.getElementById('googleSignOutBtn').addEventListener('click', handleSignOut);
        document.getElementById('settingsSignInBtn').addEventListener('click', handleSignIn);
        document.getElementById('settingsSignOutBtn').addEventListener('click', handleSignOut);

        // Settings modal
        const settingsModal = document.getElementById('settingsModal');
        const openSettings = () => {
          updateThemeSegButtons();
          updateSettingsAccountUi();
          settingsModal.classList.remove('hidden');
        };
        const closeSettings = () => { settingsModal.classList.add('hidden'); };
        document.getElementById('openSettingsBtn').addEventListener('click', openSettings);
        document.getElementById('closeSettingsBtn').addEventListener('click', closeSettings);
        settingsModal.addEventListener('click', e => { if (e.target === settingsModal) closeSettings(); });

        document.querySelectorAll('#settingsModal [data-theme]').forEach(btn => {
          btn.addEventListener('click', () => {
            state.themeMode = btn.dataset.theme;
            applyTheme();
          });
        });

        document.querySelectorAll('[data-savesrc]').forEach(btn => {
          btn.addEventListener('click', () => {
            state.saveSource = btn.dataset.savesrc;
            renderSavedPcsModal();
          });
        });

        const handleSavePc = () => {
          const inp = document.getElementById('savePcNameInput');
          const err = document.getElementById('savePcError');
          const name = inp.value.trim();
          if (!name) {
            err.textContent = 'Please enter a name for this PC.';
            err.classList.remove('hidden');
            inp.focus();
            return;
          }
          err.classList.add('hidden');
          const snap = getRigSnapshot(state.saveSource);
          state.savedPcs.unshift({
            id: 'pc-' + Date.now(),
            name,
            ...snap,
            savedAt: Date.now()
          });
          persistSavedPcs();
          inp.value = '';
          syncControls();
          renderSavedPcsModal();
        };

        document.getElementById('confirmSavePcBtn').addEventListener('click', handleSavePc);
        document.getElementById('savePcNameInput').addEventListener('keydown', e => {
          if (e.key === 'Enter') { e.preventDefault(); handleSavePc(); }
        });

        // Privacy Policy Modal & Visitor Amazon Region Selector
        const privModal = document.getElementById('privacyModal');
        const closePriv = () => privModal.classList.add('hidden');
        document.getElementById('openPrivacyBtn').addEventListener('click', () => privModal.classList.remove('hidden'));
        document.getElementById('closePrivacyBtn').addEventListener('click', closePriv);
        document.getElementById('okPrivacyBtn').addEventListener('click', closePriv);
        privModal.addEventListener('click', e => { if (e.target === privModal) closePriv(); });

        const footerDomainSel = document.getElementById('footerDomainSelect');
        if (footerDomainSel) {
          footerDomainSel.value = state.amazonDomain;
          footerDomainSel.addEventListener('change', e => {
            state.amazonDomain = e.target.value || 'amazon.com';
            try { localStorage.setItem('rigbench_amz_domain', state.amazonDomain); } catch (_) {}
            renderAll();
          });
        }

        // Amazon Affiliate Modal (Owner-only via Ctrl+Shift+A / Cmd+Shift+A)
        const amzModal = document.getElementById('affiliateModal');
        const amzTagInput = document.getElementById('amzTagInput');
        const amzDomainSelect = document.getElementById('amzDomainSelect');
        const sheetUrlInput = document.getElementById('sheetUrlInput');
        const amzPriceApiInput = document.getElementById('amzPriceApiInput');
        const amzPreviewUrl = document.getElementById('amzPreviewUrl');
        const closeAmz = () => amzModal.classList.add('hidden');
        const syncAmzPreview = () => {
          const tmpTag = amzTagInput.value.trim();
          const tmpDomain = amzDomainSelect.value || 'amazon.com';
          const cCpu = CPUS.find(c => c.id === state.cpu1) || CPUS[0];
          const params = new URLSearchParams();
          params.set('k', cCpu.name);
          params.set('i', 'computers');
          if (tmpDomain === 'amazon.com') params.set('rh', 'p_n_condition-type:2224371011');
          if (tmpTag) params.set('tag', tmpTag);
          amzPreviewUrl.textContent = `https://www.${tmpDomain}/s?${params.toString()}`;
        };
        const openAffiliateSettings = () => {
          state.openPicker = null; renderAllPickers();
          amzTagInput.value = state.amazonTag;
          amzDomainSelect.value = state.amazonDomain;
          if (sheetUrlInput) sheetUrlInput.value = state.googleSheetUrl;
          if (amzPriceApiInput) amzPriceApiInput.value = state.priceApiUrl;
          const cntEl = document.getElementById('amzClickCount');
          if (cntEl) cntEl.textContent = String(state.amazonClicks || 0);
          syncAmzPreview();
          amzModal.classList.remove('hidden');
          amzTagInput.focus();
        };
        const openAffBtn = document.getElementById('openAffiliateBtn');
        if (openAffBtn) openAffBtn.addEventListener('click', openAffiliateSettings);
        document.getElementById('downloadSheetTplBtn').addEventListener('click', downloadPriceSheetTemplate);
        document.getElementById('syncSheetNowBtn').addEventListener('click', () => {
          const url = sheetUrlInput ? sheetUrlInput.value.trim() : '';
          state.googleSheetUrl = url;
          try {
            if (url) localStorage.setItem('rigbench_sheet_url', url);
            else localStorage.removeItem('rigbench_sheet_url');
          } catch (_) {}
          syncGoogleSheetPrices(url, false);
        });
        document.getElementById('closeAffiliateBtn').addEventListener('click', closeAmz);
        document.getElementById('cancelAffiliateBtn').addEventListener('click', closeAmz);
        amzModal.addEventListener('click', e => { if (e.target === amzModal) closeAmz(); });
        amzTagInput.addEventListener('input', syncAmzPreview);
        amzDomainSelect.addEventListener('change', syncAmzPreview);
        document.getElementById('saveAffiliateBtn').addEventListener('click', () => {
          state.amazonTag = amzTagInput.value.trim();
          state.amazonDomain = amzDomainSelect.value || 'amazon.com';
          state.googleSheetUrl = sheetUrlInput ? sheetUrlInput.value.trim() : '';
          state.priceApiUrl = amzPriceApiInput ? amzPriceApiInput.value.trim() : '';
          try {
            if (state.amazonTag) localStorage.setItem('rigbench_amz_tag', state.amazonTag);
            else localStorage.removeItem('rigbench_amz_tag');
            localStorage.setItem('rigbench_amz_domain', state.amazonDomain);
            if (state.googleSheetUrl) localStorage.setItem('rigbench_sheet_url', state.googleSheetUrl);
            else localStorage.removeItem('rigbench_sheet_url');
            if (state.priceApiUrl) localStorage.setItem('rigbench_price_api', state.priceApiUrl);
            else localStorage.removeItem('rigbench_price_api');
          } catch (_) {}
          if (state.googleSheetUrl) syncGoogleSheetPrices(state.googleSheetUrl, true);
          closeAmz();
          renderAll();
        });
        document.getElementById('clearAffiliateBtn').addEventListener('click', () => {
          amzTagInput.value = '';
          state.amazonTag = '';
          try { localStorage.removeItem('rigbench_amz_tag'); } catch (_) {}
          syncAmzPreview();
          renderAll();
        });
        document.getElementById('clearPriceCacheBtn').addEventListener('click', () => {
          state.priceCache = {};
          state.worthPriceManual = false;
          try { localStorage.removeItem('rigbench_price_cache'); } catch (_) {}
          renderAll();
        });

        // Custom Hardware Modal
        const hwModal = document.getElementById('customHwModal');
        const closeHw = () => hwModal.classList.add('hidden');
        document.getElementById('openCustomHwBtn').addEventListener('click', () => {
          state.openPicker = null; renderAllPickers();
          document.getElementById('chwError').classList.add('hidden');
          hwModal.classList.remove('hidden');
          document.getElementById('chwName').focus();
        });
        document.getElementById('closeHwModalBtn').addEventListener('click', closeHw);
        document.getElementById('cancelHwModalBtn').addEventListener('click', closeHw);
        hwModal.addEventListener('click', e => { if (e.target === hwModal) closeHw(); });

        const setChwType = t => {
          state.chwType = t;
          document.getElementById('chwTypeCpu').classList.toggle('active', t === 'cpu');
          document.getElementById('chwTypeGpu').classList.toggle('active', t === 'gpu');
          document.getElementById('chwVramWrap').classList.toggle('hidden', t === 'cpu');
          const sl = document.getElementById('chwScore');
          sl.max = t === 'cpu' ? 240 : 380;
          if (parseInt(sl.value, 10) > parseInt(sl.max, 10)) sl.value = 120;
          document.getElementById('chwScoreVal').textContent = sl.value;
        };
        document.getElementById('chwTypeCpu').addEventListener('click', () => setChwType('cpu'));
        document.getElementById('chwTypeGpu').addEventListener('click', () => setChwType('gpu'));
        document.getElementById('chwScore').addEventListener('input', e => { document.getElementById('chwScoreVal').textContent = e.target.value; });

        document.getElementById('saveHwModalBtn').addEventListener('click', () => {
          const name = document.getElementById('chwName').value.trim();
          const err = document.getElementById('chwError');
          if (!name) { err.textContent = 'Please enter a model name.'; err.classList.remove('hidden'); return; }
          const vendor = document.getElementById('chwVendor').value;
          const score = parseInt(document.getElementById('chwScore').value, 10);
          const id = 'custom-' + Date.now();
          if (state.chwType === 'cpu') {
            CPUS.unshift({ id, name, vendor, score });
            state.cpu1 = id;
          } else {
            const vram = parseInt(document.getElementById('chwVram').value, 10);
            GPUS.unshift({ id, name: `${name} (${vram}GB)`, vendor, score, vram });
            state.gpu1 = id;
          }
          persistCustomData();
          document.getElementById('chwName').value = '';
          closeHw();
          renderAllPickers();
          renderAll();
        });

        // Custom Game Modal
        const gModal = document.getElementById('customGameModal');
        const closeG = () => gModal.classList.add('hidden');
        document.getElementById('openCustomGameBtn').addEventListener('click', () => {
          state.openPicker = null; renderAllPickers();
          document.getElementById('cgError').classList.add('hidden');
          gModal.classList.remove('hidden');
          document.getElementById('cgName').focus();
        });
        document.getElementById('closeGameModalBtn').addEventListener('click', closeG);
        document.getElementById('cancelGameModalBtn').addEventListener('click', closeG);
        gModal.addEventListener('click', e => { if (e.target === gModal) closeG(); });

        const syncCg = () => {
          document.getElementById('cgGpuVal').textContent = `${document.getElementById('cgGpu').value} / 10`;
          document.getElementById('cgCpuVal').textContent = `${document.getElementById('cgCpu').value} / 10`;
          document.getElementById('cgVramVal').textContent = `${document.getElementById('cgVram').value} GB`;
        };
        document.getElementById('cgGpu').addEventListener('input', syncCg);
        document.getElementById('cgCpu').addEventListener('input', syncCg);
        document.getElementById('cgVram').addEventListener('input', syncCg);

        const presets = {
          esports: [2, 3, 2], comp: [5, 5, 4], aaa: [8, 7, 8], cpu: [5, 9, 6], rt: [10, 8, 10]
        };
        document.querySelectorAll('[data-preset]').forEach(b => b.addEventListener('click', () => {
          const [g, c, v] = presets[b.dataset.preset];
          document.getElementById('cgGpu').value = g;
          document.getElementById('cgCpu').value = c;
          document.getElementById('cgVram').value = v;
          syncCg();
        }));

        document.getElementById('saveGameModalBtn').addEventListener('click', () => {
          const name = document.getElementById('cgName').value.trim();
          const err = document.getElementById('cgError');
          if (!name) { err.textContent = 'Please enter a game title.'; err.classList.remove('hidden'); return; }
          const gD = parseInt(document.getElementById('cgGpu').value, 10);
          const cD = parseInt(document.getElementById('cgCpu').value, 10);
          const vramBase = parseInt(document.getElementById('cgVram').value, 10);
          const fpsCap = parseInt(document.getElementById('cgCap').value, 10);
          const id = 'cg-' + Date.now();
          GAMES.unshift({
            id, name, category: 'Custom',
            baseCpuFps: Math.max(70, Math.round(330 - (cD - 1) * 26)),
            baseGpuFps: Math.max(55, Math.round(380 - (gD - 1) * 35)),
            vramBase, ramSensitive: cD >= 7 || vramBase >= 7, fpsCap,
            tips: [`Custom profile: GPU Demand ${gD}/10, CPU Demand ${cD}/10, ~${vramBase}GB VRAM.`, 'Use the Quality & Resolution cards to dial in your target FPS.']
          });
          persistCustomData();
          state.gameId = id;
          state.viewMode = 'focused';
          document.getElementById('cgName').value = '';
          closeG();
          renderAllPickers();
          renderAll();
        });
      }

      /* =====================================================================
         7. SAFE INITIALIZATION
      ===================================================================== */
      window.addEventListener('DOMContentLoaded', () => {
        try {
          loadState();
          applyTheme();
          applyUrlParams();
          const initialView = document.body.dataset.initialView;
          if (initialView && ['focused', 'library', 'compared', 'worth', 'builder'].includes(initialView)) {
            state.viewMode = initialView;
          }
          // Cross-page navigation may request a specific view (e.g. ?view=library)
          const navView = new URLSearchParams(window.location.search).get('view');
          if (navView && ['focused', 'library', 'compared', 'worth', 'builder'].includes(navView)) {
            state.viewMode = navView;
          }
          renderAllPickers();
          bindEvents();
          renderAll();
          initializeFirebaseSavedPcs();
          if (state.googleSheetUrl) {
            syncGoogleSheetPrices(state.googleSheetUrl, true);
          }
        } catch (err) {
          const b = document.getElementById('errorBanner');
          if (b) {
            b.style.display = 'block';
            b.textContent = 'Initialization Error: ' + (err && err.message ? err.message : String(err));
          } else {
            console.error('Initialization Error:', err);
          }
        }
      });
    })();
