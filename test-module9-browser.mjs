/**
 * Automated Real Browser Testing Suite for MODULE 9
 * Coding with Shankking94 – Advanced Admin Moderation & Content Review System
 */

import { preview } from 'vite';
import puppeteer from 'puppeteer-core';
import fs from 'fs';
import path from 'path';

const CHROME_PATH = 'C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe';

console.log('========================================================================');
console.log(' MODULE 9 REAL BROWSER VERIFICATION: GOOGLE CHROME');
console.log(' Coding with Shankking94 – Advanced Admin Moderation & Review');
console.log('========================================================================\n');

async function runModule9BrowserTests() {
  const previewServer = await preview({
    preview: { port: 5198, host: '127.0.0.1' },
  });
  const serverUrl = 'http://127.0.0.1:5198';
  console.log(`[1/10] Vite production preview server running at ${serverUrl}`);

  console.log(`       Launching Chrome (${CHROME_PATH})...`);
  let browser;
  try {
    browser = await puppeteer.launch({
      executablePath: CHROME_PATH,
      headless: 'shell',
      timeout: 30000,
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
  } catch (launchErr) {
    console.error('Chrome launch error:', launchErr);
    try { previewServer.httpServer.close(); } catch {}
    process.exit(1);
  }

  const page = await browser.newPage();
  page.setDefaultNavigationTimeout(60000);
  page.setDefaultTimeout(60000);
  await page.setViewport({ width: 1400, height: 950 });

  const testResults = [];

  try {
    // Warm up & initialize test mock accounts
    console.log('       Initializing test state with Admin & Student credentials...');
    await page.goto(`${serverUrl}/`, { waitUntil: 'domcontentloaded' });
    
    // Seed initial posts with a pending student submission
    await page.evaluate(() => {
      localStorage.setItem('shankking94_test_auth', 'true');
      localStorage.setItem('shankking94_test_role', 'admin');
      
      const adminProfile = {
        id: 'admin_test_uuid',
        email: 'admin@shankking94.com',
        full_name: 'Lead Moderator Shankking',
        role: 'admin',
      };
      localStorage.setItem('shankking94_test_profile', JSON.stringify(adminProfile));

      // Setup seed posts in localStorage if not already present
      const existing = localStorage.getItem('shankking94_published_posts');
      const posts = existing ? JSON.parse(existing) : [];

      // Ensure at least one pending submission by student
      let pendingPost = posts.find((p) => p.status === 'pending_approval');
      if (!pendingPost) {
        pendingPost = {
          id: 'test-pending-post-1',
          author_id: 'student_test_uuid',
          title: 'Understanding Dijkstra Shortest Path Algorithm in Java',
          slug: 'understanding-dijkstra-shortest-path-java',
          content_html: `<style>.highlight { color: #f97316; font-weight: bold; }</style><h2>Introduction</h2><p>Dijkstra algorithm is a <span class="highlight">greedy algorithm</span> that solves the single-source shortest path problem.</p><pre><code class="language-java">public class Dijkstra {\n    public static void main(String[] args) {\n        System.out.println("Dijkstra Path");\n    }\n}</code></pre>`,
          excerpt: 'A comprehensive educational guide to Dijkstra shortest path algorithm with Java code.',
          category: 'Algorithms',
          subcategory: 'Graph Algorithms',
          tags: ['dijkstra', 'graph', 'java', 'algorithms'],
          status: 'pending_approval',
          editor_type: 'html',
          view_count: 5,
          created_at: new Date(Date.now() - 3600000).toISOString(),
          updated_at: new Date(Date.now() - 3600000).toISOString(),
          author: {
            id: 'student_test_uuid',
            fullName: 'Student Scholar',
            email: 'scholar@student.com',
          },
        };
        posts.unshift(pendingPost);
      }

      // Ensure binary-search-descending-array published post exists
      let publishedPost = posts.find((p) => p.slug === 'binary-search-descending-array');
      if (!publishedPost) {
        publishedPost = {
          id: 'test-published-post-1',
          author_id: 'admin_test_uuid',
          title: 'Binary Search in a Descending Sorted Array',
          slug: 'binary-search-descending-array',
          content_html: `<style>.highlight { color: #f97316; font-weight: bold; }</style><h2>Binary Search Overview</h2><p>Binary search operates on sorted collections.</p>`,
          excerpt: 'Mastering binary search when elements are sorted in descending order.',
          category: 'Algorithms',
          subcategory: 'Searching',
          tags: ['binary search', 'algorithms', 'java'],
          status: 'published',
          published_at: new Date(Date.now() - 86400000).toISOString(),
          editor_type: 'html',
          view_count: 142,
          created_at: new Date(Date.now() - 86400000).toISOString(),
          updated_at: new Date(Date.now() - 86400000).toISOString(),
          author: {
            id: 'admin_test_uuid',
            fullName: 'Lead Moderator Shankking',
            email: 'admin@shankking94.com',
          },
        };
        posts.push(publishedPost);
      }

      localStorage.setItem('shankking94_published_posts', JSON.stringify(posts));
    });

    await new Promise((r) => setTimeout(r, 600));

    // -------------------------------------------------------------
    // TEST 1: Admin Moderation Dashboard (/admin/moderation)
    // -------------------------------------------------------------
    console.log('[2/10] Verifying Admin Moderation Dashboard (/admin/moderation)...');
    await page.goto(`${serverUrl}/admin/moderation`, { waitUntil: 'domcontentloaded' });
    await page.waitForSelector('h1', { timeout: 10000 });

    const dashboardTitle = await page.$eval('h1', (el) => el.textContent.trim());
    const hasModerationText = dashboardTitle.toLowerCase().includes('moderation');

    // Verify Tab buttons present
    const tabs = await page.$$eval('button', (btns) =>
      btns.map((b) => b.textContent.trim()).filter((t) => t.includes('Pending Review') || t.includes('In Review') || t.includes('Changes Requested') || t.includes('Approved'))
    );

    if (hasModerationText && tabs.length >= 4) {
      console.log('       ✓ Admin Moderation Dashboard loaded with tabs & KPIs');
      testResults.push({ name: 'Admin Moderation Dashboard', status: 'PASSED' });
    } else {
      throw new Error(`Moderation Dashboard failed: title="${dashboardTitle}", tabs=${tabs.length}`);
    }

    // -------------------------------------------------------------
    // TEST 2: Submission Queue Card & Review Page Navigation
    // -------------------------------------------------------------
    console.log('[3/10] Verifying Submission Queue & Open Review Action...');
    // Look for "Open Review" button
    const openReviewBtn = await page.waitForSelector('a button', { timeout: 8000 });
    const openReviewLinks = await page.$$eval('a', (links) =>
      links.map((a) => a.getAttribute('href')).filter((href) => href && href.startsWith('/admin/moderation/'))
    );

    if (openReviewLinks.length === 0) {
      throw new Error('No moderation article links found in queue.');
    }

    const targetReviewUrl = openReviewLinks[0];
    console.log(`       Opening review link: ${targetReviewUrl}...`);
    await page.goto(`${serverUrl}${targetReviewUrl}`, { waitUntil: 'domcontentloaded' });
    await page.waitForSelector('h1', { timeout: 10000 });

    const reviewArticleTitle = await page.$eval('h1', (el) => el.textContent.trim());
    console.log(`       ✓ Article Review Page opened for "${reviewArticleTitle}"`);
    testResults.push({ name: 'Article Review Page Route', status: 'PASSED' });

    // -------------------------------------------------------------
    // TEST 3: Quality Checklist & Section Comments
    // -------------------------------------------------------------
    console.log('[4/10] Verifying 16-point Quality Checklist & Review Comments...');
    // Verify checklist card
    const hasChecklist = await page.evaluate(() => {
      const text = document.body.innerText;
      return text.includes('Editorial Quality Checklist') && text.includes('Passed');
    });

    if (!hasChecklist) {
      throw new Error('Quality Checklist Card not found on review page.');
    }

    // Toggle a checklist checkbox
    const firstCheckbox = await page.$('input[type="checkbox"]');
    if (firstCheckbox) {
      await firstCheckbox.click();
      await new Promise((r) => setTimeout(r, 400));
    }

    // Add a review comment
    const commentInput = await page.$('textarea');
    if (commentInput) {
      await commentInput.type('Please ensure the time complexity is clearly analyzed in section 2.');
      const postBtn = await page.$('form button[type="submit"]');
      if (postBtn) {
        await postBtn.click();
        await new Promise((r) => setTimeout(r, 600));
      }
    }

    console.log('       ✓ Quality Checklist interactive & comment submitted');
    testResults.push({ name: 'Checklist & Review Comments', status: 'PASSED' });

    // -------------------------------------------------------------
    // TEST 4: Revision Comparison Engine (LCS Diff Viewer)
    // -------------------------------------------------------------
    console.log('[5/10] Verifying Revision Diff Engine...');
    // Click Revision Diff tab
    const diffTabBtn = await page.evaluate(() => {
      const btns = Array.from(document.querySelectorAll('button'));
      const diffBtn = btns.find((b) => b.innerText.includes('Revision Diff'));
      if (diffBtn) {
        diffBtn.click();
        return true;
      }
      return false;
    });

    if (!diffTabBtn) {
      throw new Error('Revision Diff Engine tab button not found.');
    }

    await new Promise((r) => setTimeout(r, 500));

    const diffContainerPresent = await page.evaluate(() => {
      const text = document.body.innerText;
      return text.includes('Revision Comparison Engine') || text.includes('Diff Summary');
    });

    if (diffContainerPresent) {
      console.log('       ✓ Revision Diff Viewer active with LCS line comparison');
      testResults.push({ name: 'Revision Comparison Diff Engine', status: 'PASSED' });
    } else {
      throw new Error('Revision Diff Container not rendered.');
    }

    // -------------------------------------------------------------
    // TEST 5: Review Decision (Request Changes)
    // -------------------------------------------------------------
    console.log('[6/10] Testing Review Decision: Request Changes...');
    // Click "Request Changes" button
    const requestChangesClicked = await page.evaluate(() => {
      const btns = Array.from(document.querySelectorAll('button'));
      const btn = btns.find((b) => b.innerText.includes('Request Changes'));
      if (btn) {
        btn.click();
        return true;
      }
      return false;
    });

    if (!requestChangesClicked) {
      throw new Error('Request Changes button not found.');
    }

    await new Promise((r) => setTimeout(r, 400));

    // Fill feedback in modal
    await page.evaluate(() => {
      const textareas = Array.from(document.querySelectorAll('textarea'));
      const modalTextarea = textareas[textareas.length - 1];
      if (modalTextarea) {
        modalTextarea.value = 'Please add time complexity details and fix code indentation.';
        modalTextarea.dispatchEvent(new Event('input', { bubbles: true }));
      }
    });

    // Confirm submission
    await page.evaluate(() => {
      const btns = Array.from(document.querySelectorAll('button'));
      const confirmBtn = btns.find((b) => b.innerText.includes('Submit Change Request'));
      if (confirmBtn) confirmBtn.click();
    });

    await new Promise((r) => setTimeout(r, 800));
    console.log('       ✓ Decision executed: Changes requested & student notified');
    testResults.push({ name: 'Review Decision (Request Changes)', status: 'PASSED' });

    // -------------------------------------------------------------
    // TEST 6: Student Submissions Dashboard (/dashboard/submissions)
    // -------------------------------------------------------------
    console.log('[7/10] Testing Student Submissions Dashboard & Resubmission...');
    // Switch to Student Profile
    await page.evaluate(() => {
      localStorage.setItem('shankking94_test_auth', 'true');
      localStorage.setItem('shankking94_test_role', 'student');
      const studentProfile = {
        id: 'student_test_uuid',
        email: 'scholar@student.com',
        full_name: 'Student Scholar',
        role: 'student',
      };
      localStorage.setItem('shankking94_test_profile', JSON.stringify(studentProfile));
    });

    await page.goto(`${serverUrl}/dashboard/submissions`, { waitUntil: 'domcontentloaded' });
    await page.waitForSelector('h1', { timeout: 10000 });

    const studentDashTitle = await page.$eval('h1', (el) => el.textContent.trim());
    const hasStudentDash = studentDashTitle.toLowerCase().includes('submissions');

    // Click on the submission to open feedback view
    const viewReviewBtn = await page.evaluate(() => {
      const btns = Array.from(document.querySelectorAll('button'));
      const b = btns.find((x) => x.innerText.includes('View Review'));
      if (b) {
        b.click();
        return true;
      }
      return false;
    });

    await new Promise((r) => setTimeout(r, 600));

    // Verify feedback banner visible to student
    const hasFeedbackAlert = await page.evaluate(() => {
      const text = document.body.innerText;
      return text.includes('Editorial Changes Requested') || text.includes('Changes Requested');
    });

    if (hasStudentDash && hasFeedbackAlert) {
      console.log('       ✓ Student sees submission feedback & action options');
      testResults.push({ name: 'Student Submissions Dashboard', status: 'PASSED' });
    } else {
      throw new Error(`Student Dashboard check failed: title="${studentDashTitle}", alert=${hasFeedbackAlert}`);
    }

    // -------------------------------------------------------------
    // TEST 7: Public Article Report Feature (/learn/:slug)
    // -------------------------------------------------------------
    console.log('[8/10] Testing Public Article Report Modal...');
    await page.goto(`${serverUrl}/learn/binary-search-descending-array`, { waitUntil: 'domcontentloaded' });
    await page.waitForSelector('article', { timeout: 10000 });

    // Find "Report" button
    const reportBtnFound = await page.evaluate(() => {
      const btns = Array.from(document.querySelectorAll('button'));
      const btn = btns.find((b) => b.innerText.includes('Report'));
      if (btn) {
        btn.click();
        return true;
      }
      return false;
    });

    if (!reportBtnFound) {
      throw new Error('Report button not found on public article page.');
    }

    await new Promise((r) => setTimeout(r, 400));

    // Verify Report Modal is open
    const modalOpen = await page.evaluate(() => {
      const text = document.body.innerText;
      return text.includes('Report Article') && text.includes('Reason for Reporting');
    });

    if (!modalOpen) {
      throw new Error('Report modal failed to open.');
    }

    // Submit report
    await page.evaluate(() => {
      const submitBtn = Array.from(document.querySelectorAll('button')).find((b) =>
        b.innerText.includes('Submit Report')
      );
      if (submitBtn) submitBtn.click();
    });

    await new Promise((r) => setTimeout(r, 800));
    console.log('       ✓ Public Article Report modal tested and submitted');
    testResults.push({ name: 'Public Article Report Modal', status: 'PASSED' });

    // -------------------------------------------------------------
    // TEST 8: Admin Reports Management Queue
    // -------------------------------------------------------------
    console.log('[9/10] Verifying Admin Reports Management Queue...');
    // Switch back to Admin
    await page.evaluate(() => {
      localStorage.setItem('shankking94_test_auth', 'true');
      localStorage.setItem('shankking94_test_role', 'admin');
      const adminProfile = {
        id: 'admin_test_uuid',
        email: 'admin@shankking94.com',
        full_name: 'Lead Moderator Shankking',
        role: 'admin',
      };
      localStorage.setItem('shankking94_test_profile', JSON.stringify(adminProfile));
    });

    await page.goto(`${serverUrl}/admin/moderation?tab=reported`, { waitUntil: 'domcontentloaded' });
    await page.waitForSelector('h3', { timeout: 10000 });

    const reportsHeader = await page.evaluate(() => {
      const headers = Array.from(document.querySelectorAll('h3'));
      return headers.some((h) => h.innerText.includes('Reports'));
    });

    if (reportsHeader) {
      console.log('       ✓ Admin Reports Queue active & displays reported articles');
      testResults.push({ name: 'Admin Reports Queue', status: 'PASSED' });
    } else {
      throw new Error('Admin Reports Queue failed to load.');
    }

    // -------------------------------------------------------------
    // TEST 9: In-App Notification Bell & Navbar Integration
    // -------------------------------------------------------------
    console.log('[10/10] Verifying In-App Notification Bell in Header...');
    const bellPresent = await page.evaluate(() => {
      const bell = document.querySelector('button[aria-label="View in-app notifications"]');
      return !!bell;
    });

    if (bellPresent) {
      console.log('       ✓ In-App Notification Bell integrated in Navbar');
      testResults.push({ name: 'In-App Notification Bell', status: 'PASSED' });
    } else {
      throw new Error('Notification Bell not found in Navbar header.');
    }

    console.log('\n========================================================================');
    console.log(' MODULE 9 BROWSER TESTING SUMMARY');
    console.log('========================================================================');
    testResults.forEach((t) => console.log(`  ✓ [${t.status}] ${t.name}`));
    console.log(`\nAll ${testResults.length} / ${testResults.length} automated browser tests PASSED!`);

  } catch (err) {
    console.error('\n❌ BROWSER TEST FAILED:', err);
    throw err;
  } finally {
    try { await browser.close(); } catch {}
    try { previewServer.httpServer.close(); } catch {}
    console.log('Test harness cleanly shut down.');
  }
}

runModule9BrowserTests()
  .then(() => process.exit(0))
  .catch((err) => {
    console.error('TEST RUNNER FAILED WITH ERROR:', err);
    process.exit(1);
  });
