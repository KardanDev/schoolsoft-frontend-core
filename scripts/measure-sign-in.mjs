import { chromium } from "@playwright/test";

const [target = "http://localhost:3000", count = "3"] = process.argv.slice(2);
const url = new URL(target).href;
const samples = Number(count);
if (!Number.isInteger(samples) || samples < 1) throw new Error("Pass a positive sample count");

const browser = await chromium.launch();
const median = (values) => {
  const sorted = values.toSorted((a, b) => a - b);
  const middle = Math.floor(sorted.length / 2);
  return sorted.length % 2 ? sorted[middle] : (sorted[middle - 1] + sorted[middle]) / 2;
};

try {
  console.log(`Chromium ${browser.version()} · 390 × 844 · 1.6 Mbps down / 768 kbps up / 300 ms latency · ${url}`);
  let exceedsBudget = false;
  for (const [locale, title] of [["en", "Sign in"], ["pt-PT", "Iniciar sessão"]]) {
    const measurements = [];
    for (let sample = 0; sample < samples; sample++) {
      const context = await browser.newContext({
        viewport: { width: 390, height: 844 },
        deviceScaleFactor: 2,
        isMobile: true,
        hasTouch: true,
        locale,
      });
      try {
        await context.addCookies([{ name: "schoolsoft-locale", value: locale, url }]);
        const page = await context.newPage();
        await page.addInitScript(() => {
          window.signInPaint = 0;
          new PerformanceObserver((entries) => {
            window.signInPaint = entries.getEntries().at(-1).startTime;
          }).observe({ type: "largest-contentful-paint", buffered: true });
        });
        const network = await context.newCDPSession(page);
        await network.send("Network.enable");
        await network.send("Network.setCacheDisabled", { cacheDisabled: true });
        await network.send("Network.emulateNetworkConditions", {
          offline: false,
          latency: 300,
          downloadThroughput: 200_000,
          uploadThroughput: 96_000,
          connectionType: "cellular3g",
        });
        const response = await page.goto(url, { waitUntil: "load" });
        if (!response?.ok()) throw new Error(`Sign-in request returned ${response?.status()}`);
        await page.getByRole("heading", { name: title, exact: true }).waitFor();
        await page.waitForFunction(() => window.signInPaint > 0);
        const measurement = await page.evaluate(() => {
          const navigation = performance.getEntriesByType("navigation")[0];
          const scriptBytes = performance.getEntriesByType("resource")
            .filter(({ initiatorType }) => initiatorType === "script")
            .reduce((bytes, { transferSize }) => bytes + transferSize, 0);
          return {
            lcpMs: Math.round(window.signInPaint),
            loadMs: Math.round(navigation.loadEventEnd),
            scriptKiB: Math.round(scriptBytes / 1024),
          };
        });
        measurements.push(measurement);
      } finally {
        await context.close();
      }
    }
    const lcp = median(measurements.map(({ lcpMs }) => lcpMs));
    exceedsBudget ||= lcp >= 3_000;
    console.log(JSON.stringify({ locale, samples: measurements, medianLcpMs: lcp,
      medianLoadMs: median(measurements.map(({ loadMs }) => loadMs)),
      medianScriptKiB: median(measurements.map(({ scriptKiB }) => scriptKiB)) }));
  }
  if (exceedsBudget) process.exitCode = 1;
} finally {
  await browser.close();
}
