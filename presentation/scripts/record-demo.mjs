import { chromium } from 'playwright';
import fs from 'fs';
import path from 'path';
import { execSync } from 'child_process';

const BASE_URL = 'http://localhost:3000';
const OUT_DIR = path.resolve('presentation/assets/videos');
const TMP_DIR = '/tmp/pw_videos';

fs.mkdirSync(OUT_DIR, { recursive: true });
fs.mkdirSync(TMP_DIR, { recursive: true });

async function smoothScroll(page, targetY, durationMs = 2500) {
  await page.evaluate(async ({ targetY, durationMs }) => {
    const startY = window.scrollY;
    const diff = targetY - startY;
    const steps = Math.max(10, Math.floor(durationMs / 40));
    for (let i = 1; i <= steps; i++) {
      window.scrollTo(0, startY + (diff * i) / steps);
      await new Promise((r) => setTimeout(r, durationMs / steps));
    }
  }, { targetY, durationMs });
}

async function waitRepaint(page, durationMs = 3000) {
  // Subtle micro-pulse on a non-intrusive scroll or mouse move so Chromium emits video frames continuously
  const steps = Math.max(1, Math.floor(durationMs / 500));
  for (let i = 0; i < steps; i++) {
    await page.mouse.move(640 + (i % 2 === 0 ? 10 : -10), 360);
    await page.waitForTimeout(500);
  }
}

async function recordScenario(name, fn) {
  const scenarioTmp = path.join(TMP_DIR, name);
  fs.rmSync(scenarioTmp, { recursive: true, force: true });
  fs.mkdirSync(scenarioTmp, { recursive: true });

  const browser = await chromium.launch({
    headless: true,
    args: ['--no-sandbox', '--disable-dev-shm-usage', '--disable-gpu'],
  });
  const context = await browser.newContext({
    viewport: { width: 1280, height: 720 },
    recordVideo: { dir: scenarioTmp, size: { width: 1280, height: 720 } },
  });
  const page = await context.newPage();
  page.setDefaultTimeout(15000);

  try {
    console.log(`Starting scenario: ${name}`);
    await fn(page);
  } finally {
    await context.close();
    await browser.close();
  }

  const files = fs.readdirSync(scenarioTmp).filter((f) => f.endsWith('.webm'));
  if (files.length === 0) throw new Error(`No video recorded for ${name}`);
  const webmPath = path.join(scenarioTmp, files[0]);
  const mp4Path = path.join(OUT_DIR, `${name}.mp4`);

  execSync(
    `ffmpeg -nostdin -y -i "${webmPath}" -c:v libx264 -preset fast -crf 22 -pix_fmt yuv420p -vf "scale=1920:1080:flags=lanczos" -r 25 -movflags +faststart "${mp4Path}"`,
    { stdio: 'pipe' }
  );
  const dur = execSync(
    `ffprobe -v error -show_entries format=duration -of default=noprint_wrappers=1:nokey=1 "${mp4Path}"`
  ).toString().trim();
  console.log(`Recorded ${name}.mp4 (${dur}s)`);
  return mp4Path;
}

async function main() {
  const v1 = await recordScenario('01_demo_login_and_dashboard', async (page) => {
    await page.goto(`${BASE_URL}/`, { waitUntil: 'domcontentloaded' });
    await waitRepaint(page, 2500);
    await smoothScroll(page, 700, 2500);
    await waitRepaint(page, 2000);
    await smoothScroll(page, 0, 1500);

    await page.goto(`${BASE_URL}/demo/login`, { waitUntil: 'domcontentloaded' });
    await waitRepaint(page, 3000);

    await page.goto(`${BASE_URL}/demo/dashboard`, { waitUntil: 'domcontentloaded' });
    await waitRepaint(page, 3000);
    await smoothScroll(page, 500, 2500);
    await waitRepaint(page, 2500);
  });

  const v2 = await recordScenario('02_batch_upload_workflow', async (page) => {
    await page.goto(`${BASE_URL}/demo/dashboard/upload`, { waitUntil: 'domcontentloaded' });
    await waitRepaint(page, 3500);
    await smoothScroll(page, 400, 2500);
    await waitRepaint(page, 3000);

    await page.goto(`${BASE_URL}/demo/dashboard/documents`, { waitUntil: 'domcontentloaded' });
    await waitRepaint(page, 3500);
    await smoothScroll(page, 350, 2500);
    await waitRepaint(page, 3000);
  });

  const v3 = await recordScenario('03_hitl_verification_workflow', async (page) => {
    await page.goto(`${BASE_URL}/demo/dashboard/verification`, { waitUntil: 'domcontentloaded' });
    await waitRepaint(page, 4000);
    // Click second document in queue if present
    const buttons = await page.locator('button').all();
    for (const btn of buttons) {
      const txt = (await btn.innerText().catch(() => '')) || '';
      if (txt.includes('Invoice') || txt.includes('PO-') || txt.includes('010.002')) {
        await btn.click().catch(() => {});
        await waitRepaint(page, 2500);
        break;
      }
    }
    await smoothScroll(page, 250, 2500);
    await waitRepaint(page, 4500);
  });

  const v4 = await recordScenario('04_export_audit_governance', async (page) => {
    await page.goto(`${BASE_URL}/demo/dashboard/export`, { waitUntil: 'domcontentloaded' });
    await waitRepaint(page, 3500);
    await smoothScroll(page, 400, 2000);

    await page.goto(`${BASE_URL}/demo/dashboard/audit`, { waitUntil: 'domcontentloaded' });
    await waitRepaint(page, 3500);

    await page.goto(`${BASE_URL}/demo/dashboard/users`, { waitUntil: 'domcontentloaded' });
    await waitRepaint(page, 3500);

    await page.goto(`${BASE_URL}/demo/dashboard/settings`, { waitUntil: 'domcontentloaded' });
    await waitRepaint(page, 3500);
  });

  // Concatenate into Full Demo MP4
  const concatFile = '/tmp/pw_concat.txt';
  fs.writeFileSync(concatFile, [v1, v2, v3, v4].map((p) => `file '${p}'`).join('\n'));
  const fullOut = path.resolve('presentation/output/Techno_Computer_Full_Demo.mp4');
  execSync(
    `ffmpeg -nostdin -y -f concat -safe 0 -i "${concatFile}" -c copy -movflags +faststart "${fullOut}"`,
    { stdio: 'pipe' }
  );
  const fullDur = execSync(
    `ffprobe -v error -show_entries format=duration -of default=noprint_wrappers=1:nokey=1 "${fullOut}"`
  ).toString().trim();
  console.log(`Created Techno_Computer_Full_Demo.mp4 (${fullDur}s)`);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});

