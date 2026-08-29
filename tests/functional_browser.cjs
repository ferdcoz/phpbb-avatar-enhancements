const playwrightModule = process.env.CUARTITO_PLAYWRIGHT_MODULE;
const browserExecutable = process.env.CUARTITO_BROWSER_EXECUTABLE;
const baseUrl = process.env.CUARTITO_LOCAL_URL || 'http://localhost:8081/';
const styleId = process.env.CUARTITO_STYLE_ID || '6';
const prosilverStyleId = process.env.CUARTITO_PROSILVER_STYLE_ID || '1';
const topicPath = process.env.CUARTITO_TOPIC_URL || 'viewtopic.php?t=85';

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
    const prosilverColdUrl = new URL('index.php', baseUrl);
    prosilverColdUrl.searchParams.set('style', prosilverStyleId);
    const prosilverColdResponse = await page.goto(prosilverColdUrl.toString(), { waitUntil: 'networkidle', timeout: 30000 });
    const prosilverColdResult = await page.evaluate(() => ({
      fatalError: /Fatal error|Twig\\Error\\LoaderError/.test(document.body.textContent || ''),
      avatarCount: document.querySelectorAll('.lastpost-avatar .avatar').length,
      extensionCssLoaded: [...document.styleSheets].some((sheet) => sheet.href && sheet.href.includes('avatarenhancements.css')),
    }));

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
        extensionCssLoaded: [...document.styleSheets].some((sheet) => sheet.href && sheet.href.includes('avatarenhancements.css')),
        horizontalOverflow: document.documentElement.scrollWidth > document.documentElement.clientWidth,
      };
    });

    const viewforumUrl = new URL('viewforum.php?f=5', baseUrl);
    viewforumUrl.searchParams.set('style', styleId);
    const viewforumResponse = await page.goto(viewforumUrl.toString(), { waitUntil: 'networkidle', timeout: 30000 });
    const viewforumResult = await page.evaluate(() => {
      const rows = [...document.querySelectorAll('li.row dd.lastpost')]
        .filter((lastpost) => lastpost.querySelector('time'));
      const avatars = rows.map((lastpost) => lastpost.querySelector('.lastpost-avatar .avatar'));

      return {
        rowsWithPosts: rows.length,
        avatarCount: avatars.filter(Boolean).length,
        allAre16Pixels: avatars.every((avatar) => avatar && Math.round(avatar.getBoundingClientRect().width) === 16 && Math.round(avatar.getBoundingClientRect().height) === 16),
        allAreDecorative: avatars.every((avatar) => avatar && avatar.getAttribute('alt') === ''),
        allHaveLinkedSubject: rows.every((lastpost) => Boolean(lastpost.querySelector('a[href*="viewtopic.php"] .fa-external-link'))),
        allHaveCalendar: rows.every((lastpost) => Boolean(lastpost.querySelector('.fa-calendar-o'))),
        allHaveSmallDate: rows.every((lastpost) => Boolean(lastpost.querySelector('small time'))),
        allAvatarsCentered: rows.every((lastpost) => {
          const avatar = lastpost.querySelector('.lastpost-avatar .avatar');
          const author = lastpost.querySelector('.username, .username-coloured');
          if (!avatar || !author) return false;
          const avatarRect = avatar.getBoundingClientRect();
          const authorRect = author.getBoundingClientRect();
          return Math.abs((avatarRect.top + avatarRect.height / 2) - (authorRect.top + authorRect.height / 2)) <= 1;
        }),
        horizontalOverflow: document.documentElement.scrollWidth > document.documentElement.clientWidth,
      };
    });

    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto(url.toString(), { waitUntil: 'networkidle', timeout: 30000 });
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
      extensionCssLoaded: [...document.styleSheets].some((sheet) => sheet.href && sheet.href.includes('avatarenhancements.css')),
    }));

    const topicUrl = new URL(topicPath, baseUrl);
    topicUrl.searchParams.set('style', styleId);
    await page.goto(topicUrl.toString(), { waitUntil: 'networkidle', timeout: 30000 });
    const topicDesktopResult = await page.evaluate(() => {
      const profiles = [...document.querySelectorAll('.postprofile')];
      const noAvatarProfiles = profiles.filter((profile) => profile.querySelector('dt.no-avatar'));
      const defaultAvatars = noAvatarProfiles.map((profile) => profile.querySelector('.default-post-avatar img'));

      return {
        noAvatarProfiles: noAvatarProfiles.length,
        defaultAvatarCount: defaultAvatars.filter(Boolean).length,
        allUseDefaultSvg: defaultAvatars.every((avatar) => avatar && avatar.src.includes('/styles/modern/theme/images/no_avatar.svg')),
        allAre80Pixels: defaultAvatars.every((avatar) => avatar && Math.round(avatar.getBoundingClientRect().width) === 80 && Math.round(avatar.getBoundingClientRect().height) === 80),
        allHaveAltText: defaultAvatars.every((avatar) => avatar && avatar.getAttribute('alt').trim().length > 0),
        registeredAuthorsAreLinked: noAvatarProfiles.every((profile) => {
          const authorLink = [...profile.querySelectorAll('a[href*="memberlist.php"]')]
            .find((link) => !link.classList.contains('default-post-avatar'));
          const avatarLink = profile.querySelector('a.default-post-avatar[href*="memberlist.php"]');
          return authorLink ? Boolean(avatarLink) : !avatarLink;
        }),
        pseudoAvatarHidden: noAvatarProfiles.every((profile) => {
          const container = profile.querySelector('.avatar-container');
          const style = container ? getComputedStyle(container, '::before') : null;
          return style && (style.content === 'none' || style.display === 'none');
        }),
        horizontalOverflow: document.documentElement.scrollWidth > document.documentElement.clientWidth,
      };
    });

    await page.setViewportSize({ width: 390, height: 844 });
    await page.reload({ waitUntil: 'networkidle', timeout: 30000 });
    const topicMobileResult = await page.evaluate(() => {
      const avatars = [...document.querySelectorAll('.default-post-avatar img')];
      return {
        defaultAvatarCount: avatars.length,
        allAre32Pixels: avatars.every((avatar) => Math.round(avatar.getBoundingClientRect().width) === 32 && Math.round(avatar.getBoundingClientRect().height) === 32),
        horizontalOverflow: document.documentElement.scrollWidth > document.documentElement.clientWidth,
      };
    });

    const failures = [];
    if (!prosilverColdResponse || prosilverColdResponse.status() !== 200) failures.push(`ProSilver cold start HTTP ${prosilverColdResponse ? prosilverColdResponse.status() : 'no response'}`);
    if (prosilverColdResult.fatalError) failures.push('ProSilver cold start triggered a fatal template error');
    if (prosilverColdResult.avatarCount) failures.push('Avatar markup leaked into ProSilver on cold start');
    if (prosilverColdResult.extensionCssLoaded) failures.push('Extension CSS leaked into ProSilver on cold start');
    if (!response || response.status() !== 200) failures.push(`HTTP ${response ? response.status() : 'no response'}`);
    if (!result.rowsWithPosts) failures.push('No forum rows with posts found');
    if (result.avatarCount !== result.rowsWithPosts) failures.push('Not every populated forum row has an avatar');
    if (!result.allAre16Pixels) failures.push('Avatar dimensions are not 16x16');
    if (!result.allAreDecorative) failures.push('Avatar alt text is not empty');
    if (!result.noneAreLinked) failures.push('An avatar is unexpectedly linked');
    if (!result.extensionCssLoaded) failures.push('Extension CSS is missing');
    if (result.horizontalOverflow) failures.push('Horizontal overflow detected');
    if (!viewforumResponse || viewforumResponse.status() !== 200) failures.push(`Viewforum HTTP ${viewforumResponse ? viewforumResponse.status() : 'no response'}`);
    if (!viewforumResult.rowsWithPosts) failures.push('No populated topic rows found');
    if (viewforumResult.avatarCount !== viewforumResult.rowsWithPosts) failures.push('Not every populated topic row has an avatar');
    if (!viewforumResult.allAre16Pixels) failures.push('A topic-row avatar is not 16x16');
    if (!viewforumResult.allAreDecorative) failures.push('A topic-row avatar alt text is not empty');
    if (!viewforumResult.allHaveLinkedSubject) failures.push('A topic row has no linked last-post subject or leading arrow');
    if (!viewforumResult.allHaveCalendar || !viewforumResult.allHaveSmallDate) failures.push('A topic row is missing compact calendar date metadata');
    if (!viewforumResult.allAvatarsCentered) failures.push('A topic-row avatar is not vertically centered with its author');
    if (viewforumResult.horizontalOverflow) failures.push('Viewforum horizontal overflow detected');
    if (!mobileResult.allLastPostColumnsHidden) failures.push('A last-post column is visible on mobile');
    if (mobileResult.horizontalOverflow) failures.push('Mobile horizontal overflow detected');
    if (prosilverResult.avatarCount) failures.push('Avatar markup leaked into prosilver');
    if (prosilverResult.extensionCssLoaded) failures.push('Extension CSS leaked into prosilver');
    if (!topicDesktopResult.noAvatarProfiles) failures.push('No default post avatar case found');
    if (topicDesktopResult.defaultAvatarCount !== topicDesktopResult.noAvatarProfiles) failures.push('Not every no-avatar profile has a real default image');
    if (!topicDesktopResult.allUseDefaultSvg) failures.push('A default post avatar does not use no_avatar.svg');
    if (!topicDesktopResult.allAre80Pixels) failures.push('A desktop default post avatar is not 80x80');
    if (!topicDesktopResult.allHaveAltText) failures.push('A default post avatar has no alt text');
    if (!topicDesktopResult.registeredAuthorsAreLinked) failures.push('A registered author default avatar is not linked correctly');
    if (!topicDesktopResult.pseudoAvatarHidden) failures.push('The CSS pseudo-avatar is still visible');
    if (topicDesktopResult.horizontalOverflow) failures.push('Topic desktop horizontal overflow detected');
    if (topicMobileResult.defaultAvatarCount !== topicDesktopResult.defaultAvatarCount) failures.push('Default post avatar count changed on mobile');
    if (!topicMobileResult.allAre32Pixels) failures.push('A mobile default post avatar is not 32x32');
    if (topicMobileResult.horizontalOverflow) failures.push('Topic mobile horizontal overflow detected');
    if (pageErrors.length) failures.push(`${pageErrors.length} page error(s)`);
    if (failedResources.length) failures.push(`${failedResources.length} failed local resource(s)`);

    console.log(JSON.stringify({ prosilverColdStart: prosilverColdResult, modernIndexDesktop: result, modernViewforumDesktop: viewforumResult, modernIndexMobile: mobileResult, prosilverIndex: prosilverResult, modernTopicDesktop: topicDesktopResult, modernTopicMobile: topicMobileResult, pageErrors, failedResources, failures }, null, 2));
    if (failures.length) process.exitCode = 1;
  } finally {
    await context.close();
    await browser.close();
  }
})().catch((error) => {
  console.error(error.stack || error.message);
  process.exit(1);
});
