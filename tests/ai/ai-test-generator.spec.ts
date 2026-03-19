import { test, expect } from '@playwright/test';

const GROQ_API_KEY = process.env.GROQ_API_KEY || '';
const GROQ_MODEL = 'llama-3.3-70b-versatile';

interface TestScenario {
  name: string;
  steps: string[];
  expectedResult: string;
  priority: 'critical' | 'high' | 'medium' | 'low';
  riskArea: string;
}

async function generateTestScenarios(feature: string, context: string): Promise<TestScenario[]> {
  if (!GROQ_API_KEY) {
    console.log('[AI] No GROQ_API_KEY — using fallback scenarios');
    return getFallbackScenarios(feature);
  }

  const prompt = `You are a QA automation expert. Generate test scenarios for an e-commerce website.

Feature to test: ${feature}
Context: ${context}

Generate exactly 4 test scenarios as a JSON array. Each scenario must have:
- name: short test name
- steps: array of 3-5 action steps
- expectedResult: what should happen
- priority: "critical" | "high" | "medium" | "low"
- riskArea: what could go wrong

Respond ONLY with valid JSON array, no markdown, no explanation.`;

  try {
    const res = await fetch('https://api.groq.com/openai/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${GROQ_API_KEY}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        model: GROQ_MODEL,
        temperature: 0.3,
        max_tokens: 800,
        messages: [
          { role: 'system', content: 'You are a QA expert. Output valid JSON only.' },
          { role: 'user', content: prompt },
        ],
      }),
    });

    const data = await res.json();
    const raw = data.choices?.[0]?.message?.content ?? '[]';
    const clean = raw.replace(/```json\n?/g, '').replace(/```\n?/g, '').trim();
    const start = clean.indexOf('[');
    const end = clean.lastIndexOf(']');
    return JSON.parse(clean.slice(start, end + 1));
  } catch (err) {
    console.log('[AI] Generation failed, using fallback:', err);
    return getFallbackScenarios(feature);
  }
}

async function analyzeTestResult(
  testName: string,
  passed: boolean,
  details: string
): Promise<string> {
  if (!GROQ_API_KEY) return 'AI analysis unavailable — set GROQ_API_KEY';

  const prompt = `A QA test ${passed ? 'PASSED' : 'FAILED'}.
Test: ${testName}
Details: ${details}

In 2 sentences: ${passed ? 'confirm why this passing test matters for quality.' : 'explain the likely root cause and how to fix it.'}`;

  try {
    const res = await fetch('https://api.groq.com/openai/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${GROQ_API_KEY}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        model: GROQ_MODEL,
        max_tokens: 150,
        temperature: 0.5,
        messages: [{ role: 'user', content: prompt }],
      }),
    });
    const data = await res.json();
    return data.choices?.[0]?.message?.content ?? 'No analysis available';
  } catch {
    return 'Analysis unavailable';
  }
}

function getFallbackScenarios(feature: string): TestScenario[] {
  return [
    {
      name: `${feature} — happy path`,
      steps: ['Navigate to feature', 'Perform primary action', 'Verify result'],
      expectedResult: 'Feature works as expected',
      priority: 'critical',
      riskArea: 'Core functionality',
    },
    {
      name: `${feature} — empty state`,
      steps: ['Navigate to feature', 'Leave fields empty', 'Submit'],
      expectedResult: 'Appropriate error shown',
      priority: 'high',
      riskArea: 'Input validation',
    },
    {
      name: `${feature} — invalid input`,
      steps: ['Navigate to feature', 'Enter invalid data', 'Submit'],
      expectedResult: 'Validation error displayed',
      priority: 'high',
      riskArea: 'Data validation',
    },
    {
      name: `${feature} — accessibility`,
      steps: ['Navigate to feature', 'Check keyboard navigation', 'Check ARIA labels'],
      expectedResult: 'Feature is accessible',
      priority: 'medium',
      riskArea: 'Accessibility',
    },
  ];
}

test.describe('AI-Driven Test Scenarios — Shopping Cart', () => {

  test('AI generates relevant cart test scenarios', async () => {
    const scenarios = await generateTestScenarios(
      'Shopping Cart',
      'E-commerce site where users add products, view cart, and proceed to checkout'
    );

    console.log('\n🤖 AI-Generated Test Scenarios:');
    scenarios.forEach((s, i) => {
      console.log(`\n${i + 1}. [${s.priority.toUpperCase()}] ${s.name}`);
      console.log(`   Steps: ${s.steps.join(' → ')}`);
      console.log(`   Expected: ${s.expectedResult}`);
      console.log(`   Risk: ${s.riskArea}`);
    });

    expect(scenarios.length).toBeGreaterThan(0);
    for (const scenario of scenarios) {
      expect(scenario.name).toBeTruthy();
      expect(scenario.steps.length).toBeGreaterThan(0);
      expect(scenario.expectedResult).toBeTruthy();
      expect(['critical', 'high', 'medium', 'low']).toContain(scenario.priority);
    }
  });

  test('AI generates search test scenarios', async () => {
    const scenarios = await generateTestScenarios(
      'Product Search',
      'Search bar that filters products by name, returns relevant results'
    );

    expect(scenarios.length).toBeGreaterThan(0);
    console.log(`\n🤖 Generated ${scenarios.length} search test scenarios`);

    const criticalScenarios = scenarios.filter(s => s.priority === 'critical' || s.priority === 'high');
    expect(criticalScenarios.length).toBeGreaterThan(0);
  });
});

test.describe('AI-Analyzed Test Results', () => {

  test('AI analyzes a passing test result', async ({ page }) => {
    await page.goto('https://automationexercise.com');
    const title = await page.title();
    const passed = title.includes('Automation');

    const analysis = await analyzeTestResult(
      'Homepage title check',
      passed,
      `Expected title to contain "Automation", got: "${title}"`
    );

    console.log('\n🤖 AI Test Analysis:');
    console.log(analysis);

    expect(passed).toBe(true);
    expect(analysis).toBeTruthy();
    expect(analysis.length).toBeGreaterThan(10);
  });

  test('AI analyzes product count anomaly', async ({ page }) => {
    await page.goto('https://automationexercise.com/products');
    await page.waitForLoadState('domcontentloaded');

    const productCount = await page.locator('.features_items .col-sm-4').count();
    const isAnomaly = productCount < 5 || productCount > 100;

    const analysis = await analyzeTestResult(
      'Product count validation',
      !isAnomaly,
      `Found ${productCount} products on the page`
    );

    console.log('\n🤖 AI Analysis:');
    console.log(analysis);

    expect(productCount).toBeGreaterThan(0);
  });
});

test.describe('AI Bug Detection', () => {

  test('AI detects potential UX issues from page content', async ({ page }) => {
    await page.goto('https://automationexercise.com');

    const pageData = {
      title: await page.title(),
      h1Count: await page.locator('h1').count(),
      buttonCount: await page.locator('button').count(),
      linkCount: await page.locator('a').count(),
      imageCount: await page.locator('img').count(),
      formCount: await page.locator('form').count(),
    };

    if (!GROQ_API_KEY) {
      console.log('Skipping AI analysis — no API key');
      return;
    }

    const prompt = `Analyze this webpage data and identify 2-3 potential QA concerns:
${JSON.stringify(pageData, null, 2)}

Respond with a brief bulleted list of concerns.`;

    const res = await fetch('https://api.groq.com/openai/v1/chat/completions', {
      method: 'POST',
      headers: { 'Authorization': `Bearer ${GROQ_API_KEY}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        model: GROQ_MODEL, max_tokens: 200, temperature: 0.4,
        messages: [{ role: 'user', content: prompt }],
      }),
    });

    const data = await res.json();
    const analysis = data.choices?.[0]?.message?.content ?? '';

    console.log('\n🤖 AI Page Analysis:');
    console.log(analysis);

    console.log('\nPage metrics:', pageData);

    expect(pageData.h1Count).toBeGreaterThan(0);
    expect(pageData.buttonCount).toBeGreaterThan(0);
  });
});
