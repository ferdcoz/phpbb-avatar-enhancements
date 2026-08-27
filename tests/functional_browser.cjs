const playwrightModule = process.env.CUARTITO_PLAYWRIGHT_MODULE;
const browserExecutable = process.env.CUARTITO_BROWSER_EXECUTABLE;
const baseUrl = process.env.CUARTITO_LOCAL_URL || 'http://localhost:8081/';
const styleId = process.env.CUARTITO_STYLE_ID || '6';
const prosilverStyleId = process.env.CUARTITO_PROSILVER_STYLE_ID || '1';

if (!playwrightModule || !browserExecutable) {
  throw new Error('CUARTITO_PLAYWRIGHT_MODULE and CUARTITO_BROWSER_EXECUTABLE are required.');
}

const { chromium } = require(playwrightModule);

(async () => {
  const browser = await chromium.launch({ executablePath: browserExecutable, headless: true });
  const context = await browser.newContext({ viewport: { width: 1440, height: 1000 } });
  const page = await context.newPage();
  const pageErrors = [];
  const failedResources = [];

  page.on('pageerror', (error) => pageErrors.push(error.message));
  page.on('response', (response) => {
    if (response.url().startsWith(new URL(baseUrl).origin) && response.status() >= 400) {
      failedResources.push({ status: response.status(), url: response.url() });
    }
  });

  try {
    const url = new URL('index.php', baseUrl);
    url.searchParams.set('style', styleId);
    const response = await page.goto(url.toString(), { waitUntil: 'networkidle', timeout: 30000 });
    const result = await page.evaluate(() => {
      const rowsWithPosts = [...document.querySelectorAll('dd.lastpost')]
        .filter((lastpost) => lastpost.querySelector('time'));
      const avatars = rowsWithPosts.map((lastpost) => lastpost.querySelector('.lastpost-avatar .avatar'));

      return {
        rowsWithPosts: rowsWithPosts.length,
        avatarCount: avatars.filter(Boolean).length,
        defaultAvatarCount: avatars.filter((avatar) => avatar && avatar.src.includes('/styles/modern/theme/images/no_avatar.svg')).length,
        allAre16Pixels: avatars.every((avatar) => avatar && Math.round(avatar.getBoundingClientRect().width) === 16 && Math.round(avatar.getBoundingClientRect().height) === 16),
        allAreDecorative: avatars.every((avatar) => avatar && avatar.getAttribute('alt') === ''),
        noneAreLinked: avatars.every((avatar) => avatar && !avatar.closest('a')),
        extensionCssLoaded: [...document.styleSheets].some((sheet) => sheet.href && sheet.href.includes('lastpostavatar.css')),
        horizontalOverflow: document.documentElement.scrollWidth > document.documentElement.clientWidth,
      };
    });

    await page.setViewportSize({ width: 390, height: 844 });
    await page.reload({ waitUntil: 'networkidle', timeout: 30000 });
    const mobileResult = await page.evaluate(() => ({
      avatarsInDom: document.querySelectorAll('.lastpost-avatar .avatar').length,
      allLastPostColumnsHidden: [...document.querySelectorAll('dd.lastpost')]
        .every((lastpost) => getComputedStyle(lastpost).display === 'none'),
      horizontalOverflow: document.documentElement.scrollWidth > document.documentElement.clientWidth,
    }));

    const prosilverUrl = new URL('index.php', baseUrl);
    prosilverUrl.searchParams.set('style', prosilverStyleId);
    await page.setViewportSize({ width: 1440, height: 1000 });
    await page.goto(prosilverUrl.toString(), { waitUntil: 'networkidle', timeout: 30000 });
    const prosilverResult = await page.evaluate(() => ({
      avatarCount: document.querySelectorAll('.lastpost-avatar .avatar').length,
      extensionCssLoaded: [...document.styleSheets].some((sheet) => sheet.href && sheet.href.includes('lastpostavatar.css')),
    }));

    const failures = [];
    if (!response || response.status() !== 200) failures.push(`HTTP ${response ? response.status() : 'no response'}`);
    if (!result.rowsWithPosts) failures.push('No forum rows with posts found');
    if (result.avatarCount !== result.rowsWithPosts) failures.push('Not every populated forum row has an avatar');
    if (!result.allAre16Pixels) failures.push('Avatar dimensions are not 16x16');
    if (!result.allAreDecorative) failures.push('Avatar alt text is not empty');
    if (!result.noneAreLinked) failures.push('An avatar is unexpectedly linked');
    if (!result.extensionCssLoaded) failures.push('Extension CSS is missing');
    if (result.horizontalOverflow) failures.push('Horizontal overflow detected');
    if (!mobileResult.allLastPostColumnsHidden) failures.push('A last-post column is visible on mobile');
    if (mobileResult.horizontalOverflow) failures.push('Mobile horizontal overflow detected');
    if (prosilverResult.avatarCount) failures.push('Avatar markup leaked into prosilver');
    if (prosilverResult.extensionCssLoaded) failures.push('Extension CSS leaked into prosilver');
    if (pageErrors.length) failures.push(`${pageErrors.length} page error(s)`);
    if (failedResources.length) failures.push(`${failedResources.length} failed local resource(s)`);

    console.log(JSON.stringify({ modernDesktop: result, modernMobile: mobileResult, prosilver: prosilverResult, pageErrors, failedResources, failures }, null, 2));
    if (failures.length) process.exitCode = 1;
  } finally {
    await context.close();
    await browser.close();
  }
})().catch((error) => {
  console.error(error.stack || error.message);
  process.exit(1);
});
