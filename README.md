Str1kers Benchmarking

An interactive, single-file PC gaming FPS estimator, hardware comparator, PC vs. console benchmarking tool, and upgrade advisor.

Built to run completely in the browser with zero backend or build step required—just open rigbench_fps_estimator.html or deploy it to any static host.

Features

Focused Game Telemetry: Estimate average FPS, 1% lows, frame times, CPU/GPU balance, VRAM usage, and peak system power draw across popular titles (Fortnite, Valorant, CS2, Cyberpunk 2077, Minecraft, Call of Duty: Black Ops 6, and more).

Direct PC vs. Console Comparison: Compare your PC directly against consoles and handhelds—including PlayStation 5 Pro, PlayStation 5, Xbox Series X/S, Nintendo Switch 2, Steam Deck OLED, ROG Ally X, and Lenovo Legion Go—with:

Dedicated Performance / Quality mode toggles (using each console's real-world dynamic resolution targets, upscaling, and hardware FPS caps).

An inline View Equivalent PC Parts toggle to inspect the closest desktop CPU, GPU, RAM, upscaling, and power draw.

Compared Parts Tab: A dedicated console-to-PC equivalent breakdown showing a full equivalent rig card with live FPS telemetry alongside desktop component notes and estimated prices.

All Games Library: Browse, search, and filter the full benchmark matrix by title or category (Esports, Shooter, AAA, Sandbox, Racing).

Worth Upgrading? Advisor: Score potential CPU, GPU, CPU+GPU, or RAM upgrades across your game library with cost-per-FPS value analysis, 1% low improvements, and monitor refresh-rate fit.

PC Build Finder: Generate balanced PC builds by budget, brand, socket, target resolution, and workload priority—with one-click Copy Build + Affiliate Links.

Saved PCs & Custom Parts: Save, rename, compare, and reload rigs locally, or sign in with Google to sync saved builds through Firebase Firestore. Add custom CPUs, GPUs, and games that persist across refreshes.

Shareable Rig URLs: Automatically syncs your build (cpu, gpu, ram, game, res, qual) to the URL query string with a one-click Share Link button.

Project Files

rigbench_fps_estimator.html — The complete, self-contained web application (HTML, CSS, and JavaScript in one file).

sheet_price_updater.js — Optional Google Apps Script for automating brand-new US retail price updates via Google Sheets.

amazon_price_worker.js — Optional Cloudflare Worker for live Amazon PA-API 5.0 new-price averaging.

str1kers_description.md — Short 350-character description for social media, Discord, or meta tags.

Getting Started / Deployment

Local Use: Download and open rigbench_fps_estimator.html in any modern web browser.

Free Static Hosting: Upload rigbench_fps_estimator.html (renamed to index.html if desired) to Cloudflare Pages, Netlify, or GitHub Pages.

Firebase Cloud Saves (Optional)

1. Create a Firebase project and register a web app. In Firebase Authentication, enable Google sign-in and add your deployed site (and localhost for testing) to Authorized domains.
2. Create a Firestore database. Add the following rules so users can access only their own saved builds:

```text
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    match /users/{userId}/builds/{buildId} {
      allow read, write: if request.auth != null && request.auth.uid == userId;
    }
  }
}
```

3. Copy the web app's `apiKey`, `authDomain`, `projectId`, and `appId` into `FIREBASE_CONFIG` near the top of the inline script in `index.html`. This client configuration is public; never put service-account credentials in the static app.
4. Deploy the updated `index.html`. Sign in from Saved PCs to sync builds. Existing browser builds are imported only after you confirm the prompt; cloud builds with matching IDs are kept. Signing out returns to this browser's local builds.

Owner Controls (Optional)

Press Ctrl + Shift + A (or Cmd + Shift + A on Mac) inside the app to open the hidden Amazon Associates & Price Sync modal, where you can configure your Amazon tag, storefront region, Google Sheet CSV sync URL, or live price API endpoint.

Disclaimer

Frame rate (FPS), wattage, and bottleneck figures are modeled estimates and will vary by system configuration, cooling, drivers, and game patches.

Hardware prices shown are estimated market averages for planning purposes—always check retailer links for live pricing.

As an Amazon Associate I earn from qualifying purchases.
