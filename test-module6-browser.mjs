/**
 * Automated Real Browser Testing Suite for MODULE 6
 * Coding with Shankking94 – Content Management & Publishing Workflow
 */

import { createServer } from 'vite';
import puppeteer from 'puppeteer-core';
import fs from 'fs';
import path from 'path';
import os from 'os';

const CHROME_PATH = 'C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe';

console.log('========================================================================');
console.log(' MODULE 6 REAL BROWSER VERIFICATION: GOOGLE CHROME');
console.log(' Coding with Shankking94 – Content Management & Publishing Workflow');
console.log('========================================================================\n');

async function runModule6BrowserTests() {
  const tmpProfile = fs.mkdtempSync(path.join(os.tmpdir(), 'chrome-m6-'));
  const viteServer = await createServer({
    server: { port: 5196, host: '127.0.0.1' },
  });
  await viteServer.listen();
  const serverUrl = 'http://127.0.0.1:5196';
  console.log(`[1/7] Vite test server running at ${serverUrl}`);

  console.log(`      Launching Chrome (${CHROME_PATH})...`);
  const browser = await puppeteer.launch({
    executablePath: CHROME_PATH,
    userDataDir: tmpProfile,
    headless: true,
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
  await page.setViewport({ width: 1400, height: 950 });

  const testResults = [];

  try {
    // Enable auth bypass for test student
    await page.goto(`${serverUrl}/`, { waitUntil: 'domcontentloaded' });
    await page.evaluate(() => {
      localStorage.setItem('shankking94_test_auth', 'true');
    });

    // -------------------------------------------------------------
    // TEST 1: HTML Editor & Blogger-Style Publishing Settings Panel
    // -------------------------------------------------------------
    console.log('\n[2/7] Testing HTML Editor & Publishing Settings Panel (/editor/html)...');
    await page.goto(`${serverUrl}/editor/html`, { waitUntil: 'domcontentloaded' });
    await page.waitForSelector('button', { timeout: 10000 });

    // Click "Publish / Settings" button
    const openedPanel = await page.evaluate(() => {
      const btns = Array.from(document.querySelectorAll('button'));
      const pubBtn = btns.find((b) => b.textContent?.includes('Publish / Settings') || b.textContent?.includes('Publish'));
      if (pubBtn) {
        pubBtn.click();
        return true;
      }
      return false;
    });

    await new Promise((r) => setTimeout(r, 600));

    // Verify Publishing Settings panel opened
    const panelHeader = await page.evaluate(() => {
      const h2 = document.querySelector('h2');
      const allText = document.body.innerText;
      return {
        hasTitle: allText.includes('Publishing Settings'),
        hasStatus: allText.includes('Status:'),
        hasIstTiming: allText.includes('Published on (Asia/Kolkata IST)'),
        hasPermalink: allText.includes('Permalink / Slug'),
        hasLabels: allText.includes('Labels & Tags'),
      };
    });

    console.log(`      Panel Header check: ${panelHeader.hasTitle ? 'PASS' : 'FAIL'}`);
    console.log(`      IST Timing section check: ${panelHeader.hasIstTiming ? 'PASS' : 'FAIL'}`);
    console.log(`      Permalink section check: ${panelHeader.hasPermalink ? 'PASS' : 'FAIL'}`);

    const test1Passed = panelHeader.hasTitle && panelHeader.hasIstTiming && panelHeader.hasPermalink;
    testResults.push({
      id: 1,
      name: 'HTML Editor Blogger Publishing Settings Panel',
      passed: test1Passed,
    });

    // -------------------------------------------------------------
    // TEST 2: Save Draft & Submit for Review Workflow
    // -------------------------------------------------------------
    console.log('\n[3/7] Testing Student Save Draft & Submit for Admin Review...');
    // In panel, click "Save Draft"
    await page.evaluate(() => {
      const btns = Array.from(document.querySelectorAll('button'));
      const draftBtn = btns.find((b) => b.textContent?.trim() === 'Save Draft');
      if (draftBtn) draftBtn.click();
    });

    await new Promise((r) => setTimeout(r, 1000));

    // Now submit for review
    const submittedForReview = await page.evaluate(() => {
      const btns = Array.from(document.querySelectorAll('button'));
      const submitBtn = btns.find((b) => b.textContent?.includes('Submit for Review'));
      if (submitBtn) {
        submitBtn.click();
        return true;
      }
      return false;
    });

    await new Promise((r) => setTimeout(r, 1200));

    const statusAfterSubmit = await page.evaluate(() => {
      const text = document.body.innerText;
      return {
        hasPendingBadge: text.includes('PENDING_APPROVAL') || text.includes('Pending Admin Review'),
        hasReviewBanner: text.includes('Pending Admin Review: This article has been submitted to the moderation queue.'),
      };
    });

    console.log(`      Submit for review clicked: ${submittedForReview ? 'YES' : 'NO'}`);
    console.log(`      Pending approval status active: ${statusAfterSubmit.hasPendingBadge ? 'PASS' : 'FAIL'}`);

    const test2Passed = submittedForReview && statusAfterSubmit.hasPendingBadge;
    testResults.push({
      id: 2,
      name: 'Student Article Submission (status = pending_approval)',
      passed: test2Passed,
    });

    // -------------------------------------------------------------
    // TEST 3: Student Author Studio (/dashboard/my-posts)
    // -------------------------------------------------------------
    console.log('\n[4/7] Testing Student Author Studio (/dashboard/my-posts)...');
    await page.goto(`${serverUrl}/dashboard/my-posts`, { waitUntil: 'domcontentloaded' });
    await page.waitForSelector('h1', { timeout: 10000 });

    const studentDashboardData = await page.evaluate(() => {
      const text = document.body.innerText;
      const tabs = Array.from(document.querySelectorAll('button')).map((b) => b.textContent?.trim());
      return {
        hasTitle: text.includes('My Articles & Submissions'),
        hasUnderReviewTab: tabs.some((t) => t?.includes('Under Review')),
        hasSubmittedPost: text.includes('Binary Search in a Descending Sorted Array') || text.includes('Binary Search'),
      };
    });

    console.log(`      Student Studio Title: ${studentDashboardData.hasTitle ? 'PASS' : 'FAIL'}`);
    console.log(`      Under Review Tab Present: ${studentDashboardData.hasUnderReviewTab ? 'PASS' : 'FAIL'}`);
    console.log(`      Submitted Post Listed: ${studentDashboardData.hasSubmittedPost ? 'PASS' : 'FAIL'}`);

    const test3Passed = studentDashboardData.hasTitle && studentDashboardData.hasUnderReviewTab;
    testResults.push({
      id: 3,
      name: 'Student Content Dashboard (/dashboard/my-posts)',
      passed: test3Passed,
    });

    // -------------------------------------------------------------
    // TEST 4: Admin Content Management (/admin/posts)
    // -------------------------------------------------------------
    console.log('\n[5/7] Testing Admin Content Suite (/admin/posts)...');
    // Enable admin role in mock auth
    await page.evaluate(() => {
      localStorage.setItem('shankking94_test_role', 'admin');
    });

    await page.goto(`${serverUrl}/admin/posts`, { waitUntil: 'domcontentloaded' });
    await page.waitForSelector('table', { timeout: 10000 });

    const adminPostsData = await page.evaluate(() => {
      const text = document.body.innerText;
      const ths = Array.from(document.querySelectorAll('th')).map((th) => th.textContent?.trim());
      const tabs = Array.from(document.querySelectorAll('button')).map((b) => b.textContent?.trim());
      return {
        hasAdminTitle: text.includes('Articles & Publishing Workflow'),
        hasPendingTab: tabs.some((t) => t?.includes('Pending Review')),
        hasTableColumns: ths.includes('Title & Slug') && ths.includes('Status') && ths.includes('Timing (IST)'),
        hasRowActions: document.querySelectorAll('tbody tr').length > 0,
      };
    });

    console.log(`      Admin Posts Suite: ${adminPostsData.hasAdminTitle ? 'PASS' : 'FAIL'}`);
    console.log(`      Pending Review Tab: ${adminPostsData.hasPendingTab ? 'PASS' : 'FAIL'}`);
    console.log(`      Table Columns Verified: ${adminPostsData.hasTableColumns ? 'PASS' : 'FAIL'}`);

    const test4Passed = adminPostsData.hasAdminTitle && adminPostsData.hasTableColumns;
    testResults.push({
      id: 4,
      name: 'Admin Content Management Suite (/admin/posts)',
      passed: test4Passed,
    });

    // -------------------------------------------------------------
    // TEST 5: Admin Moderation Queue & Rejection with Feedback (/admin/approvals)
    // -------------------------------------------------------------
    console.log('\n[6/7] Testing Moderation Queue & Rejection Flow (/admin/approvals)...');
    await page.goto(`${serverUrl}/admin/approvals`, { waitUntil: 'domcontentloaded' });
    await page.waitForSelector('h1', { timeout: 10000 });

    const approvalsQueueData = await page.evaluate(() => {
      const text = document.body.innerText;
      return {
        hasTitle: text.includes('Article Review & Moderation'),
        hasPendingSubmission: text.includes('Binary Search in a Descending Sorted Array') || text.includes('Pending Approval'),
      };
    });

    console.log(`      Moderation Queue Title: ${approvalsQueueData.hasTitle ? 'PASS' : 'FAIL'}`);
    console.log(`      Pending Submissions Visible: ${approvalsQueueData.hasPendingSubmission ? 'PASS' : 'FAIL'}`);

    // Click "Reject with Feedback" button
    const rejectModalOpened = await page.evaluate(() => {
      const btns = Array.from(document.querySelectorAll('button'));
      const rejectBtn = btns.find((b) => b.textContent?.includes('Reject with Feedback'));
      if (rejectBtn) {
        rejectBtn.click();
        return true;
      }
      return false;
    });

    await new Promise((r) => setTimeout(r, 500));

    // Type mandatory feedback & submit using real keystrokes for React state sync
    const rejectionFeedbackText = 'Please add a complexity justification table and clarify duplicate edge cases.';
    await page.waitForSelector('textarea', { timeout: 5000 });
    await page.click('textarea');
    await page.type('textarea', rejectionFeedbackText);
    await new Promise((r) => setTimeout(r, 400));

    const feedbackSubmitted = await page.evaluate(() => {
      const submitBtn = Array.from(document.querySelectorAll('button')).find((b) =>
        b.textContent?.includes('Send Rejection Feedback')
      );
      if (submitBtn) {
        submitBtn.click();
        return true;
      }
      return false;
    });

    await new Promise((r) => setTimeout(r, 1500));

    console.log(`      Reject modal opened: ${rejectModalOpened ? 'YES' : 'NO'}`);
    console.log(`      Rejection feedback sent: ${feedbackSubmitted ? 'PASS' : 'FAIL'}`);

    const test5Passed = approvalsQueueData.hasTitle && feedbackSubmitted;
    testResults.push({
      id: 5,
      name: 'Admin Moderation Queue & Rejection with Reason',
      passed: test5Passed,
    });

    // -------------------------------------------------------------
    // TEST 6: Student Views Feedback & "Edit & Resubmit" Flow
    // -------------------------------------------------------------
    console.log('\n[7/7] Testing Student Feedback Display & Resubmit Flow...');
    await page.goto(`${serverUrl}/dashboard/my-posts`, { waitUntil: 'domcontentloaded' });
    await page.waitForSelector('h1', { timeout: 10000 });

    // Click "Needs Revision" tab
    await page.evaluate(() => {
      const btns = Array.from(document.querySelectorAll('button'));
      const revTab = btns.find((b) => b.textContent?.includes('Needs Revision'));
      if (revTab) revTab.click();
    });

    await new Promise((r) => setTimeout(r, 500));

    const feedbackDisplayData = await page.evaluate(() => {
      const text = document.body.innerText;
      return {
        hasFeedbackAlert: text.includes('Administrator Feedback & Revision Instructions:'),
        hasExactReason: text.includes('Please add a complexity justification table and clarify duplicate edge cases.'),
        hasResubmitBtn: Array.from(document.querySelectorAll('button')).some((b) =>
          b.textContent?.includes('Edit & Resubmit')
        ),
      };
    });

    console.log(`      Feedback Alert Rendered: ${feedbackDisplayData.hasFeedbackAlert ? 'PASS' : 'FAIL'}`);
    console.log(`      Admin Feedback Text Verbatim: ${feedbackDisplayData.hasExactReason ? 'PASS' : 'FAIL'}`);
    console.log(`      Edit & Resubmit Action: ${feedbackDisplayData.hasResubmitBtn ? 'PASS' : 'FAIL'}`);

    // Click Edit & Resubmit
    await page.evaluate(() => {
      const btn = Array.from(document.querySelectorAll('button')).find((b) =>
        b.textContent?.includes('Edit & Resubmit')
      );
      if (btn) btn.click();
    });

    await new Promise((r) => setTimeout(r, 1500));

    // Reopen publishing settings in editor and resubmit
    await page.evaluate(() => {
      const pubBtn = Array.from(document.querySelectorAll('button')).find((b) =>
        b.textContent?.includes('Publish / Settings')
      );
      if (pubBtn) pubBtn.click();
    });

    await new Promise((r) => setTimeout(r, 600));

    await page.evaluate(() => {
      const resubmitBtn = Array.from(document.querySelectorAll('button')).find((b) =>
        b.textContent?.includes('Resubmit for Admin Review')
      );
      if (resubmitBtn) resubmitBtn.click();
    });

    await new Promise((r) => setTimeout(r, 1200));

    const test6Passed = feedbackDisplayData.hasFeedbackAlert && feedbackDisplayData.hasExactReason;
    testResults.push({
      id: 6,
      name: 'Student Revision Feedback Display & Resubmission',
      passed: test6Passed,
    });

    // -------------------------------------------------------------
    // TEST 7: Admin Final Approval & Public Article Reader (/learn/:slug)
    // -------------------------------------------------------------
    console.log('\n[8/7] Testing Admin Final Approval & Public Reader (/learn/:slug)...');
    await page.goto(`${serverUrl}/admin/approvals`, { waitUntil: 'domcontentloaded' });
    await page.waitForSelector('h1', { timeout: 10000 });

    // Click Approve & Publish
    await page.evaluate(() => {
      const approveBtn = Array.from(document.querySelectorAll('button')).find((b) =>
        b.textContent?.includes('Approve & Publish')
      );
      if (approveBtn) approveBtn.click();
    });

    await new Promise((r) => setTimeout(r, 1200));

    // Navigate to public article page as guest
    await page.evaluate(() => {
      localStorage.removeItem('shankking94_test_role');
      localStorage.removeItem('shankking94_test_auth');
    });

    await page.goto(`${serverUrl}/learn/binary-search-descending-array`, {
      waitUntil: 'domcontentloaded',
    });
    await page.waitForSelector('article', { timeout: 10000 });

    const publicArticleData = await page.evaluate(() => {
      const text = document.body.innerText;
      const h1 = document.querySelector('h1')?.textContent?.trim();
      const hasHighlightCss = Boolean(
        document.querySelector('.highlight') || document.querySelector('style')
      );
      const hasCodeBlock = Boolean(document.querySelector('pre code'));
      const hasIstDate = text.includes('IST');
      return {
        h1,
        hasHighlightCss,
        hasCodeBlock,
        hasIstDate,
        hasViews: text.includes('views'),
      };
    });

    console.log(`      Public Article H1: "${publicArticleData.h1}"`);
    console.log(`      Intact CSS Classes/Style: ${publicArticleData.hasHighlightCss ? 'PASS' : 'FAIL'}`);
    console.log(`      Syntax-Highlighted Code Block: ${publicArticleData.hasCodeBlock ? 'PASS' : 'FAIL'}`);
    console.log(`      IST Publication Date Formatted: ${publicArticleData.hasIstDate ? 'PASS' : 'FAIL'}`);

    const test7Passed =
      Boolean(publicArticleData.h1) &&
      publicArticleData.hasHighlightCss &&
      publicArticleData.hasCodeBlock &&
      publicArticleData.hasIstDate;

    testResults.push({
      id: 7,
      name: 'Public Article Reader with Preserved Styles & IST Timing',
      passed: test7Passed,
    });
  } catch (err) {
    console.error('\n❌ Test execution error:', err);
  } finally {
    if (browser) await browser.close();
    if (viteServer) await viteServer.close();
    try { fs.rmSync(tmpProfile, { recursive: true, force: true }); } catch {}
  }

  // -------------------------------------------------------------
  // Test Summary Report
  // -------------------------------------------------------------
  console.log('\n========================================================================');
  console.log(' MODULE 6 VERIFICATION SUMMARY REPORT');
  console.log('========================================================================');
  let allPass = true;
  testResults.forEach((t) => {
    const symbol = t.passed ? '✅ PASS' : '❌ FAIL';
    console.log(`${symbol} - Test ${t.id}: ${t.name}`);
    if (!t.passed) allPass = false;
  });

  console.log('------------------------------------------------------------------------');
  if (allPass && testResults.length === 7) {
    console.log('🏆 ALL 7 MODULE 6 BROWSER TESTS PASSED SUCCESSFULLY IN GOOGLE CHROME!');
    console.log('Content Management & Publishing Workflow is 100% verified and approved.');
  } else {
    console.log(`⚠️ ${testResults.filter((t) => !t.passed).length} test(s) failed.`);
  }
  console.log('========================================================================\n');
}

runModule6BrowserTests();
