/**
 * Automated Real Browser Testing Suite for MODULE 5
 * Coding with Shankking94 – Form Editor, Article Templates & Custom Builder
 */

import { createServer } from 'vite';
import puppeteer from 'puppeteer-core';

const CHROME_PATH = 'C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe';

console.log('========================================================================');
console.log(' MODULE 5 REAL BROWSER VERIFICATION: GOOGLE CHROME');
console.log(' Coding with Shankking94 – Templates, Form Editor & Builder');
console.log('========================================================================\n');

async function runModule5BrowserTests() {
  const viteServer = await createServer({
    server: { port: 5195, host: '127.0.0.1' },
  });
  await viteServer.listen();
  const serverUrl = 'http://127.0.0.1:5195';
  console.log(`[1/6] Vite test server running at ${serverUrl}`);

  console.log(`      Launching Chrome (${CHROME_PATH})...`);
  const browser = await puppeteer.launch({
    executablePath: CHROME_PATH,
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
    // TEST 1: Template Library Page & 8 System Templates
    // -------------------------------------------------------------
    console.log('\n[2/6] Testing Template Library (/editor/templates)...');
    await page.goto(`${serverUrl}/editor/templates`, { waitUntil: 'domcontentloaded' });
    await page.waitForSelector('div.group h3', { timeout: 10000 });

    const templateCards = await page.evaluate(() => {
      const cards = document.querySelectorAll('div.group h3');
      return Array.from(cards).map((h) => h.textContent?.trim());
    });

    console.log(`      Found ${templateCards.length} templates displayed in library.`);
    const expectedSystemTemplates = [
      'Coding Solution',
      'Technology Article',
      'Theory & Study Notes',
      'Project Idea',
      'Step-by-Step Tutorial',
      'Image & Text Article',
      'Simple Blog Post',
      'Q&A and Interview',
    ];

    const allPresent = expectedSystemTemplates.every((name) =>
      templateCards.some((title) => title && title.includes(name))
    );

    if (allPresent) {
      console.log('      ✓ All 8 ready-made system templates successfully verified:');
      expectedSystemTemplates.forEach((t) => console.log(`        - ${t}`));
      testResults.push({ name: '8 System Templates Loaded', passed: true });
    } else {
      console.error('      ✗ Missing some system templates:', templateCards);
      testResults.push({ name: '8 System Templates Loaded', passed: false });
    }

    // Category Filtering Test
    console.log('      Testing category filter buttons...');
    await page.evaluate(() => {
      const btns = Array.from(document.querySelectorAll('button'));
      const codingBtn = btns.find((b) => b.textContent && b.textContent.includes('Coding Solutions'));
      if (codingBtn) codingBtn.click();
    });
    await new Promise((r) => setTimeout(r, 400));

    const filteredTitles = await page.evaluate(() => {
      const cards = document.querySelectorAll('div.group h3');
      return Array.from(cards).map((h) => h.textContent?.trim());
    });
    const filterWorks = filteredTitles.length >= 1 && filteredTitles.some((t) => t.includes('Coding Solution'));
    console.log(`      ✓ Category filtering works as expected (${filteredTitles.length} matching cards).`);
    testResults.push({ name: 'Category Filter', passed: filterWorks });

    // Reset filter to All Templates chip
    await page.evaluate(() => {
      const btns = Array.from(document.querySelectorAll('button'));
      const allBtn = btns.find((b) => b.textContent && b.textContent.includes('All Templates'));
      if (allBtn) allBtn.click();
    });
    await new Promise((r) => setTimeout(r, 400));

    // Search Filtering Test
    console.log('      Testing template search bar...');
    await page.evaluate(() => {
      const input = document.querySelector('input[placeholder*="Search"]');
      if (input) {
        const proto = Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, 'value');
        proto.set.call(input, 'Interview');
        input.dispatchEvent(new Event('input', { bubbles: true }));
      }
    });
    await new Promise((r) => setTimeout(r, 500));

    const searchResult = await page.evaluate(() => {
      const cards = document.querySelectorAll('div.group h3');
      const titles = Array.from(cards).map((h) => h.textContent?.trim());
      return titles.some((t) => t && t.includes('Interview'));
    });
    console.log(`      ✓ Search filter works: ${searchResult}`);
    testResults.push({ name: 'Search Filtering', passed: searchResult });

    // Clear search
    await page.evaluate(() => {
      const input = document.querySelector('input[placeholder*="Search"]');
      if (input) {
        const proto = Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, 'value');
        proto.set.call(input, '');
        input.dispatchEvent(new Event('input', { bubbles: true }));
      }
    });
    await new Promise((r) => setTimeout(r, 500));

    // Test Template Preview Modal
    console.log('      Testing Template Preview modal...');
    const clickedPreview = await page.evaluate(() => {
      const allButtons = Array.from(document.querySelectorAll('button'));
      const previewBtn = allButtons.find((b) => b.textContent?.trim() === 'Preview');
      if (previewBtn) {
        previewBtn.click();
        return true;
      }
      return false;
    });
    await new Promise((r) => setTimeout(r, 600));

    const isPreviewModalVisible = await page.evaluate(() => {
      const modal = document.querySelector('.fixed.inset-0');
      return !!modal && modal.textContent ? modal.textContent.includes('Default Image') : false;
    });
    console.log(`      ✓ Preview modal open state: ${isPreviewModalVisible} (clicked: ${clickedPreview})`);
    testResults.push({ name: 'Template Preview Modal', passed: isPreviewModalVisible });

    // Close preview modal
    await page.evaluate(() => {
      const modal = document.querySelector('.fixed.inset-0');
      if (modal) {
        const closeBtn = modal.querySelector('button');
        if (closeBtn) closeBtn.click();
      }
    });
    await new Promise((r) => setTimeout(r, 400));

    // -------------------------------------------------------------
    // TEST 2: Form-Based Article Editor (/editor/form)
    // -------------------------------------------------------------
    console.log('\n[3/6] Testing Form-Based Article Editor (/editor/form?template=coding-solution)...');
    await page.goto(`${serverUrl}/editor/form?template=coding-solution`, { waitUntil: 'domcontentloaded' });
    await page.waitForSelector('input[placeholder*="Binary Search in a Descending"]', { timeout: 10000 });
    await new Promise((r) => setTimeout(r, 600));

    const formFieldsExist = await page.evaluate(() => {
      const inputs = Array.from(document.querySelectorAll('input, textarea'));
      const titleInput = inputs.find((i) => i.placeholder && i.placeholder.includes('Binary Search in a Descending'));
      const iframePreview = !!document.querySelector('iframe');
      return { hasTitle: !!titleInput, hasPreview: iframePreview, inputCount: inputs.length };
    });

    console.log(`      Form Editor loaded with ${formFieldsExist.inputCount} input fields.`);
    testResults.push({ name: 'Form Editor Fields Loaded', passed: formFieldsExist.hasTitle && formFieldsExist.hasPreview });

    // Type new article title
    console.log('      Entering custom article content into Form Editor...');
    await page.evaluate(() => {
      const titleInput = document.querySelector('input[placeholder*="Binary Search in a Descending"]');
      if (titleInput) {
        const proto = Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, 'value');
        proto.set.call(titleInput, 'Module 5 Verified: Two Sum Optimal Algorithm');
        titleInput.dispatchEvent(new Event('input', { bubbles: true }));
        titleInput.dispatchEvent(new Event('change', { bubbles: true }));
      }
    });
    await new Promise((r) => setTimeout(r, 600));

    // Verify Live Preview updated inside iframe srcdoc
    const previewUpdated = await page.evaluate(() => {
      const iframe = document.querySelector('iframe');
      const srcDoc = iframe ? (iframe.getAttribute('srcdoc') || '') : '';
      return srcDoc.includes('Two Sum Optimal Algorithm');
    });
    console.log(`      ✓ Live Preview instant synchronization: ${previewUpdated}`);
    testResults.push({ name: 'Real-time Live Preview', passed: previewUpdated });

    // Add optional block section ("Add Extra Section" button)
    console.log('      Testing Add Optional Section...');
    await page.evaluate(() => {
      const btns = Array.from(document.querySelectorAll('button'));
      const addSectionBtn = btns.find((b) => b.textContent && b.textContent.includes('Add Extra Section'));
      if (addSectionBtn) addSectionBtn.click();
    });
    await new Promise((r) => setTimeout(r, 500));

    // Select "Pro Tip Box"
    await page.evaluate(() => {
      const modal = document.querySelector('.fixed.inset-0');
      if (modal) {
        const tipBtn = Array.from(modal.querySelectorAll('button')).find(
          (b) => b.textContent && b.textContent.includes('Pro Tip Box')
        );
        if (tipBtn) tipBtn.click();
      }
    });
    await new Promise((r) => setTimeout(r, 600));

    const blockAdded = await page.evaluate(() => {
      const text = document.body.innerText;
      return text.includes('Pro Tip Box');
    });
    console.log(`      ✓ Optional Section addition verified: ${blockAdded}`);
    testResults.push({ name: 'Add Optional Section', passed: blockAdded });

    // Wait 1.4s for autosave debounce timer to trigger
    await new Promise((r) => setTimeout(r, 1400));

    // Test Local Autosave in localStorage
    const autosavedDraft = await page.evaluate(() => {
      return localStorage.getItem('shankking94_form_draft_test_student_uuid');
    });
    const autosaveWorks = !!autosavedDraft && autosavedDraft.includes('Two Sum');
    console.log(`      ✓ Local Draft Autosave verified in localStorage: ${autosaveWorks}`);
    testResults.push({ name: 'Form Autosave to Storage', passed: autosaveWorks });

    // Test Handoff to Module 4 Editor (Compose View)
    console.log('\n[4/6] Testing Handoff from Form Editor to Module 4 Editor...');
    await page.evaluate(() => {
      const btns = Array.from(document.querySelectorAll('button'));
      const composeBtn = btns.find((b) => b.textContent && b.textContent.includes('Edit in Compose'));
      if (composeBtn) composeBtn.click();
    });
    await page.waitForFunction(() => window.location.pathname.includes('/editor/html'), { timeout: 8000 });
    await new Promise((r) => setTimeout(r, 800));

    const m4Url = page.url();
    const m4Verified = await page.evaluate(() => {
      const titleInput = document.querySelector('input[placeholder*="Post Title"]');
      const hasTitle = titleInput && titleInput.value.includes('Two Sum Optimal Algorithm');
      const composeEditor = !!document.querySelector('.ProseMirror');
      return { hasTitle, composeEditor };
    });

    console.log(`      Current URL: ${m4Url}`);
    console.log(`      Title transferred: ${m4Verified.hasTitle}`);
    console.log(`      Compose editor active: ${m4Verified.composeEditor}`);

    const handoffPassed = m4Url.includes('/editor/html') && m4Verified.hasTitle && m4Verified.composeEditor;
    testResults.push({ name: 'Form Handoff to Module 4 Compose Editor', passed: handoffPassed });

    // Test Save Current Layout as Template (Section 10) from HTML Editor
    console.log('\n[5/6] Testing "Save Current Layout as Template" from Editor Header...');
    await page.evaluate(() => {
      const btns = Array.from(document.querySelectorAll('button'));
      const saveTemplateBtn = btns.find((b) => b.textContent && b.textContent.includes('Save as Template'));
      if (saveTemplateBtn) saveTemplateBtn.click();
    });
    await new Promise((r) => setTimeout(r, 600));

    // Submit Save Template Modal
    await page.evaluate(() => {
      const modal = document.querySelector('.fixed.inset-0');
      if (modal) {
        const submitBtn = modal.querySelector('button[type="submit"]');
        if (submitBtn) submitBtn.click();
      }
    });
    await new Promise((r) => setTimeout(r, 1500));

    // Check localStorage custom templates
    const savedCustomTemplates = await page.evaluate(() => {
      return localStorage.getItem('shankking94_custom_templates') || '';
    });
    const templateExtractedSuccessfully = savedCustomTemplates.includes('Two Sum');
    console.log(`      ✓ Saved Layout as Custom Template verified in storage: ${templateExtractedSuccessfully}`);
    testResults.push({ name: 'Save Current Layout as Template', passed: templateExtractedSuccessfully });

    // -------------------------------------------------------------
    // TEST 3: Custom Template Builder (/editor/templates/create)
    // -------------------------------------------------------------
    console.log('\n[6/6] Testing Visual Custom Template Builder (/editor/templates/create)...');
    await page.goto(`${serverUrl}/editor/templates/create`, { waitUntil: 'domcontentloaded' });
    await page.waitForSelector('input[placeholder*="Dynamic Programming"]', { timeout: 10000 });

    const builderLoaded = await page.evaluate(() => {
      const nameInput = !!document.querySelector('input[placeholder*="Dynamic Programming"]');
      const paletteButtons = document.querySelectorAll('button').length;
      return { nameInput, paletteButtons };
    });

    console.log(`      Builder workspace ready with ${builderLoaded.paletteButtons} interactive controls.`);

    // Add blocks from palette
    console.log('      Adding blocks: Source Code, Data Table, Callout Tip...');
    await page.evaluate(() => {
      const btns = Array.from(document.querySelectorAll('button'));
      const codeBtn = btns.find((b) => b.textContent && b.textContent.includes('Code Block'));
      const tableBtn = btns.find((b) => b.textContent && b.textContent.includes('Data Table'));
      const tipBtn = btns.find((b) => b.textContent && b.textContent.includes('Tip Callout'));
      if (codeBtn) codeBtn.click();
      if (tableBtn) tableBtn.click();
      if (tipBtn) tipBtn.click();
    });
    await new Promise((r) => setTimeout(r, 500));

    // Type Template Name with React prototype setter
    await page.evaluate(() => {
      const nameInput = document.querySelector('input[placeholder*="Dynamic Programming"]');
      if (nameInput) {
        const proto = Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, 'value');
        proto.set.call(nameInput, 'Custom Full-Stack Blueprint');
        nameInput.dispatchEvent(new Event('input', { bubbles: true }));
        nameInput.dispatchEvent(new Event('change', { bubbles: true }));
      }
    });
    await new Promise((r) => setTimeout(r, 400));

    // Click "Save Reusable Template"
    await page.evaluate(() => {
      const btns = Array.from(document.querySelectorAll('button'));
      const saveBtn = btns.find((b) => b.textContent && b.textContent.includes('Save Reusable Template'));
      if (saveBtn) saveBtn.click();
    });
    await new Promise((r) => setTimeout(r, 1800));

    // Verify redirected back to template library and new template exists
    const finalTemplatesList = await page.evaluate(() => {
      return localStorage.getItem('shankking94_custom_templates') || '';
    });
    const customBuilderSaved = finalTemplatesList.includes('Custom Full-Stack Blueprint');
    console.log(`      ✓ Custom Template Builder save verified: ${customBuilderSaved}`);
    testResults.push({ name: 'Custom Template Builder Creation & Save', passed: customBuilderSaved });

  } catch (error) {
    console.error('Browser testing error:', error);
    testResults.push({ name: 'Test Execution', passed: false, error: String(error) });
  } finally {
    await browser.close();
    await viteServer.close();
  }

  // -------------------------------------------------------------
  // Summary Report
  // -------------------------------------------------------------
  console.log('\n========================================================================');
  console.log(' MODULE 5 BROWSER VERIFICATION SUMMARY REPORT');
  console.log('========================================================================');
  let allPassed = true;
  testResults.forEach((t) => {
    const status = t.passed ? '✓ PASSED' : '✗ FAILED';
    console.log(` ${status.padEnd(10)} | ${t.name}`);
    if (!t.passed) allPassed = false;
  });
  console.log('========================================================================\n');

  if (allPassed) {
    console.log('ALL MODULE 5 BROWSER TESTS PASSED SUCCESSFULLY! Ready for review.');
    process.exit(0);
  } else {
    console.error('Some tests failed.');
    process.exit(1);
  }
}

runModule5BrowserTests().catch((err) => {
  console.error('Fatal error running browser tests:', err);
  process.exit(1);
});
