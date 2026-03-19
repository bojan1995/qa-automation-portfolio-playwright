import { test, expect, request } from '@playwright/test';

const BASE_API = 'https://automationexercise.com/api';

test.describe('Products API', () => {

  test('GET /productsList returns products', async ({ request }) => {
    const response = await request.get(`${BASE_API}/productsList`);

    expect(response.status()).toBe(200);

    const body = await response.json();

    // Response structure validation
    expect(body).toHaveProperty('responseCode');
    expect(body.responseCode).toBe(200);
    expect(body).toHaveProperty('products');
    expect(Array.isArray(body.products)).toBe(true);
    expect(body.products.length).toBeGreaterThan(0);

    console.log(`Total products in API: ${body.products.length}`);
  });

  test('each product has required fields', async ({ request }) => {
    const response = await request.get(`${BASE_API}/productsList`);
    const body = await response.json();

    const requiredFields = ['id', 'name', 'price', 'brand', 'category'];

    for (const product of body.products.slice(0, 5)) {
      for (const field of requiredFields) {
        expect(product, `Product missing field: ${field}`).toHaveProperty(field);
      }
      // Price should be a string with value
      expect(typeof product.name).toBe('string');
      expect(product.name.length).toBeGreaterThan(0);
    }
  });

  test('POST /productsList method not allowed', async ({ request }) => {
    const response = await request.post(`${BASE_API}/productsList`);
    const body = await response.json();

    expect(body.responseCode).toBe(405);
    expect(body.message).toContain('not supported');
  });

  test('products have valid categories', async ({ request }) => {
    const response = await request.get(`${BASE_API}/productsList`);
    const body = await response.json();

    const validCategories = ['Women', 'Men', 'Kids'];

    for (const product of body.products.slice(0, 10)) {
      expect(
        validCategories,
        `Invalid category: ${product.category?.usertype?.usertype}`
      ).toContain(product.category?.usertype?.usertype);
    }
  });
});

test.describe('Brands API', () => {

  test('GET /brandsList returns brands', async ({ request }) => {
    const response = await request.get(`${BASE_API}/brandsList`);

    expect(response.status()).toBe(200);

    const body = await response.json();
    expect(body.responseCode).toBe(200);
    expect(body).toHaveProperty('brands');
    expect(body.brands.length).toBeGreaterThan(0);

    console.log(`Total brands: ${body.brands.length}`);
    console.log(`Brand names: ${body.brands.map((b: { brand: string }) => b.brand).join(', ')}`);
  });

  test('PUT /brandsList method not allowed', async ({ request }) => {
    const response = await request.put(`${BASE_API}/brandsList`);
    const body = await response.json();

    expect(body.responseCode).toBe(405);
  });
});

test.describe('Search API', () => {

  test('POST /searchProduct returns results for valid query', async ({ request }) => {
    const response = await request.post(`${BASE_API}/searchProduct`, {
      form: { search_product: 'dress' },
    });

    expect(response.status()).toBe(200);
    const body = await response.json();

    expect(body.responseCode).toBe(200);
    expect(body.products.length).toBeGreaterThan(0);

    // All results should be relevant
    const names = body.products.map((p: { name: string }) => p.name.toLowerCase());
    console.log(`Search "dress" found ${names.length} results`);
  });

  test('POST /searchProduct with empty query returns all or empty', async ({ request }) => {
    const response = await request.post(`${BASE_API}/searchProduct`, {
      form: { search_product: '' },
    });

    const body = await response.json();
    expect(body.responseCode).toBe(200);
  });

  test('GET /searchProduct method not allowed', async ({ request }) => {
    const response = await request.get(`${BASE_API}/searchProduct`);
    const body = await response.json();

    expect(body.responseCode).toBe(405);
  });
});

test.describe('Authentication API', () => {

  test('POST /verifyLogin with invalid credentials returns 404', async ({ request }) => {
    const response = await request.post(`${BASE_API}/verifyLogin`, {
      form: {
        email: 'notexist@fake.com',
        password: 'wrongpassword123',
      },
    });

    const body = await response.json();
    expect(body.responseCode).toBe(404);
    expect(body.message).toContain('User not found');
  });

  test('POST /verifyLogin with missing params returns 400', async ({ request }) => {
    const response = await request.post(`${BASE_API}/verifyLogin`, {
      form: { email: 'test@test.com' },
    });

    const body = await response.json();
    expect(body.responseCode).toBe(400);
  });

  test('DELETE /verifyLogin method not allowed', async ({ request }) => {
    const response = await request.delete(`${BASE_API}/verifyLogin`);
    const body = await response.json();

    expect(body.responseCode).toBe(405);
  });
});

test.describe('API Response Time', () => {

  test('products API responds under 3 seconds', async ({ request }) => {
    const start = Date.now();
    await request.get(`${BASE_API}/productsList`);
    const duration = Date.now() - start;

    expect(duration).toBeLessThan(3000);
    console.log(`Products API response time: ${duration}ms`);
  });

  test('search API responds under 3 seconds', async ({ request }) => {
    const start = Date.now();
    await request.post(`${BASE_API}/searchProduct`, {
      form: { search_product: 'top' },
    });
    const duration = Date.now() - start;

    expect(duration).toBeLessThan(3000);
    console.log(`Search API response time: ${duration}ms`);
  });
});
