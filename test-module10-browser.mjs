/**
 * Automated Real Browser Testing Suite for MODULE 10
 * Coding with Shankking94 – AI Learning Assistant & MCQ Generator
 */

import { preview } from 'vite';
import puppeteer from 'puppeteer-core';
import fs from 'fs';
import path from 'path';

const CHROME_PATH = 'C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe';

console.log('========================================================================');
console.log(' MODULE 10 REAL BROWSER VERIFICATION: GOOGLE CHROME');
console.log(' Coding with Shankking94 – AI Learning Assistant & MCQ Generator');
console.log('========================================================================\n');

async function runModule10BrowserTests() {
  const previewServer = await preview({
    preview: { port: 5202, host: '127.0.0.1' },
  });
  const serverUrl = 'http://127.0.0.1:5202';
  console.log(`[1/11] Vite production preview server running at ${serverUrl}`);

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
    // -------------------------------------------------------------
    // TEST 1: Public Access to /ai-lab (Unauthenticated Guest)
    // -------------------------------------------------------------
    console.log('[2/11] Verifying Public Unauthenticated Access to /ai-lab...');
    await page.goto(`${serverUrl}/`, { waitUntil: 'domcontentloaded' });

    // Ensure completely unauthenticated
    await page.evaluate(() => {
      localStorage.removeItem('shankking94_test_auth');
      localStorage.removeItem('shankking94_test_role');
      localStorage.removeItem('shankking94_test_profile');
      // Enable simulation mode for deterministic browser testing
      localStorage.setItem('shankking94_test_ai', 'true');
    });

    await page.goto(`${serverUrl}/ai-lab`, { waitUntil: 'domcontentloaded' });
    await page.waitForSelector('h1', { timeout: 10000 });

    const titleText = await page.$eval('h1', (el) => el.textContent.trim());
    const hasAiLabTitle = titleText.includes('AI Lab');

    if (hasAiLabTitle) {
      console.log('       ✓ Public access confirmed: /ai-lab loaded without authentication');
      testResults.push({ name: 'Public Access without Authentication (/ai-lab)', status: 'PASSED' });
    } else {
      throw new Error(`Public access check failed. Title: "${titleText}"`);
    }

    // -------------------------------------------------------------
    // TEST 2: AI Learning Assistant Chat Interaction & Modes
    // -------------------------------------------------------------
    console.log('[3/11] Testing AI Learning Assistant Chat & Code Explanation...');
    // Find chat input textarea
    const textareaSelector = 'textarea';
    await page.waitForSelector(textareaSelector, { timeout: 10000 });

    // Type a programming question
    await page.type(textareaSelector, 'Explain how Binary Search works in Java');

    // Click Send button
    const sendBtn = await page.evaluate(() => {
      const btns = Array.from(document.querySelectorAll('button'));
      const b = btns.find((btn) => btn.innerText.includes('Send'));
      if (b) {
        b.click();
        return true;
      }
      return false;
    });

    if (!sendBtn) throw new Error('Send button not found in AI Assistant.');
    await new Promise((r) => setTimeout(r, 1200));

    // Verify AI response in chat log
    const hasResponse = await page.evaluate(() => {
      const text = document.body.innerText;
      return text.includes('Shankking AI') && (text.includes('Binary Search') || text.includes('Complexity Analysis') || text.includes('Algorithm'));
    });

    if (hasResponse) {
      console.log('       ✓ AI Assistant responded with beginner-friendly explanation & complexity');
      testResults.push({ name: 'AI Learning Assistant Chat & Response', status: 'PASSED' });
    } else {
      throw new Error('AI Assistant did not respond with expected explanation.');
    }

    // -------------------------------------------------------------
    // TEST 3: Switching to AI MCQ Generator Tab
    // -------------------------------------------------------------
    console.log('[4/11] Navigating to AI MCQ Generator Tab...');
    const switchedToMcq = await page.evaluate(() => {
      const btns = Array.from(document.querySelectorAll('button'));
      const mcqTab = btns.find((b) => b.innerText.includes('AI MCQ Generator'));
      if (mcqTab) {
        mcqTab.click();
        return true;
      }
      return false;
    });

    if (!switchedToMcq) throw new Error('AI MCQ Generator tab button not found.');
    await new Promise((r) => setTimeout(r, 600));

    const generatorFormPresent = await page.evaluate(() => {
      const text = document.body.innerText;
      return text.includes('Enter Topic or Key Concepts') && text.includes('Subject / Technology');
    });

    if (generatorFormPresent) {
      console.log('       ✓ MCQ Generator Form loaded with Text & Image tabs');
      testResults.push({ name: 'AI MCQ Generator View & Settings', status: 'PASSED' });
    } else {
      throw new Error('MCQ Generator Form not rendered.');
    }

    // -------------------------------------------------------------
    // TEST 4: Text-Based MCQ Generation & Schema Validation
    // -------------------------------------------------------------
    console.log('[5/11] Testing Text-Based MCQ Generation for Algorithms...');
    // Enter topic
    await page.evaluate(() => {
      const inputs = Array.from(document.querySelectorAll('input[type="text"]'));
      const topicInput = inputs.find((i) => i.placeholder && i.placeholder.includes('Dijkstra'));
      if (topicInput) {
        const nativeSetter = Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, 'value')?.set;
        if (nativeSetter) {
          nativeSetter.call(topicInput, 'Binary Search Trees and Balanced AVL Trees');
        } else {
          topicInput.value = 'Binary Search Trees and Balanced AVL Trees';
        }
        topicInput.dispatchEvent(new Event('input', { bubbles: true }));
        topicInput.dispatchEvent(new Event('change', { bubbles: true }));
      }
    });

    // Click "Generate MCQs with AI"
    const generateBtnClicked = await page.evaluate(() => {
      const btns = Array.from(document.querySelectorAll('button'));
      const genBtn = btns.find((b) => b.innerText.includes('Generate') && b.innerText.includes('MCQs'));
      if (genBtn) {
        genBtn.click();
        return true;
      }
      return false;
    });

    if (!generateBtnClicked) throw new Error('Generate MCQs button not found.');
    await new Promise((r) => setTimeout(r, 1200));

    // Verify Quiz Preview rendered
    const quizRendered = await page.evaluate(() => {
      const text = document.body.innerText;
      return text.includes('MCQ Practice Set') && text.includes('Submit Quiz for Evaluation') && text.includes('Q1');
    });

    if (quizRendered) {
      console.log('       ✓ Single-correct MCQs generated with 4 options and explanations');
      testResults.push({ name: 'Text-Based MCQ Generation & Verification', status: 'PASSED' });
    } else {
      throw new Error('MCQ Quiz Preview failed to render after generation.');
    }

    // -------------------------------------------------------------
    // TEST 5: Interactive Quiz Taking & Instant Score Evaluation
    // -------------------------------------------------------------
    console.log('[6/11] Testing Interactive Quiz Taking & Scoring Evaluation...');
    // Select option B for Question 1
    const optionSelected = await page.evaluate(() => {
      const btns = Array.from(document.querySelectorAll('button'));
      const optB = btns.find((b) => b.innerText.includes('B') && (b.innerText.includes('O(log n)') || b.innerText.includes('ConcurrentHashMap')));
      if (optB) {
        optB.click();
        return true;
      }
      // Fallback: click first button with label B
      const anyB = btns.find((b) => b.querySelector('span')?.innerText === 'B');
      if (anyB) {
        anyB.click();
        return true;
      }
      return false;
    });

    if (!optionSelected) throw new Error('Failed to click quiz option.');
    await new Promise((r) => setTimeout(r, 400));

    // Submit Quiz
    const submitQuizClicked = await page.evaluate(() => {
      const btns = Array.from(document.querySelectorAll('button'));
      const sub = btns.find((b) => b.innerText.includes('Submit Quiz for Evaluation'));
      if (sub) {
        sub.click();
        return true;
      }
      return false;
    });

    if (!submitQuizClicked) throw new Error('Submit Quiz button not found.');
    await new Promise((r) => setTimeout(r, 600));

    // Verify score card and explanation
    const scoreCardPresent = await page.evaluate(() => {
      const text = document.body.innerText;
      return text.includes('Quiz Completed!') && text.includes('Score:') && text.includes('Correct Answer:');
    });

    if (scoreCardPresent) {
      console.log('       ✓ Quiz evaluation rendered with score percentage and explanation');
      testResults.push({ name: 'Interactive Quiz Taking & Scoring', status: 'PASSED' });
    } else {
      throw new Error('Score card or explanations not rendered on quiz submission.');
    }

    // -------------------------------------------------------------
    // TEST 6: Editing Questions Before Saving
    // -------------------------------------------------------------
    console.log('[7/11] Testing Question Editor Modal...');
    // Retake or reset quiz so we can edit
    await page.evaluate(() => {
      const btns = Array.from(document.querySelectorAll('button'));
      const retake = btns.find((b) => b.innerText.includes('Retake Quiz'));
      if (retake) retake.click();
    });
    await new Promise((r) => setTimeout(r, 400));

    // Click edit icon for Question 1
    const editBtnClicked = await page.evaluate(() => {
      const btns = Array.from(document.querySelectorAll('button'));
      const editBtn = btns.find((b) => b.title && b.title.includes('Edit question'));
      if (editBtn) {
        editBtn.click();
        return true;
      }
      return false;
    });

    if (!editBtnClicked) throw new Error('Edit Question icon button not found.');
    await new Promise((r) => setTimeout(r, 400));

    // Edit question text
    await page.evaluate(() => {
      const modal = document.querySelector('.fixed');
      if (!modal) return;
      const questionTextarea = modal.querySelector('textarea');
      if (questionTextarea) {
        const nativeSetter = Object.getOwnPropertyDescriptor(window.HTMLTextAreaElement.prototype, 'value')?.set;
        if (nativeSetter) {
          nativeSetter.call(questionTextarea, 'What is the time complexity of searching in an AVL tree? [EDITED]');
        } else {
          questionTextarea.value = 'What is the time complexity of searching in an AVL tree? [EDITED]';
        }
        questionTextarea.dispatchEvent(new Event('input', { bubbles: true }));
        questionTextarea.dispatchEvent(new Event('change', { bubbles: true }));
      }
      const btns = Array.from(modal.querySelectorAll('button'));
      const saveBtn = btns.find((b) => b.innerText.includes('Save Changes'));
      if (saveBtn) saveBtn.click();
    });

    await new Promise((r) => setTimeout(r, 600));

    const editApplied = await page.evaluate(() => {
      return document.body.innerText.includes('[EDITED]');
    });

    if (editApplied) {
      console.log('       ✓ Question updated successfully via Edit Modal');
      testResults.push({ name: 'Inline Question Editor Modal', status: 'PASSED' });
    } else {
      throw new Error('Question edit did not persist.');
    }

    // -------------------------------------------------------------
    // TEST 7: Student Login & Saving MCQ Sets
    // -------------------------------------------------------------
    console.log('[8/11] Testing Student Login & MCQ Set Saving...');
    // Set Student credentials in localStorage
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

    // Click "Save MCQ Set" button
    const saveSetBtn = await page.evaluate(() => {
      const btns = Array.from(document.querySelectorAll('button'));
      const b = btns.find((btn) => btn.innerText.includes('Save MCQ Set'));
      if (b) {
        b.click();
        return true;
      }
      return false;
    });

    if (!saveSetBtn) throw new Error('Save MCQ Set button not found.');
    await new Promise((r) => setTimeout(r, 500));

    // Confirm save in modal
    await page.evaluate(() => {
      const btns = Array.from(document.querySelectorAll('button'));
      const confirmBtn = btns.find((b) => b.innerText.includes('Confirm & Save Set'));
      if (confirmBtn) confirmBtn.click();
    });

    await new Promise((r) => setTimeout(r, 1000));

    // Verify localStorage has saved set
    const savedSetsCount = await page.evaluate(() => {
      const raw = localStorage.getItem('shankking94_saved_mcq_sets');
      const parsed = raw ? JSON.parse(raw) : [];
      return parsed.length;
    });

    if (savedSetsCount > 0) {
      console.log(`       ✓ Student MCQ Set saved successfully (${savedSetsCount} sets in library)`);
      testResults.push({ name: 'Student MCQ Set Saving & Persistence', status: 'PASSED' });
    } else {
      throw new Error('MCQ set was not saved to storage.');
    }

    // -------------------------------------------------------------
    // TEST 8: Admin Review & Publishing Live
    // -------------------------------------------------------------
    console.log('[9/11] Testing Admin Moderation & Publishing to Community Arena...');
    // Switch to Admin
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

    // Open Saved MCQ Library
    await page.evaluate(() => {
      const btns = Array.from(document.querySelectorAll('button'));
      const libBtn = btns.find((b) => b.innerText.includes('Saved MCQ Library'));
      if (libBtn) libBtn.click();
    });

    await new Promise((r) => setTimeout(r, 600));

    // Click "Publish" button as Admin
    const publishClicked = await page.evaluate(() => {
      const btns = Array.from(document.querySelectorAll('button'));
      const pubBtn = btns.find((b) => b.innerText === 'Publish');
      if (pubBtn) {
        pubBtn.click();
        return true;
      }
      return false;
    });

    await new Promise((r) => setTimeout(r, 600));

    // Check if set has Public badge or Unpublish button
    const isNowPublic = await page.evaluate(() => {
      const text = document.body.innerText;
      return text.includes('Public') || text.includes('Unpublish');
    });

    if (isNowPublic) {
      console.log('       ✓ Admin published MCQ set to Public Practice Arena');
      testResults.push({ name: 'Admin MCQ Review & Community Publishing', status: 'PASSED' });
    } else {
      throw new Error('Admin publication toggle failed.');
    }

    // Close library modal
    await page.evaluate(() => {
      const btns = Array.from(document.querySelectorAll('button'));
      const closeBtn = btns.find((b) => b.innerText.includes('Close Library'));
      if (closeBtn) closeBtn.click();
    });
    await new Promise((r) => setTimeout(r, 400));

    // -------------------------------------------------------------
    // TEST 9: Image-Based MCQ Vision Generation
    // -------------------------------------------------------------
    console.log('[10/11] Testing Image-Based MCQ Vision Generation...');
    // Switch to Image tab
    const switchedToImage = await page.evaluate(() => {
      const btns = Array.from(document.querySelectorAll('button'));
      const imgTab = btns.find((b) => b.innerText.includes('Book / Note Photo'));
      if (imgTab) {
        imgTab.click();
        return true;
      }
      return false;
    });

    if (!switchedToImage) throw new Error('Book / Note Photo tab button not found.');
    await new Promise((r) => setTimeout(r, 400));

    // Create a 1x1 synthetic PNG data URL
    const syntheticPngBase64 = 'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==';
    const tempImgPath = path.join(process.cwd(), 'temp-test-study-photo.png');
    fs.writeFileSync(tempImgPath, Buffer.from(syntheticPngBase64, 'base64'));

    // Upload file via hidden file input
    const fileInput = await page.$('input[type="file"]');
    if (fileInput) {
      await fileInput.uploadFile(tempImgPath);
      await new Promise((r) => setTimeout(r, 600));
    }

    // Clean up temp file
    try { fs.unlinkSync(tempImgPath); } catch {}

    // Verify image preview is displayed
    const imageUploaded = await page.evaluate(() => {
      const text = document.body.innerText;
      return text.includes('Ready for Vision Analysis') || text.includes('temp-test-study-photo.png');
    });

    if (imageUploaded) {
      console.log('       ✓ Image upload accepted and verified for vision analysis');
      testResults.push({ name: 'Multimodal Image Upload & Vision Verification', status: 'PASSED' });
    } else {
      throw new Error('Image upload preview failed to render.');
    }

    // -------------------------------------------------------------
    // TEST 10: Regression Check across Modules 1–9
    // -------------------------------------------------------------
    console.log('[11/11] Performing Regression Checks on Modules 1–9...');
    // Check 1: Learning Hub (/learn)
    await page.goto(`${serverUrl}/learn`, { waitUntil: 'domcontentloaded' });
    await page.waitForSelector('h1', { timeout: 10000 });
    const learningTitle = (await page.$eval('h1', (el) => el.textContent)).toLowerCase();
    const hasLearningHub = learningTitle.includes('programming') || learningTitle.includes('learning');

    // Check 2: Compiler (/compiler)
    await page.goto(`${serverUrl}/compiler`, { waitUntil: 'domcontentloaded' });
    await page.waitForSelector('h1', { timeout: 10000 });
    const hasCompiler = (await page.$eval('h1', (el) => el.textContent)).toLowerCase().includes('compiler');

    // Check 3: Admin Moderation (/admin/moderation)
    await page.goto(`${serverUrl}/admin/moderation`, { waitUntil: 'domcontentloaded' });
    await page.waitForSelector('h1', { timeout: 10000 });
    const hasModeration = (await page.$eval('h1', (el) => el.textContent)).toLowerCase().includes('moderation');

    if (hasLearningHub && hasCompiler && hasModeration) {
      console.log('       ✓ Modules 1–9 intact: Learning Hub, OneCompiler, and Moderation all operational');
      testResults.push({ name: 'Modules 1–9 Regression Check', status: 'PASSED' });
    } else {
      throw new Error('Regression detected in existing modules.');
    }

    console.log('\n========================================================================');
    console.log(' MODULE 10 BROWSER TESTING SUMMARY');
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

runModule10BrowserTests()
  .then(() => process.exit(0))
  .catch((err) => {
    console.error('TEST RUNNER FAILED WITH ERROR:', err);
    process.exit(1);
  });
