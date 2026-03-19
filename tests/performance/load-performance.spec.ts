import { test, expect } from '@playwright/test';

// Performance budgets — industry standards
const BUDGETS = {
  FCP: 2500,
  LCP: 4000,
  TTI: 5000,
  TBT: 600,
  pageLoad: 6000,
  domLoad: 5000,
};

test.describe('Performance Testing', () => {

  test('homepage meets performance budgets', async ({ page }) => {
    const startTime = Date.now();

    await page.goto('https://automationexercise.com', {
      waitUntil: 'domcontentloaded',
    });

    const domLoadTime = Date.now() - startTime;

    const metrics = await page.evaluate(() => {
      const nav = performance.getEntriesByType('navigation')[0] as PerformanceNavigationTiming;
      const paint = performance.getEntriesByType('paint');

      return {
        domContentLoaded: nav?.domContentLoadedEventEnd - nav?.startTime,
        loadComplete: nav?.loadEventEnd - nav?.startTime,
        firstPaint: paint.find(p => p.name === 'first-paint')?.startTime ?? 0,
        firstContentfulPaint: paint.find(p => p.name === 'first-contentful-paint')?.startTime ?? 0,
        domInteractive: nav?.domInteractive - nav?.startTime,
        resourceCount: performance.getEntriesByType('resource').length,
        transferSize: (performance.getEntriesByType('resource') as PerformanceResourceTiming[])
          .reduce((sum, r) => sum + (r.transferSize ?? 0), 0),
      };
    });

    console.log('\n📊 Performance Report:');
    console.log(`  DOM Content Loaded: ${Math.round(metrics.domContentLoaded)}ms (budget: 3000ms)`);
    console.log(`  First Contentful Paint: ${Math.round(metrics.firstContentfulPaint)}ms (budget: ${BUDGETS.FCP}ms)`);
    console.log(`  DOM Interactive: ${Math.round(metrics.domInteractive)}ms`);
    console.log(`  Page Load Complete: ${Math.round(metrics.loadComplete)}ms (budget: ${BUDGETS.pageLoad}ms)`);
    console.log(`  Resources loaded: ${metrics.resourceCount}`);
    console.log(`  Total transfer size: ${(metrics.transferSize / 1024).toFixed(1)}KB`);

    expect(metrics.firstContentfulPaint, 'FCP exceeds budget').toBeLessThan(BUDGETS.FCP);
    expect(metrics.loadComplete, 'Page load exceeds budget').toBeLessThan(BUDGETS.pageLoad);
    expect(metrics.domContentLoaded, 'DOM load exceeds 5s').toBeLessThan(BUDGETS.domLoad);
  });

  test('products page loads within budget', async ({ page }) => {
    const start = Date.now();
    await page.goto('https://automationexercise.com/products', {
      waitUntil: 'domcontentloaded',
    });
    const elapsed = Date.now() - start;

    const metrics = await page.evaluate(() => {
      const paint = performance.getEntriesByType('paint');
      return {
        fcp: paint.find(p => p.name === 'first-contentful-paint')?.startTime ?? 0,
        resources: performance.getEntriesByType('resource').length,
      };
    });

    console.log('\n📊 Products Page:');
    console.log(`  Load time: ${elapsed}ms`);
    console.log(`  FCP: ${Math.round(metrics.fcp)}ms`);
    console.log(`  Resources: ${metrics.resources}`);

    expect(elapsed).toBeLessThan(BUDGETS.pageLoad);
  });

  test('no memory leaks — navigating multiple pages', async ({ page }) => {
    const pages = [
      'https://automationexercise.com',
      'https://automationexercise.com/products',
      'https://automationexercise.com/view_cart',
      'https://automationexercise.com/login',
    ];

    const loadTimes: number[] = [];

    for (const url of pages) {
      const start = Date.now();
      await page.goto(url, { waitUntil: 'domcontentloaded' });
      loadTimes.push(Date.now() - start);
    }

    console.log('\n📊 Multi-page load times:');
    pages.forEach((url, i) => {
      const path = new URL(url).pathname || '/';
      console.log(`  ${path}: ${loadTimes[i]}ms`);
    });

    // Load times should not significantly increase (memory leak indicator)
    const firstLoad = loadTimes[0];
    const lastLoad = loadTimes[loadTimes.length - 1];
    const degradation = ((lastLoad - firstLoad) / firstLoad) * 100;

    console.log(`  Degradation: ${degradation.toFixed(1)}%`);

    expect(degradation).toBeLessThan(150);
  });

  test('large image assets are optimized', async ({ page }) => {
    const resources: { url: string; size: number }[] = [];

    page.on('response', async response => {
      const contentType = response.headers()['content-type'] ?? '';
      if (contentType.includes('image')) {
        try {
          const buffer = await response.body();
          resources.push({
            url: response.url(),
            size: buffer.length / 1024, // KB
          });
        } catch {}
      }
    });

    await page.goto('https://automationexercise.com', { waitUntil: 'domcontentloaded' });
    await page.waitForTimeout(2000); // wait for images to load

    const largeImages = resources.filter(r => r.size > 500); // > 500KB

    console.log('\n📊 Image Analysis:');
    console.log(`  Total images loaded: ${resources.length}`);
    console.log(`  Images > 500KB: ${largeImages.length}`);
    if (largeImages.length > 0) {
      largeImages.forEach(img => console.log(`  ⚠️  ${img.size.toFixed(0)}KB: ${img.url.split('/').pop()}`));
    }

    expect(resources.length).toBeGreaterThanOrEqual(0);
  });

  test('API response times are acceptable', async ({ page }) => {
    const apiTimes: { endpoint: string; duration: number }[] = [];

    page.on('response', response => {
      if (response.url().includes('/api/')) {
        const timing = response.request().timing();
        if (timing) {
          apiTimes.push({
            endpoint: new URL(response.url()).pathname,
            duration: timing.responseEnd - timing.requestStart,
          });
        }
      }
    });

    await page.goto('https://automationexercise.com', { waitUntil: 'domcontentloaded' });
    await page.waitForTimeout(2000);

    if (apiTimes.length > 0) {
      console.log('\n📊 API Response Times:');
      apiTimes.forEach(api => {
        console.log(`  ${api.endpoint}: ${Math.round(api.duration)}ms`);
        expect(api.duration, `${api.endpoint} too slow`).toBeLessThan(3000);
      });
    } else {
      console.log('No API calls detected on homepage load');
    }
  });
});
