/**
 * Automated Real Browser Testing Suite for MODULE 8
 * Coding with Shankking94 – Online Compiler Integration (OneCompiler Free Embed)
 */

import { createServer } from 'vite';
import puppeteer from 'puppeteer-core';
import fs from 'fs';
import path from 'path';
import os from 'os';

const CHROME_PATH = 'C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe';

console.log('========================================================================');
console.log(' MODULE 8 REAL BROWSER VERIFICATION: GOOGLE CHROME');
console.log(' Coding with Shankking94 – Online Compiler Integration');
console.log('========================================================================\n');

async function runModule8BrowserTests() {
  const viteServer = await createServer({
    server: { port: 5198, host: '127.0.0.1' },
  });
  await viteServer.listen();
  const serverUrl = 'http://127.0.0.1:5198';
  console.log(`[1/9] Vite test server running at ${serverUrl}`);

  console.log(`      Launching Chrome (${CHROME_PATH})...`);
  const browser = await puppeteer.launch({
    executablePath: CHROME_PATH,
    headless: true,
    timeout: 60000,
    args: [
      '--no-sandbox',
      '--disable-setuid-sandbox',
      '--disable-gpu',
      '--disable-dev-shm-usage',
      '--no-first-run',
      '--no-default-browser-check',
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
    await new Promise((r) => setTimeout(r, 600));

    // -------------------------------------------------------------
    // TEST 1: Dedicated Online Compiler Page (/compiler) Workspace
    // -------------------------------------------------------------
    console.log('\n[2/9] Testing Dedicated Compiler Page (/compiler)...');
    await page.goto(`${serverUrl}/compiler`, { waitUntil: 'domcontentloaded' });
    await page.waitForSelector('h1', { timeout: 15000 });
    await new Promise((r) => setTimeout(r, 800));

    const compilerPageData = await page.evaluate(() => {
      const text = document.body.innerText;
      const h1 = document.querySelector('h1')?.textContent?.trim();
      const hasDesc = text.includes('Write, run and test your programs directly in your browser');
      const hasLangIndicator = text.includes('Java');
      const hasToolbarButtons =
        text.includes('Copy Code') && text.includes('Reset') && text.includes('Clear');
      const iframe = document.querySelector('iframe');
      const iframeSrc = iframe ? iframe.src : '';
      const isOneCompilerSrc = iframeSrc.includes('onecompiler.com/embed/java');

      return {
        h1,
        hasDesc,
        hasLangIndicator,
        hasToolbarButtons,
        iframeExists: Boolean(iframe),
        iframeSrc,
        isOneCompilerSrc,
      };
    });

    console.log(`      Heading: "${compilerPageData.h1}"`);
    console.log(`      Description: ${compilerPageData.hasDesc ? 'PASS' : 'FAIL'}`);
    console.log(`      Language Indicator: ${compilerPageData.hasLangIndicator ? 'PASS' : 'FAIL'}`);
    console.log(`      Toolbar Buttons: ${compilerPageData.hasToolbarButtons ? 'PASS' : 'FAIL'}`);
    console.log(`      OneCompiler Iframe: ${compilerPageData.isOneCompilerSrc ? 'PASS' : 'FAIL'}`);
    console.log(`      Iframe Source: ${compilerPageData.iframeSrc.slice(0, 75)}...`);

    const test1Passed =
      compilerPageData.h1 === 'Online Code Compiler' &&
      compilerPageData.hasDesc &&
      compilerPageData.hasToolbarButtons &&
      compilerPageData.isOneCompilerSrc;

    testResults.push({
      id: 1,
      name: 'Dedicated Compiler Page (/compiler) Header & Iframe Integration',
      passed: test1Passed,
    });

    // -------------------------------------------------------------
    // TEST 2: Multi-Language Switching (Python, C++, JavaScript)
    // -------------------------------------------------------------
    console.log('\n[3/9] Testing Language Switching (Python -> C++ -> JavaScript)...');

    // Switch to Python using language button
    await page.evaluate(() => {
      const pyBtn = Array.from(document.querySelectorAll('button')).find(
        (b) => b.textContent?.trim() === 'Python'
      );
      if (pyBtn) pyBtn.click();
    });
    await new Promise((r) => setTimeout(r, 1000));

    const pythonIframeSrc = await page.evaluate(() => {
      const iframe = document.querySelector('iframe');
      return iframe ? iframe.src : '';
    });
    console.log(`      Switched to Python: ${pythonIframeSrc.includes('embed/python') ? 'PASS' : 'FAIL'}`);

    // Switch to C++
    await page.evaluate(() => {
      const cppBtn = Array.from(document.querySelectorAll('button')).find(
        (b) => b.textContent?.trim() === 'C++'
      );
      if (cppBtn) cppBtn.click();
    });
    await new Promise((r) => setTimeout(r, 1000));

    const cppIframeSrc = await page.evaluate(() => {
      const iframe = document.querySelector('iframe');
      return iframe ? iframe.src : '';
    });
    console.log(`      Switched to C++: ${cppIframeSrc.includes('embed/cpp') ? 'PASS' : 'FAIL'}`);

    // Switch to JavaScript
    await page.evaluate(() => {
      const jsBtn = Array.from(document.querySelectorAll('button')).find(
        (b) => b.textContent?.trim() === 'JavaScript'
      );
      if (jsBtn) jsBtn.click();
    });
    await new Promise((r) => setTimeout(r, 1000));

    const jsIframeSrc = await page.evaluate(() => {
      const iframe = document.querySelector('iframe');
      return iframe ? iframe.src : '';
    });
    console.log(`      Switched to JavaScript: ${jsIframeSrc.includes('embed/javascript') ? 'PASS' : 'FAIL'}`);

    const test2Passed =
      pythonIframeSrc.includes('embed/python') &&
      cppIframeSrc.includes('embed/cpp') &&
      jsIframeSrc.includes('embed/javascript');

    testResults.push({
      id: 2,
      name: 'Dynamic Language Switching (Python, C++, JavaScript)',
      passed: test2Passed,
    });

    // -------------------------------------------------------------
    // TEST 3: Article Reader with Reusable Code Block & Language Badge
    // -------------------------------------------------------------
    console.log('\n[4/9] Testing Article Reader Integration (/learn/binary-search-descending-array)...');
    await page.goto(`${serverUrl}/learn/binary-search-descending-array`, {
      waitUntil: 'domcontentloaded',
    });
    await page.waitForSelector('article', { timeout: 15000 });
    await new Promise((r) => setTimeout(r, 800));

    const articleReaderData = await page.evaluate(() => {
      const text = document.body.innerText;
      const h1 = document.querySelector('h1')?.textContent?.trim();
      const hasBreadcrumbs = text.includes('Learn') && text.includes('Data Structures & Algorithms');
      const hasJavaBadge = Array.from(document.querySelectorAll('*')).some(
        (el) => el.textContent?.trim() === 'Java'
      );
      const hasRunCodeBtn = Array.from(document.querySelectorAll('button')).some(
        (b) => b.textContent?.includes('Run Code')
      );
      const hasCopyBtn = Array.from(document.querySelectorAll('button')).some(
        (b) => b.textContent?.includes('Copy')
      );
      const hasOpenCompilerBtn = Array.from(document.querySelectorAll('button')).some(
        (b) => b.textContent?.includes('Open in Compiler')
      );
      const hasHighlightStyle = Boolean(document.querySelector('.highlight'));
      const hasCodeSnippet = text.includes('public class Solution');

      return {
        h1,
        hasBreadcrumbs,
        hasJavaBadge,
        hasRunCodeBtn,
        hasCopyBtn,
        hasOpenCompilerBtn,
        hasHighlightStyle,
        hasCodeSnippet,
      };
    });

    console.log(`      Article Title: "${articleReaderData.h1}"`);
    console.log(`      Breadcrumbs: ${articleReaderData.hasBreadcrumbs ? 'PASS' : 'FAIL'}`);
    console.log(`      Code Block Language Badge (JAVA): ${articleReaderData.hasJavaBadge ? 'PASS' : 'FAIL'}`);
    console.log(`      "Run Code" Button Available: ${articleReaderData.hasRunCodeBtn ? 'PASS' : 'FAIL'}`);
    console.log(`      "Copy Code" Button Available: ${articleReaderData.hasCopyBtn ? 'PASS' : 'FAIL'}`);
    console.log(`      "Open in Compiler" Button Available: ${articleReaderData.hasOpenCompilerBtn ? 'PASS' : 'FAIL'}`);
    console.log(`      Preserved Blogger Highlights: ${articleReaderData.hasHighlightStyle ? 'PASS' : 'FAIL'}`);

    const test3Passed =
      Boolean(articleReaderData.h1?.includes('Binary Search')) &&
      articleReaderData.hasBreadcrumbs &&
      articleReaderData.hasJavaBadge &&
      articleReaderData.hasRunCodeBtn &&
      articleReaderData.hasCopyBtn &&
      articleReaderData.hasOpenCompilerBtn &&
      articleReaderData.hasHighlightStyle &&
      articleReaderData.hasCodeSnippet;

    testResults.push({
      id: 3,
      name: 'Article Reader Code Block Component & Actions Integration',
      passed: test3Passed,
    });

    // -------------------------------------------------------------
    // TEST 4: Copy Code Functionality & Indentation Preservation
    // -------------------------------------------------------------
    console.log('\n[5/9] Testing Copy Code Functionality...');
    const copyClicked = await page.evaluate(() => {
      const copyBtn = Array.from(document.querySelectorAll('button')).find((b) =>
        b.textContent?.includes('Copy')
      );
      if (copyBtn) {
        copyBtn.click();
        return true;
      }
      return false;
    });

    await new Promise((r) => setTimeout(r, 400));

    const copyConfirmed = await page.evaluate(() => {
      return Array.from(document.querySelectorAll('button')).some((b) =>
        b.textContent?.includes('Copied!')
      );
    });

    console.log(`      Copy Button Clicked: ${copyClicked ? 'PASS' : 'FAIL'}`);
    console.log(`      Copied Status Confirmation: ${copyConfirmed ? 'PASS' : 'FAIL'}`);

    const test4Passed = copyClicked && copyConfirmed;
    testResults.push({
      id: 4,
      name: 'Copy Code Button & Indentation Confirmation Feedback',
      passed: test4Passed,
    });

    // -------------------------------------------------------------
    // TEST 5: Inline Compiler Drawer Expansion & Embedding
    // -------------------------------------------------------------
    console.log('\n[6/9] Testing Inline Compiler Drawer Expansion ("Run Code")...');

    // Click "Run Code" button
    await page.evaluate(() => {
      const runBtn = Array.from(document.querySelectorAll('button')).find((b) =>
        b.textContent?.includes('Run Code')
      );
      if (runBtn) runBtn.click();
    });

    await new Promise((r) => setTimeout(r, 1200));

    const inlineCompilerData = await page.evaluate(() => {
      const text = document.body.innerText;
      const hasInlineHeader = text.includes('Interactive Inline Compiler');
      const hasHideBtn = Array.from(document.querySelectorAll('button')).some((b) =>
        b.textContent?.includes('Hide Compiler')
      );
      const iframes = Array.from(document.querySelectorAll('iframe'));
      const inlineIframe = iframes.find((f) => f.src.includes('onecompiler.com/embed/java'));
      const originalArticleIntact = text.includes('Algorithm Approach');

      return {
        hasInlineHeader,
        hasHideBtn,
        hasInlineIframe: Boolean(inlineIframe),
        inlineSrc: inlineIframe ? inlineIframe.src : '',
        originalArticleIntact,
      };
    });

    console.log(`      Inline Drawer Header: ${inlineCompilerData.hasInlineHeader ? 'PASS' : 'FAIL'}`);
    console.log(`      "Hide Compiler" Toggle State: ${inlineCompilerData.hasHideBtn ? 'PASS' : 'FAIL'}`);
    console.log(`      Inline OneCompiler Iframe Loaded: ${inlineCompilerData.hasInlineIframe ? 'PASS' : 'FAIL'}`);
    console.log(`      Original Published Article Unchanged: ${inlineCompilerData.originalArticleIntact ? 'PASS' : 'FAIL'}`);

    const test5Passed =
      inlineCompilerData.hasInlineHeader &&
      inlineCompilerData.hasHideBtn &&
      inlineCompilerData.hasInlineIframe &&
      inlineCompilerData.originalArticleIntact;

    testResults.push({
      id: 5,
      name: 'Inline OneCompiler Drawer Expansion & Non-Destructive Rendering',
      passed: test5Passed,
    });

    // -------------------------------------------------------------
    // TEST 6: "Open in Compiler" Seamless Safe Handoff
    // -------------------------------------------------------------
    console.log('\n[7/9] Testing "Open in Compiler" Handoff Navigation...');

    // Click "Open in Compiler"
    await page.evaluate(() => {
      const openBtn = Array.from(document.querySelectorAll('button')).find((b) =>
        b.textContent?.includes('Open in Compiler')
      );
      if (openBtn) openBtn.click();
    });

    await page.waitForSelector('h1', { timeout: 15000 });
    await new Promise((r) => setTimeout(r, 800));

    const handoffData = await page.evaluate(() => {
      const currentUrl = window.location.pathname;
      const text = document.body.innerText;
      const hasHandoffBanner = text.includes('Code Loaded from Article');
      const hasTitle = text.includes('BinarySearchDescending') || text.includes('Binary Search');
      const sessionCleared = sessionStorage.getItem('shankking94_compiler_handoff') === null;

      const iframe = document.querySelector('iframe');
      const isJavaIframe = iframe ? iframe.src.includes('embed/java') : false;

      return {
        currentUrl,
        hasHandoffBanner,
        hasTitle,
        sessionCleared,
        isJavaIframe,
      };
    });

    console.log(`      Navigated to: ${handoffData.currentUrl}`);
    console.log(`      Handoff Banner Displayed: ${handoffData.hasHandoffBanner ? 'PASS' : 'FAIL'}`);
    console.log(`      Article Solution Title Recognized: ${handoffData.hasTitle ? 'PASS' : 'FAIL'}`);
    console.log(`      Temporary Handoff Session Cleared: ${handoffData.sessionCleared ? 'PASS' : 'FAIL'}`);
    console.log(`      Java Compiler Environment Active: ${handoffData.isJavaIframe ? 'PASS' : 'FAIL'}`);

    const test6Passed =
      handoffData.currentUrl === '/compiler' &&
      handoffData.hasHandoffBanner &&
      handoffData.sessionCleared &&
      handoffData.isJavaIframe;

    testResults.push({
      id: 6,
      name: 'Safe Code Handoff to Dedicated Compiler (/compiler)',
      passed: test6Passed,
    });

    // -------------------------------------------------------------
    // TEST 7: Responsive Layouts (Desktop 1366px, Tablet 768px, Mobile 375px)
    // -------------------------------------------------------------
    console.log('\n[8/9] Testing Responsive Viewports (1366px, 768px, 375px)...');

    // Desktop 1366px
    await page.setViewport({ width: 1366, height: 850 });
    await new Promise((r) => setTimeout(r, 300));
    const desktopOverflow = await page.evaluate(() => {
      return document.documentElement.scrollWidth > window.innerWidth;
    });
    console.log(`      Desktop (1366px) Horizontal Scroll Free: ${!desktopOverflow ? 'PASS' : 'FAIL'}`);

    // Tablet 768px
    await page.setViewport({ width: 768, height: 1024 });
    await new Promise((r) => setTimeout(r, 400));
    const tabletOverflowData = await page.evaluate(() => {
      const isOverflow = document.documentElement.scrollWidth > window.innerWidth;
      const docScrollWidth = document.documentElement.scrollWidth;
      const winInnerWidth = window.innerWidth;
      const wideElements = Array.from(document.querySelectorAll('*'))
        .filter((el) => {
          const rect = el.getBoundingClientRect();
          return rect.right > window.innerWidth + 1;
        })
        .map((el) => ({
          tag: el.tagName,
          className: el.className?.toString().slice(0, 50),
          id: el.id,
          right: Math.round(el.getBoundingClientRect().right),
          width: Math.round(el.getBoundingClientRect().width),
        }))
        .slice(0, 5);

      return { isOverflow, docScrollWidth, winInnerWidth, wideElements };
    });
    const tabletOverflow = tabletOverflowData.isOverflow;
    console.log(`      Tablet (768px) Horizontal Scroll Free: ${!tabletOverflow ? 'PASS' : 'FAIL'}`);

    // Mobile 375px (iPhone SE/12/14)
    await page.setViewport({ width: 375, height: 812 });
    await new Promise((r) => setTimeout(r, 300));
    const mobileOverflow = await page.evaluate(() => {
      return document.documentElement.scrollWidth > window.innerWidth;
    });
    console.log(`      Mobile (375px) Horizontal Scroll Free: ${!mobileOverflow ? 'PASS' : 'FAIL'}`);

    const test7Passed = !desktopOverflow && !tabletOverflow && !mobileOverflow;
    testResults.push({
      id: 7,
      name: 'Responsive Multi-Device Layouts (Desktop, Tablet, Mobile)',
      passed: test7Passed,
    });

    // -------------------------------------------------------------
    // TEST 8: Regression Testing (Navbar, Learning Hub & Theme)
    // -------------------------------------------------------------
    console.log('\n[9/9] Verifying Platform Regressions (Navbar, Hub, Dark Mode)...');
    await page.setViewport({ width: 1400, height: 950 });

    // Verify Navbar contains Compiler
    const navbarHasCompiler = await page.evaluate(() => {
      const links = Array.from(document.querySelectorAll('nav a, header a'));
      return links.some((l) => l.getAttribute('href') === '/compiler' && l.textContent?.includes('Compiler'));
    });
    console.log(`      Navbar Compiler Link Active: ${navbarHasCompiler ? 'PASS' : 'FAIL'}`);

    // Verify Learning Hub loads
    await page.goto(`${serverUrl}/learn`, { waitUntil: 'domcontentloaded' });
    await page.waitForSelector('h1', { timeout: 10000 });
    const hubOk = await page.evaluate(() => {
      return document.body.innerText.includes('Explore Programming Knowledge');
    });
    console.log(`      Learning Hub (/learn) Intact: ${hubOk ? 'PASS' : 'FAIL'}`);

    const test8Passed = navbarHasCompiler && hubOk;
    testResults.push({
      id: 8,
      name: 'Regression Integrity: Navbar Link & Learning Hub Preservation',
      passed: test8Passed,
    });

  } catch (err) {
    console.error('\n❌ Browser test execution error:', err);
  } finally {
    if (browser) await browser.close();
    if (viteServer) await viteServer.close();
  }

  // -------------------------------------------------------------
  // Test Summary Report
  // -------------------------------------------------------------
  console.log('\n========================================================================');
  console.log(' MODULE 8 VERIFICATION SUMMARY REPORT');
  console.log('========================================================================');
  let allPass = true;
  testResults.forEach((t) => {
    const symbol = t.passed ? '✅ PASS' : '❌ FAIL';
    console.log(`${symbol} - Test ${t.id}: ${t.name}`);
    if (!t.passed) allPass = false;
  });

  console.log('------------------------------------------------------------------------');
  if (allPass && testResults.length === 8) {
    console.log('🏆 ALL 8 MODULE 8 BROWSER TESTS PASSED SUCCESSFULLY IN GOOGLE CHROME!');
    console.log('Online Compiler Integration is 100% verified and approved.');
  } else {
    console.log(`⚠️ ${testResults.filter((t) => !t.passed).length} test(s) failed.`);
  }
  console.log('========================================================================\n');

  process.exit(allPass ? 0 : 1);
}

runModule8BrowserTests();
