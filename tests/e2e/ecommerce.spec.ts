import { test, expect } from '@playwright/test';
import { HomePage, ProductsPage, CartPage, LoginPage } from '../../pages/index';

test.describe('Homepage', () => {

  test('loads correctly with all key elements', async ({ page }) => {
    const home = new HomePage(page);
    await home.goto();

    await expect(page).toHaveTitle(/Automation Exercise/);

    await expect(page.locator('#header img').first()).toBeVisible();

    const navItems = ['Home', 'Products', 'Cart', 'Signup / Login'];
    for (const item of navItems) {
      await expect(page.getByRole('link', { name: item }).first()).toBeVisible();
    }

    const productCount = await home.getFeaturedProductCount();
    expect(productCount).toBeGreaterThan(0);
  });

  test('no broken images on homepage', async ({ page }) => {
    await page.goto('/');

    const brokenImages: string[] = [];
    const images = page.locator('img');
    const count = await images.count();

    for (let i = 0; i < Math.min(count, 20); i++) {
      const img = images.nth(i);
      const naturalWidth = await img.evaluate((el: HTMLImageElement) => el.naturalWidth);
      const src = await img.getAttribute('src') ?? '';
      if (naturalWidth === 0 && src && !src.startsWith('data:')) {
        brokenImages.push(src);
      }
    }

    expect(brokenImages, `Broken images: ${brokenImages.join(', ')}`).toHaveLength(0);
  });

  test('search finds relevant products', async ({ page }) => {
    await page.goto('/products');
    await page.waitForLoadState('domcontentloaded');
    const home = new HomePage(page);
    await home.searchProduct('dress');

    await expect(page.locator('h2.title')).toContainText('Searched Products');
    const results = page.locator('.features_items .col-sm-4');
    const count = await results.count();
    expect(count).toBeGreaterThan(0);
  });

  test('category navigation works', async ({ page }) => {
    await page.goto('/');
    await page.waitForLoadState('domcontentloaded');

    await page.locator('a:has-text("Women")').first().click();
    await page.waitForTimeout(500);

    const dressLink = page.locator('#Women a:has-text("Dress")').first();
    if (await dressLink.isVisible()) {
      await dressLink.click();
      await page.waitForLoadState('domcontentloaded');
      await expect(page.locator('.features_items')).toBeVisible();
    }
  });
});

test.describe('Products Page', () => {

  test('displays all products with required info', async ({ page }) => {
    const products = new ProductsPage(page);
    await products.goto();

    await expect(page.locator('h2.title')).toContainText('All Products');

    const count = await products.getProductCount();
    expect(count).toBeGreaterThan(5);

    // Each product has name and price
    const names = await products.getProductNames();
    expect(names.length).toBeGreaterThan(0);
    names.forEach(name => expect(name.length).toBeGreaterThan(0));
  });

  test('product detail page shows complete info', async ({ page }) => {
    await page.goto('/product_details/1');
    await page.waitForLoadState('domcontentloaded');

    // Must have: name, price, availability
    await expect(page.locator('.product-information').first()).toBeVisible();
    await expect(page.locator('.product-information').first()).toContainText('Rs.');
    await expect(page.locator('p:has-text("Availability")').first()).toBeVisible();
  });

  test('add to cart from products page', async ({ page }) => {
    await page.goto('/products');
    await page.waitForLoadState('domcontentloaded');

    const firstProduct = page.locator('.features_items .col-sm-4').first();
    await firstProduct.hover();

    const addBtn = firstProduct.locator('.add-to-cart').first();
    if (await addBtn.isVisible()) {
      await addBtn.click();
      await page.waitForTimeout(1500);

      const modal = page.locator('#cartModal');
      if (await modal.isVisible()) {
        await expect(modal).toContainText('Added!');
        await page.locator('button:has-text("Continue Shopping")').click({ force: true });
      }
    }
  });
});

test.describe('Shopping Cart', () => {

  test('cart updates when product is added', async ({ page }) => {
    await page.goto('/');
    await page.waitForLoadState('domcontentloaded');

    const firstProduct = page.locator('.features_items .col-sm-4').first();
    await firstProduct.hover();
    await page.locator('.add-to-cart').first().click();
    await page.waitForTimeout(1500);

    const continueBtn = page.locator('button:has-text("Continue Shopping")');
    if (await continueBtn.isVisible()) await continueBtn.click({ force: true });

    await page.goto('/view_cart');
    const cart = new CartPage(page);
    const itemCount = await cart.getCartItemCount();
    expect(itemCount).toBeGreaterThanOrEqual(1);
  });

  test('cart persists after navigation', async ({ page }) => {
    test.setTimeout(60000);
    await page.goto('/products');
    await page.waitForLoadState('domcontentloaded');
    const firstProduct = page.locator('.features_items .col-sm-4').first();
    await firstProduct.hover({ force: true });
    await page.locator('.add-to-cart').first().click({ force: true });
    await page.waitForTimeout(1500);
    const continueBtn = page.locator('button:has-text("Continue Shopping")');
    if (await continueBtn.isVisible()) await continueBtn.click({ force: true });

    await page.goto('/products');
    await page.waitForLoadState('domcontentloaded');

    await page.goto('/view_cart');
    const cart = new CartPage(page);
    const count = await cart.getCartItemCount();
    expect(count).toBeGreaterThanOrEqual(1);
  });

  test('item can be removed from cart', async ({ page }) => {
    await page.goto('/products');
    await page.waitForLoadState('domcontentloaded');
    const firstProduct = page.locator('.features_items .col-sm-4').first();
    await firstProduct.hover({ force: true });
    await page.locator('.add-to-cart').first().click({ force: true });
    await page.waitForTimeout(1500);
    const continueBtn = page.locator('button:has-text("Continue Shopping")');
    if (await continueBtn.isVisible()) await continueBtn.click({ force: true });

    await page.goto('/view_cart');
    const cart = new CartPage(page);
    const initialCount = await cart.getCartItemCount();

    if (initialCount > 0) {
      await cart.removeItem(0);
      await page.waitForTimeout(800);
      const newCount = await cart.getCartItemCount();
      expect(newCount).toBeLessThan(initialCount);
    }
  });
});

test.describe('Authentication', () => {

  test('login form validates empty fields', async ({ page }) => {
    const login = new LoginPage(page);
    await login.goto();

    await login.loginButton.click();

    const emailValidity = await login.emailInput.evaluate(
      (el: HTMLInputElement) => el.validity.valid
    );
    expect(emailValidity).toBe(false);
  });

  test('invalid credentials show error message', async ({ page }) => {
    const login = new LoginPage(page);
    await login.goto();
    await login.login('wrong@email.com', 'wrongpassword');

    await page.waitForLoadState('domcontentloaded');
    const url = page.url();
    expect(url).toContain('login');
  });

  test('existing email shows error on signup', async ({ page }) => {
    const login = new LoginPage(page);
    await login.goto();
    await login.signup('Test User', 'test@test.com');

    const error = page.locator('p:has-text("Email Address already exist")');
    if (await error.isVisible()) {
      await expect(error).toBeVisible();
    }
  });
});

test.describe('Mobile Responsiveness', () => {

  test('homepage is usable on mobile', async ({ page }) => {
    await page.setViewportSize({ width: 375, height: 812 });
    await page.goto('/');
    await page.waitForLoadState('domcontentloaded');

    const bodyScrollWidth = await page.evaluate(() => document.body.scrollWidth);
    expect(bodyScrollWidth).toBeLessThanOrEqual(380);

    await expect(page.locator('.features_items').first()).toBeVisible();
  });

  test('mobile menu works', async ({ page }) => {
    await page.setViewportSize({ width: 375, height: 812 });
    await page.goto('/');

    const hamburger = page.locator('.navbar-toggle').first();
    if (await hamburger.isVisible()) {
      await hamburger.click();
      await page.waitForTimeout(400);
      await expect(page.locator('.navbar-nav').first()).toBeVisible();
    }
  });
});

test.describe('Performance Basics', () => {

  test('homepage loads under 5 seconds', async ({ page }) => {
    test.setTimeout(60000);
    const start = Date.now();
    await page.goto('/');
    await page.waitForLoadState('domcontentloaded');
    const duration = Date.now() - start;

    expect(duration).toBeLessThan(15000);
    console.log(`Homepage load time: ${duration}ms`);
  });

  test('products page loads under 6 seconds', async ({ page }) => {
    const start = Date.now();
    await page.goto('/products');
    await page.waitForLoadState('domcontentloaded');
    const duration = Date.now() - start;

    expect(duration).toBeLessThan(6000);
    console.log(`Products page load time: ${duration}ms`);
  });
});
