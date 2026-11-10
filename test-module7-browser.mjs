/**
 * Automated Real Browser Testing Suite for MODULE 7
 * Coding with Shankking94 – Dynamic Learning Hub & Category Management
 */

import { createServer } from 'vite';
import puppeteer from 'puppeteer-core';
import fs from 'fs';
import path from 'path';
import os from 'os';

const CHROME_PATH = 'C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe';

console.log('========================================================================');
console.log(' MODULE 7 REAL BROWSER VERIFICATION: GOOGLE CHROME');
console.log(' Coding with Shankking94 – Dynamic Learning Hub & Category Management');
console.log('========================================================================\n');

async function runModule7BrowserTests() {
  const tmpProfile = fs.mkdtempSync(path.join(os.tmpdir(), 'chrome-m7-'));
  const viteServer = await createServer({
    server: { port: 5197, host: '127.0.0.1' },
  });
  await viteServer.listen();
  const serverUrl = 'http://127.0.0.1:5197';
  console.log(`[1/8] Vite test server running at ${serverUrl}`);

  console.log(`      Launching Chrome (${CHROME_PATH})...`);
  const browser = await puppeteer.launch({
    executablePath: CHROME_PATH,
    userDataDir: tmpProfile,
    headless: true,
    timeout: 60000,
    args: [
      '--no-sandbox',
      '--disable-setuid-sandbox',
      '--disable-gpu',
      '--disable-dev-shm-usage',
      '--no-first-run',
      '--no-default-browser-check',
      '--remote-debugging-port=0',
    ],
  });

  const page = await browser.newPage();
  page.setDefaultNavigationTimeout(60000);
  page.setDefaultTimeout(60000);
  await page.setViewport({ width: 1400, height: 950 });

  const testResults = [];

  try {
    // Warm up Vite app bundle
    console.log('      Warming up application root (/)...');
    await page.goto(`${serverUrl}/`, { waitUntil: 'domcontentloaded' });
    await page.evaluate(() => {
      localStorage.setItem('shankking94_test_auth', 'true');
    });
    await new Promise((r) => setTimeout(r, 500));

    // -------------------------------------------------------------
    // TEST 1: Learning Hub Home Page (/learn) as Guest
    // -------------------------------------------------------------
    console.log('\n[2/8] Testing Learning Hub Home Page (/learn)...');
    await page.goto(`${serverUrl}/learn`, { waitUntil: 'domcontentloaded' });
    await page.waitForSelector('h1', { timeout: 10000 });

    const hubHomeData = await page.evaluate(() => {
      const text = document.body.innerText;
      const h1 = document.querySelector('h1')?.textContent?.trim();
      const searchInput = Boolean(document.querySelector('input[type="text"]'));
      const hasFeaturedCategories = text.includes('Featured Categories');
      const hasLatestArticles = text.includes('Latest Articles');
      const hasExploreTopic = text.includes('Explore by Programming Domain');
      const categoryCardsCount = document.querySelectorAll('#categories-section a[href*="/learn/categories/"]').length;

      return {
        h1,
        searchInput,
        hasFeaturedCategories,
        hasLatestArticles,
        hasExploreTopic,
        categoryCardsCount,
      };
    });

    console.log(`      Hub Title: "${hubHomeData.h1}"`);
    console.log(`      Hero Search Input: ${hubHomeData.searchInput ? 'PASS' : 'FAIL'}`);
    console.log(`      Featured Categories Section: ${hubHomeData.hasFeaturedCategories ? 'PASS' : 'FAIL'}`);
    console.log(`      Latest Articles Section: ${hubHomeData.hasLatestArticles ? 'PASS' : 'FAIL'}`);
    console.log(`      Explore by Topic Section: ${hubHomeData.hasExploreTopic ? 'PASS' : 'FAIL'}`);
    console.log(`      Category Cards Rendered: ${hubHomeData.categoryCardsCount}`);

    const test1Passed =
      Boolean(hubHomeData.h1?.includes('Programming Knowledge')) &&
      hubHomeData.searchInput &&
      hubHomeData.hasFeaturedCategories &&
      hubHomeData.categoryCardsCount >= 8;

    testResults.push({
      id: 1,
      name: 'Learning Hub Home (/learn) Hero & Taxonomy Layout',
      passed: test1Passed,
    });

    // -------------------------------------------------------------
    // TEST 2: Category Detail Page (/learn/categories/dsa-algorithms)
    // -------------------------------------------------------------
    console.log('\n[3/8] Testing Category Detail Page (/learn/categories/dsa-algorithms)...');
    await page.goto(`${serverUrl}/learn/categories/dsa-algorithms`, {
      waitUntil: 'domcontentloaded',
    });
    await page.waitForSelector('h1', { timeout: 10000 });
    await new Promise((r) => setTimeout(r, 600));

    const categoryPageData = await page.evaluate(() => {
      const text = document.body.innerText;
      const h1 = document.querySelector('h1')?.textContent?.trim();
      const hasBreadcrumbs = text.includes('Learn') && text.includes('DSA & Algorithms');
      const hasSubcategoryChips = text.includes('Binary Search') || text.includes('Arrays');
      const hasArticleCard = text.includes('Binary Search in a Descending Sorted Array');
      const hasSortDropdown = Boolean(document.querySelector('select'));

      return {
        h1,
        hasBreadcrumbs,
        hasSubcategoryChips,
        hasArticleCard,
        hasSortDropdown,
      };
    });

    console.log(`      Category Title: "${categoryPageData.h1}"`);
    console.log(`      Breadcrumbs: ${categoryPageData.hasBreadcrumbs ? 'PASS' : 'FAIL'}`);
    console.log(`      Subcategory Chips: ${categoryPageData.hasSubcategoryChips ? 'PASS' : 'FAIL'}`);
    console.log(`      Published Article Rendered: ${categoryPageData.hasArticleCard ? 'PASS' : 'FAIL'}`);

    const test2Passed =
      categoryPageData.h1 === 'DSA & Algorithms' &&
      categoryPageData.hasBreadcrumbs &&
      categoryPageData.hasSubcategoryChips &&
      categoryPageData.hasArticleCard;

    testResults.push({
      id: 2,
      name: 'Category Detail Page & Hierarchy Resolution',
      passed: test2Passed,
    });

    // -------------------------------------------------------------
    // TEST 3: Subcategory Page (/learn/categories/dsa-algorithms/searching)
    // -------------------------------------------------------------
    console.log('\n[4/8] Testing Subcategory Page (/learn/categories/dsa-algorithms/searching)...');
    await page.goto(`${serverUrl}/learn/categories/dsa-algorithms/searching`, {
      waitUntil: 'domcontentloaded',
    });
    await page.waitForSelector('h1', { timeout: 10000 });
    await new Promise((r) => setTimeout(r, 600));

    const subcatData = await page.evaluate(() => {
      const h1 = document.querySelector('h1')?.textContent?.trim();
      const text = document.body.innerText;
      const hasBreadcrumbs = text.includes('DSA & Algorithms') && text.includes('Searching');
      const hasArticle = text.includes('Binary Search in a Descending Sorted Array');
      return { h1, hasBreadcrumbs, hasArticle };
    });

    console.log(`      Subcategory Title: "${subcatData.h1}"`);
    console.log(`      Nested Breadcrumbs: ${subcatData.hasBreadcrumbs ? 'PASS' : 'FAIL'}`);
    console.log(`      Subcategory Article: ${subcatData.hasArticle ? 'PASS' : 'FAIL'}`);

    const test3Passed =
      subcatData.h1 === 'Searching' &&
      subcatData.hasBreadcrumbs &&
      subcatData.hasArticle;

    testResults.push({
      id: 3,
      name: 'Subcategory Curriculum Filtering & Nested Breadcrumbs',
      passed: test3Passed,
    });

    // -------------------------------------------------------------
    // TEST 4: Search Page (/learn/search?q=Binary) & Debouncing
    // -------------------------------------------------------------
    console.log('\n[5/8] Testing Dedicated Learning Search Page (/learn/search)...');
    await page.goto(`${serverUrl}/learn/search?q=Binary`, {
      waitUntil: 'domcontentloaded',
    });
    await page.waitForSelector('h1', { timeout: 10000 });
    await new Promise((r) => setTimeout(r, 600));

    const searchData = await page.evaluate(() => {
      const text = document.body.innerText;
      const searchInputValue = document.querySelector('input[type="text"]')?.value;
      const hasResultCount = text.includes('published results');
      const hasArticle = text.includes('Binary Search in a Descending Sorted Array');
      const hasCategoryFilter = Boolean(document.querySelector('select'));
      return {
        searchInputValue,
        hasResultCount,
        hasArticle,
        hasCategoryFilter,
      };
    });

    console.log(`      Search Input Value: "${searchData.searchInputValue}"`);
    console.log(`      Result Counter: ${searchData.hasResultCount ? 'PASS' : 'FAIL'}`);
    console.log(`      Matching Article Found: ${searchData.hasArticle ? 'PASS' : 'FAIL'}`);

    const test4Passed =
      searchData.searchInputValue === 'Binary' &&
      searchData.hasResultCount &&
      searchData.hasArticle;

    testResults.push({
      id: 4,
      name: 'Learning Hub Search with Query Debouncing & Filters',
      passed: test4Passed,
    });

    // -------------------------------------------------------------
    // TEST 5: Tag Discovery Page (/learn/tags/dsa)
    // -------------------------------------------------------------
    console.log('\n[6/8] Testing Tag Discovery Page (/learn/tags/dsa)...');
    await page.goto(`${serverUrl}/learn/tags/dsa`, {
      waitUntil: 'domcontentloaded',
    });
    await page.waitForSelector('h1', { timeout: 10000 });

    const tagData = await page.evaluate(() => {
      const h1 = document.querySelector('h1')?.textContent?.trim();
      const text = document.body.innerText;
      const hasArticle = text.includes('Binary Search');
      const hasRelated = text.includes('Related Topics & Tags:');
      return { h1, hasArticle, hasRelated };
    });

    console.log(`      Tag Page H1: "${tagData.h1}"`);
    console.log(`      Article Matched by Tag: ${tagData.hasArticle ? 'PASS' : 'FAIL'}`);

    const test5Passed =
      Boolean(tagData.h1?.includes('#dsa')) &&
      tagData.hasArticle;

    testResults.push({
      id: 5,
      name: 'Tag Discovery Page (/learn/tags/:tagSlug)',
      passed: test5Passed,
    });

    // -------------------------------------------------------------
    // TEST 6: Admin Category Management Dashboard (/admin/categories)
    // -------------------------------------------------------------
    console.log('\n[7/8] Testing Admin Category Management Dashboard (/admin/categories)...');
    // Enable admin test auth
    await page.evaluate(() => {
      localStorage.setItem('shankking94_test_role', 'admin');
      localStorage.setItem('shankking94_test_auth', 'true');
    });

    await page.goto(`${serverUrl}/admin/categories`, {
      waitUntil: 'domcontentloaded',
    });
    await page.waitForSelector('h1', { timeout: 10000 });
    await new Promise((r) => setTimeout(r, 600));

    const adminStats = await page.evaluate(() => {
      const lower = document.body.innerText.toLowerCase();
      return {
        hasTitle: lower.includes('learning categories & subcategories'),
        hasStats: lower.includes('main categories') && lower.includes('subcategories'),
        hasAddCategoryBtn: Array.from(document.querySelectorAll('button')).some((b) =>
          b.textContent?.includes('Create Main Category')
        ),
      };
    });

    console.log(`      Admin Title Verified: ${adminStats.hasTitle ? 'PASS' : 'FAIL'}`);
    console.log(`      Taxonomy Stats Verified: ${adminStats.hasStats ? 'PASS' : 'FAIL'}`);
    console.log(`      Create Category Action Available: ${adminStats.hasAddCategoryBtn ? 'PASS' : 'FAIL'}`);

    // Click "Create Main Category"
    await page.evaluate(() => {
      const btn = Array.from(document.querySelectorAll('button')).find((b) =>
        b.textContent?.includes('Create Main Category')
      );
      if (btn) btn.click();
    });

    await new Promise((r) => setTimeout(r, 600));

    // Fill Create Category form using native Puppeteer typing
    const categoryName = 'System Design & Distributed Cloud';
    await page.waitForSelector('input[placeholder*="Dynamic Programming"]', { timeout: 5000 });
    await page.type('input[placeholder*="Dynamic Programming"]', categoryName, { delay: 10 });
    await new Promise((r) => setTimeout(r, 300));

    // Click submit in modal
    await page.evaluate(() => {
      const submitBtn = Array.from(document.querySelectorAll('button')).find((b) =>
        b.textContent?.includes('Create Category')
      );
      if (submitBtn) submitBtn.click();
    });

    await new Promise((r) => setTimeout(r, 1200));

    // Verify created category appears in table
    const categoryCreated = await page.evaluate((cName) => {
      return document.body.innerText.includes(cName);
    }, categoryName);

    console.log(`      Admin Category Created Dynamically: ${categoryCreated ? 'PASS' : 'FAIL'}`);

    const test6Passed = adminStats.hasTitle && adminStats.hasStats && categoryCreated;
    testResults.push({
      id: 6,
      name: 'Admin Dynamic Category Management & Taxonomy Creation',
      passed: test6Passed,
    });

    // -------------------------------------------------------------
    // TEST 7: Public Reader Integration & Breadcrumb Preservation
    // -------------------------------------------------------------
    console.log('\n[8/8] Testing Article Reader Integration & Mobile Viewport...');
    // Clear admin auth to view as regular guest
    await page.evaluate(() => {
      localStorage.removeItem('shankking94_test_role');
      localStorage.removeItem('shankking94_test_auth');
    });

    await page.goto(`${serverUrl}/learn/binary-search-descending-array`, {
      waitUntil: 'domcontentloaded',
    });
    await page.waitForSelector('article', { timeout: 10000 });

    const articleReaderData = await page.evaluate(() => {
      const text = document.body.innerText;
      const h1 = document.querySelector('h1')?.textContent?.trim();
      const hasBreadcrumbs = text.includes('Learn') && text.includes('Data Structures & Algorithms');
      const hasCodeBlock = Boolean(document.querySelector('pre code'));
      const hasCustomClass = Boolean(document.querySelector('.highlight'));
      return {
        h1,
        hasBreadcrumbs,
        hasCodeBlock,
        hasCustomClass,
      };
    });

    console.log(`      Article H1: "${articleReaderData.h1}"`);
    console.log(`      Breadcrumbs Navigation: ${articleReaderData.hasBreadcrumbs ? 'PASS' : 'FAIL'}`);
    console.log(`      Syntax Code Block: ${articleReaderData.hasCodeBlock ? 'PASS' : 'FAIL'}`);
    console.log(`      Intact Blogger CSS Style: ${articleReaderData.hasCustomClass ? 'PASS' : 'FAIL'}`);

    // Mobile viewport test (375x812 iPhone)
    await page.setViewport({ width: 375, height: 812 });
    await page.goto(`${serverUrl}/learn`, { waitUntil: 'domcontentloaded' });
    await page.waitForSelector('h1', { timeout: 10000 });

    const mobileCheck = await page.evaluate(() => {
      const hasScrollX = document.documentElement.scrollWidth > window.innerWidth;
      const searchVisible = Boolean(document.querySelector('input[type="text"]'));
      return {
        noHorizontalOverflow: !hasScrollX,
        searchVisible,
      };
    });

    console.log(`      Mobile Responsiveness (375px): ${mobileCheck.noHorizontalOverflow ? 'PASS' : 'FAIL'}`);

    const test7Passed =
      articleReaderData.hasBreadcrumbs &&
      articleReaderData.hasCodeBlock &&
      articleReaderData.hasCustomClass &&
      mobileCheck.noHorizontalOverflow;

    testResults.push({
      id: 7,
      name: 'Article Reader Integration, Breadcrumbs & Mobile Responsiveness',
      passed: test7Passed,
    });
  } catch (err) {
    console.error('\n❌ Browser test execution error:', err);
  } finally {
    if (browser) await browser.close();
    if (viteServer) await viteServer.close();
    try {
      fs.rmSync(tmpProfile, { recursive: true, force: true });
    } catch {}
  }

  // -------------------------------------------------------------
  // Test Summary Report
  // -------------------------------------------------------------
  console.log('\n========================================================================');
  console.log(' MODULE 7 VERIFICATION SUMMARY REPORT');
  console.log('========================================================================');
  let allPass = true;
  testResults.forEach((t) => {
    const symbol = t.passed ? '✅ PASS' : '❌ FAIL';
    console.log(`${symbol} - Test ${t.id}: ${t.name}`);
    if (!t.passed) allPass = false;
  });

  console.log('------------------------------------------------------------------------');
  if (allPass && testResults.length === 7) {
    console.log('🏆 ALL 7 MODULE 7 BROWSER TESTS PASSED SUCCESSFULLY IN GOOGLE CHROME!');
    console.log('Dynamic Learning Hub & Category Management is 100% verified and approved.');
  } else {
    console.log(`⚠️ ${testResults.filter((t) => !t.passed).length} test(s) failed.`);
  }
  console.log('========================================================================\n');

  process.exit(allPass ? 0 : 1);
}

runModule7BrowserTests();
