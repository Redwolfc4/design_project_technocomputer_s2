import { chromium } from 'playwright';
import fs from 'fs';
import path from 'path';

const BASE_URL = 'http://localhost:3000';
const OUT_DIR = path.resolve('presentation/assets/screenshots');
fs.mkdirSync(OUT_DIR, { recursive: true });

const DESKTOP_ROUTES = [
  ['01_marketing_home.png', '/'],
  ['02_demo_login.png', '/demo/login'],
  ['03_dashboard_overview.png', '/demo/dashboard'],
  ['04_batch_upload.png', '/demo/dashboard/upload'],
  ['05_hitl_verification.png', '/demo/dashboard/verification'],
  ['06_document_repository.png', '/demo/dashboard/documents'],
  ['07_export_integrations.png', '/demo/dashboard/export'],
  ['08_forensic_audit_trail.png', '/demo/dashboard/audit'],
  ['09_rbac_team_access.png', '/demo/dashboard/users'],
  ['10_workspace_settings.png', '/demo/dashboard/settings'],
];

const MOBILE_ROUTES = [
  ['11_mobile_home.png', '/'],
  ['12_mobile_dashboard.png', '/demo/dashboard'],
];

async function main() {
  const browser = await chromium.launch({ headless: true });

  const desktopCtx = await browser.newContext({ viewport: { width: 1920, height: 1080 } });
  const page = await desktopCtx.newPage();
  for (const [filename, route] of DESKTOP_ROUTES) {
    await page.goto(`${BASE_URL}${route}`, { waitUntil: 'networkidle' });
    await page.waitForTimeout(800);
    await page.screenshot({ path: path.join(OUT_DIR, filename), fullPage: false });
    console.log(`Captured ${filename}`);
  }
  await desktopCtx.close();

  const mobileCtx = await browser.newContext({ viewport: { width: 390, height: 844 } });
  const mPage = await mobileCtx.newPage();
  for (const [filename, route] of MOBILE_ROUTES) {
    await mPage.goto(`${BASE_URL}${route}`, { waitUntil: 'networkidle' });
    await mPage.waitForTimeout(800);
    await mPage.screenshot({ path: path.join(OUT_DIR, filename), fullPage: false });
    console.log(`Captured ${filename}`);
  }
  await mobileCtx.close();
  await browser.close();
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});

