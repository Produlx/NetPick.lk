import { chromium } from "playwright-core";
import binary from "@sparticuz/chromium";

// Only these two fixed public pages may run JavaScript. Registry sites use the HTML reader.
export async function renderPlans(urls: string[]) {
  const remote = process.platform === "linux";
  const browser = await chromium.launch(
    remote
      ? {
          executablePath: await binary.executablePath(),
          args: binary.args,
          timeout: 7000,
        }
      : { channel: "msedge", timeout: 7000 },
  );
  try {
    const context = await browser.newContext({
      locale: "en-LK",
      serviceWorkers: "block",
    });
    await context.route("**/*", (route) => {
      const request = route.request(),
        u = new URL(request.url());
      const allowed =
        u.protocol === "https:" &&
        /(^|\.)(starlink\.com|starlinkcdn\.com|sltmobitel\.lk|mobitel\.lk|spacex\.com)$/.test(
          u.hostname,
        );
      return allowed &&
        !["image", "media", "font"].includes(request.resourceType())
        ? route.continue()
        : route.abort();
    });
    return await Promise.all(
      urls.map(async (url) => {
        try {
          const p = await context.newPage();
          await p.goto(url, { waitUntil: "commit", timeout: 10000 });
          await p
            .getByText(
              url.includes("starlink.com")
                ? /percentile download speeds/i
                : /Anytime Bundle/i,
            )
            .first()
            .waitFor({ timeout: 18000 });
          const body = await p.locator("body").innerText({ timeout: 1500 });
          const text = url.includes("starlink.com")
            ? body
            : body.replace(/\s+/g, " ");
          return { url, text, html: await p.content() };
        } catch {
          return null;
        }
      }),
    );
  } finally {
    await browser.close();
  }
}
