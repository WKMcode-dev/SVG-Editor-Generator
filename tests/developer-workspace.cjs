const { chromium, editorURL } = require('./browser-helper.cjs');
const assert = require('node:assert/strict');
(async () => {
  const browser = await chromium.launch({ headless: true });
  try {
    const context = await browser.newContext({
      viewport: { width: 1440, height: 940 },
      acceptDownloads: true,
    });
    const page = await context.newPage();
    const errors = [];
    page.on('pageerror', (e) => errors.push(e.message));
    await page.goto(editorURL);
    await page.waitForSelector('.shape');
    const documentBefore = await page.evaluate(() => localStorage.getItem('svg-editor-project'));
    await page.click('#developerMode');
    assert.equal(await page.locator('#developerPanel').isVisible(), true);
    assert.equal(await page.locator('#shapeWidth').isVisible(), false);
    assert.match(await page.locator('#developerMetrics').innerText(), /400 px/);
    assert.match(await page.locator('#developerCode').inputValue(), /<svg/);
    assert.equal(
      await page.evaluate(() => localStorage.getItem('svg-editor-project')),
      documentBefore,
    );
    for (const [format, filename] of [
      ['svg', 'selection.svg'],
      ['css', 'selection.css'],
      ['tokens', 'selection.tokens.json'],
    ]) {
      await page.selectOption('#developerFormat', format);
      const download = page.waitForEvent('download');
      await page.click('#developerDownload');
      assert.equal((await download).suggestedFilename(), filename);
    }
    await page.click('#designMode');
    await page.fill('#shapeWidth', '320');
    await page.locator('#shapeWidth').press('Tab');
    await page.click('#developerMode');
    assert.match(await page.locator('#developerMetrics').innerText(), /320 px/);
    await page.click('#duplicate');
    await page.keyboard.press('Control+a');
    assert.match(await page.locator('#developerSpacing').innerText(), /X:/);
    await page.click('#designMode');
    await page.keyboard.press('Delete');
    await page.click('#developerMode');
    assert.equal(await page.locator('#developerDownload').isDisabled(), true);
    assert.equal(await page.locator('#developerCode').inputValue(), '');
    await page.click('#designMode');
    await page.click('#undo');
    await page.click('#developerMode');
    await page.setViewportSize({ width: 390, height: 844 });
    await page.click('#toggleRight');
    assert.equal(await page.locator('#developerPanel').isVisible(), true);
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
    await page.screenshot({ path: 'tests/developer-mobile.png' });
    await page.setViewportSize({ width: 1440, height: 940 });
    await page.screenshot({ path: 'tests/developer-desktop.png' });
    assert.deepEqual(errors, []);
    await context.close();
    console.log(
      'PASS Dev inspection, SVG/CSS/token downloads, selection updates, empty selection and mobile layout',
    );
  } finally {
    await browser.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
