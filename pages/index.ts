import { Page, Locator, expect } from '@playwright/test';

// ─── Base Page ────────────────────────────────────────────────────
export class BasePage {
  constructor(protected page: Page) {}

  async goto(path = '/') {
    await this.page.goto(path);
    await this.page.waitForLoadState('domcontentloaded');
  }

  async getTitle(): Promise<string> {
    return this.page.title();
  }

  async isVisible(selector: string): Promise<boolean> {
    return this.page.locator(selector).isVisible();
  }

  async takeScreenshot(name: string) {
    await this.page.screenshot({ path: `test-results/screenshots/${name}.png`, fullPage: true });
  }

  async getConsoleErrors(): Promise<string[]> {
    const errors: string[] = [];
    this.page.on('console', msg => {
      if (msg.type() === 'error') errors.push(msg.text());
    });
    return errors;
  }
}

// ─── Home Page ────────────────────────────────────────────────────
export class HomePage extends BasePage {
  readonly featuredProducts: Locator;
  readonly categoryMenu: Locator;
  readonly searchInput: Locator;
  readonly cartButton: Locator;
  readonly signupLoginButton: Locator;

  constructor(page: Page) {
    super(page);
    this.featuredProducts = page.locator('.features_items');
    this.categoryMenu = page.locator('.left-sidebar');
    this.searchInput = page.locator('#search_product');
    this.cartButton = page.locator('a[href="/view_cart"]').first();
    this.signupLoginButton = page.locator('a[href="/login"]');
  }

  async goto() {
    await super.goto('/');
  }

  async searchProduct(query: string) {
    await this.searchInput.fill(query);
    await this.page.locator('#submit_search').click();
    await this.page.waitForLoadState('domcontentloaded');
  }

  async clickCategory(category: string) {
    await this.page.locator(`.panel-title a:has-text("${category}")`).click();
    await this.page.waitForLoadState('networkidle');
  }

  async getFeaturedProductCount(): Promise<number> {
    return this.page.locator('.features_items .col-sm-4').count();
  }

  async addFirstProductToCart() {
    await this.page.locator('.add-to-cart').first().click();
    await this.page.waitForTimeout(1000);
  }
}

// ─── Products Page ────────────────────────────────────────────────
export class ProductsPage extends BasePage {
  readonly productCards: Locator;
  readonly searchResults: Locator;

  constructor(page: Page) {
    super(page);
    this.productCards = page.locator('.productinfo');
    this.searchResults = page.locator('#search-section .col-sm-4');
  }

  async goto() {
    await super.goto('/products');
  }

  async getProductCount(): Promise<number> {
    return this.productCards.count();
  }

  async getProductNames(): Promise<string[]> {
    const names = await this.page.locator('.productinfo p').allTextContents();
    return names.map(n => n.trim()).filter(Boolean);
  }

  async addProductToCart(index: number) {
    const products = this.page.locator('.product-overlay .add-to-cart');
    await this.page.locator('.features_items .col-sm-4').nth(index).hover();
    await products.nth(index).click();
    await this.page.waitForTimeout(800);
  }

  async viewProductDetail(index: number) {
    await this.page.locator('.choose a').nth(index).click();
    await this.page.waitForLoadState('networkidle');
  }

  async filterByCategory(category: string) {
    await this.page.locator(`.panel-title a:has-text("${category}")`).click();
    await this.page.waitForLoadState('networkidle');
  }
}

// ─── Cart Page ────────────────────────────────────────────────────
export class CartPage extends BasePage {
  readonly cartItems: Locator;
  readonly proceedToCheckoutBtn: Locator;
  readonly emptyCartMessage: Locator;

  constructor(page: Page) {
    super(page);
    this.cartItems = page.locator('#cart_info_table tbody tr');
    this.proceedToCheckoutBtn = page.locator('.check_out');
    this.emptyCartMessage = page.locator('#empty_cart');
  }

  async goto() {
    await super.goto('/view_cart');
  }

  async getCartItemCount(): Promise<number> {
    return this.cartItems.count();
  }

  async getCartItemNames(): Promise<string[]> {
    return this.page.locator('.cart_description h4 a').allTextContents();
  }

  async getTotalPrice(): Promise<string> {
    const prices = await this.page.locator('.cart_total_price').allTextContents();
    return prices[prices.length - 1]?.trim() ?? '0';
  }

  async removeItem(index: number) {
    await this.page.locator('.cart_quantity_delete').nth(index).click();
    await this.page.waitForTimeout(500);
  }

  async isCartEmpty(): Promise<boolean> {
    return this.emptyCartMessage.isVisible();
  }
}

// ─── Login Page ───────────────────────────────────────────────────
export class LoginPage extends BasePage {
  readonly emailInput: Locator;
  readonly passwordInput: Locator;
  readonly loginButton: Locator;
  readonly errorMessage: Locator;
  readonly signupNameInput: Locator;
  readonly signupEmailInput: Locator;
  readonly signupButton: Locator;

  constructor(page: Page) {
    super(page);
    this.emailInput = page.locator('[data-qa="login-email"]');
    this.passwordInput = page.locator('[data-qa="login-password"]');
    this.loginButton = page.locator('[data-qa="login-button"]');
    this.errorMessage = page.locator('p:has-text("Your email or password is incorrect")');
    this.signupNameInput = page.locator('[data-qa="signup-name"]');
    this.signupEmailInput = page.locator('[data-qa="signup-email"]');
    this.signupButton = page.locator('[data-qa="signup-button"]');
  }

  async goto() {
    await super.goto('/login');
  }

  async login(email: string, password: string) {
    await this.emailInput.fill(email);
    await this.passwordInput.fill(password);
    await this.loginButton.click();
    await this.page.waitForLoadState('domcontentloaded');
  }

  async signup(name: string, email: string) {
    await this.signupNameInput.fill(name);
    await this.signupEmailInput.fill(email);
    await this.signupButton.click();
    await this.page.waitForLoadState('domcontentloaded');
  }

  async isLoginErrorVisible(): Promise<boolean> {
    return this.errorMessage.isVisible();
  }
}
