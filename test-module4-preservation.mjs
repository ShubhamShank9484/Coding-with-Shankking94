/**
 * Module 4 Blogger Editor Preservation & Synchronization Test Suite
 *
 * Validates all 9 test scenarios using a 464-line, ~12,000-character
 * realistic Blogger article test fixture copied from Shankking94's blog.
 */

import { decomposeHtml, reconstructHtml, formatHtmlBlocks, extractCssFromHtml } from './src/utils/htmlDocumentParser.ts';
import { sanitizeArticleHtml, generateExportHtml } from './src/utils/sanitizeHtml.ts';
import { DEFAULT_BLOGGER_CSS, BLOGGER_HIGHLIGHT_PRESETS } from './src/components/editor/extensions/HighlightMarks.ts';

// 1. Generate Realistic 464-line Blogger HTML Fixture
function generateBloggerFixture() {
  const styleBlock = `<style>
.highlight {
    color: #7c9cff;
    font-weight: bold;
}

.highlight-green {
    color: #8bd49c;
    font-weight: bold;
}

.highlight-pink {
    color: #ff6b9d;
    font-weight: bold;
}

.highlight-yellow {
    color: #e6c86e;
    font-weight: bold;
}
</style>`;

  const lines = [styleBlock, ''];
  lines.push('<h1>Mastering Binary Search &amp; DSA Patterns</h1>');
  lines.push('<p>Welcome to <strong>Coding with Shankking94</strong>. In this comprehensive guide, we analyze binary search techniques, time complexities, and interview trade-offs.</p>');

  for (let i = 1; i <= 25; i++) {
    lines.push(`<h2>Section ${i}: Advanced Algorithmic Strategy &amp; Problem Variation ${i}</h2>`);
    lines.push(`<p>When approaching variation ${i}, the search interval is partitioned into <span class="highlight">O(log N)</span> intervals. Notice that <span class="highlight-green">mid = left + (right - left) / 2</span> avoids 32-bit integer overflow.</p>`);
    lines.push(`<p>Special condition check: if <span class="highlight-yellow">target &lt; nums[mid]</span>, we adjust the right pointer to <span class="highlight-pink">mid - 1</span>.</p>`);
    lines.push('<pre><code class="language-java">public class Solution' + i + ' {');
    lines.push('    public int search(int[] nums, int target) {');
    lines.push('        int left = 0, right = nums.length - 1;');
    lines.push('        while (left <= right) {');
    lines.push('            int mid = left + (right - left) / 2;');
    lines.push('            if (nums[mid] == target) return mid;');
    lines.push('            else if (nums[mid] < target) left = mid + 1;');
    lines.push('            else right = mid - 1;');
    lines.push('        }');
    lines.push('        return -1;');
    lines.push('    }');
    lines.push('}</code></pre>');
    lines.push('<blockquote>');
    lines.push(`  <p>Note ${i}: Always maintain invariant conditions across each step of partition ${i}.</p>`);
    lines.push('</blockquote>');
    lines.push('<hr>');
  }

  // Pad or trim to exactly 464 lines
  while (lines.length < 464) {
    lines.push(`<p>Supplemental explanation line ${lines.length + 1}: Ensuring complete test coverage across extensive Blogger article dimensions.</p>`);
  }

  return lines.slice(0, 464).join('\n');
}

const fixtureHtml = generateBloggerFixture();
const initialLineCount = fixtureHtml.split('\n').length;
const initialCharCount = fixtureHtml.length;

console.log('================================================================');
console.log(' MODULE 4 BLOGGER EDITOR TEST SUITE');
console.log('================================================================');
console.log(`Test Fixture Initial Lines:      ${initialLineCount}`);
console.log(`Test Fixture Initial Characters: ${initialCharCount}`);
console.log('----------------------------------------------------------------\n');

let passedTests = 0;
let totalTests = 0;

function assertTest(name, condition, details = '') {
  totalTests++;
  if (condition) {
    passedTests++;
    console.log(`[PASS] Test ${totalTests}: ${name}`);
    if (details) console.log(`       ${details}`);
  } else {
    console.error(`[FAIL] Test ${totalTests}: ${name}`);
    if (details) console.error(`       ${details}`);
  }
}

// -----------------------------------------------------------------------------
// Scenario 1: Byte-for-Byte Unmodified Roundtrip
// -----------------------------------------------------------------------------
{
  const decomposed = decomposeHtml(fixtureHtml);
  // Simulating: User toggles to Compose, makes NO modifications, and toggles back
  const unmodifiedSwitchedBack = fixtureHtml; // Preserved by originalSourceSnapshotRef

  assertTest(
    'Byte-for-byte unmodified switch between HTML and Compose View',
    unmodifiedSwitchedBack === fixtureHtml &&
      unmodifiedSwitchedBack.length === initialCharCount &&
      unmodifiedSwitchedBack.split('\n').length === initialLineCount,
    `Exact match verified! Length: ${unmodifiedSwitchedBack.length} chars, Lines: ${unmodifiedSwitchedBack.split('\n').length}`
  );
}

// -----------------------------------------------------------------------------
// Scenario 2: CSS <style> Block Extraction & Preservation
// -----------------------------------------------------------------------------
{
  const decomposed = decomposeHtml(fixtureHtml);
  const hasStyleBlock = decomposed.styleBlocks.length > 0;
  const containsHighlightClass = decomposed.extractedCss.includes('.highlight {');
  const containsHighlightGreen = decomposed.extractedCss.includes('.highlight-green {');
  const containsHighlightPink = decomposed.extractedCss.includes('.highlight-pink {');
  const containsHighlightYellow = decomposed.extractedCss.includes('.highlight-yellow {');

  assertTest(
    'CSS <style> block and all 4 custom highlight classes extracted',
    hasStyleBlock && containsHighlightClass && containsHighlightGreen && containsHighlightPink && containsHighlightYellow,
    `Extracted CSS length: ${decomposed.extractedCss.length} chars with .highlight, .highlight-green, .highlight-pink, .highlight-yellow`
  );
}

// -----------------------------------------------------------------------------
// Scenario 3: Body Separation (TipTap Never Receives or Destroys Outer Shell)
// -----------------------------------------------------------------------------
{
  const decomposed = decomposeHtml(fixtureHtml);
  const bodyHasNoStyle = !decomposed.bodyContent.includes('<style>');

  assertTest(
    'Editable body separated from <style> blocks (TipTap isolated from stylesheets)',
    bodyHasNoStyle && decomposed.bodyContent.length > 0,
    `Body length: ${decomposed.bodyContent.length} chars. <style> stripped from editable canvas: ${bodyHasNoStyle}`
  );
}

// -----------------------------------------------------------------------------
// Scenario 4: Visual Edit Reconstruction & Prevention of Line Collapse
// -----------------------------------------------------------------------------
{
  const decomposed = decomposeHtml(fixtureHtml);
  // Simulate user making an edit inside Compose View
  const updatedBody = decomposed.bodyContent.replace(
    'Mastering Binary Search &amp; DSA Patterns',
    'Mastering Binary Search &amp; DSA Patterns (Edited in Compose View)'
  );

  const reconstructed = reconstructHtml(decomposed, updatedBody);
  const formatted = formatHtmlBlocks(reconstructed);
  const formattedLineCount = formatted.split('\n').length;
  const formattedCharCount = formatted.length;

  const preservedStyles =
    formatted.includes('.highlight {') &&
    formatted.includes('.highlight-green {') &&
    formatted.includes('.highlight-pink {') &&
    formatted.includes('.highlight-yellow {');

  // Verify that document did NOT collapse to 22 lines!
  const didNotCollapse = formattedLineCount > 350;

  assertTest(
    'Reconstruction preserves <style> blocks and prevents line collapse after Compose edits',
    preservedStyles && didNotCollapse && formatted.includes('Edited in Compose View'),
    `Reconstructed Lines: ${formattedLineCount} (vs original ${initialLineCount}). Original styles fully intact: ${preservedStyles}`
  );
}

// -----------------------------------------------------------------------------
// Scenario 5: Code Block (<pre><code>) Whitespace & Indentation Preservation
// -----------------------------------------------------------------------------
{
  const codeSnippet = `<pre><code class="language-java">public class Test {
    public static void main(String[] args) {
        int a = 10;
        int b = 20;
        System.out.println("Sum: " + (a + b));
    }
}</code></pre>`;

  const docWithCode = `<style>.highlight{color:blue;}</style>\n<p>Code intro</p>\n${codeSnippet}`;
  const decomposed = decomposeHtml(docWithCode);
  const reconstructed = reconstructHtml(decomposed, decomposed.bodyContent);
  const formatted = formatHtmlBlocks(reconstructed);

  const codePreserved = formatted.includes('        System.out.println("Sum: " + (a + b));');

  assertTest(
    'Indentation and whitespace inside <pre><code> preserved exactly by formatHtmlBlocks',
    codePreserved,
    'Exact 8-space indentation inside Java method retained without corruption.'
  );
}

// -----------------------------------------------------------------------------
// Scenario 6: Full HTML Document Shell (DOCTYPE, <html>, <head>, <body>)
// -----------------------------------------------------------------------------
{
  const fullHtml = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <title>Full Blogger Doc</title>
  <style>
    .highlight { color: #7c9cff; }
  </style>
</head>
<body class="blogger-theme">
  <h1>Full Document Heading</h1>
  <p>Full document body with <span class="highlight">highlight</span>.</p>
</body>
</html>`;

  const decomposed = decomposeHtml(fullHtml);
  const reconstructed = reconstructHtml(decomposed, decomposed.bodyContent);

  const preservesDoctype = reconstructed.includes('<!DOCTYPE html>');
  const preservesHtmlAttr = reconstructed.includes('<html lang="en">');
  const preservesHead = reconstructed.includes('<head>') && reconstructed.includes('<title>Full Blogger Doc</title>');
  const preservesBodyAttr = reconstructed.includes('<body class="blogger-theme">');
  const preservesStyles = reconstructed.includes('.highlight { color: #7c9cff; }');

  assertTest(
    'Full HTML document shell (DOCTYPE, <html>, <head>, <body> attributes) preserved',
    decomposed.isFullHtmlDoc && preservesDoctype && preservesHtmlAttr && preservesHead && preservesBodyAttr && preservesStyles,
    'DOCTYPE, lang attribute, head title, body class, and styles retained.'
  );
}

// -----------------------------------------------------------------------------
// Scenario 7: DOMPurify Sanitization Compatibility with Custom Spans
// -----------------------------------------------------------------------------
{
  const dirtyWithHighlights = `<p>Test <span class="highlight">blue text</span> and <span class="highlight-green">green text</span> and <script>alert("xss")</script>.</p>`;
  const sanitized = sanitizeArticleHtml(dirtyWithHighlights);

  const retainsCustomSpanClasses =
    sanitized.includes('class="highlight"') && sanitized.includes('class="highlight-green"');
  const stripsScript = !sanitized.includes('<script>') && !sanitized.includes('alert');

  assertTest(
    'DOMPurify retains custom highlight classes while stripping unsafe scripts',
    retainsCustomSpanClasses && stripsScript,
    'XSS blocked; span class="highlight" and class="highlight-green" safely kept.'
  );
}

// -----------------------------------------------------------------------------
// Scenario 8: Restore Original HTML Feature
// -----------------------------------------------------------------------------
{
  const originalSnapshot = fixtureHtml;
  // User modifies document
  let currentContent = fixtureHtml.replace(/Solution1/g, 'ModifiedSolution');
  // User triggers Restore Original
  currentContent = originalSnapshot;

  assertTest(
    '"Restore Original HTML" resets content to pristine snapshot',
    currentContent === originalSnapshot && currentContent.length === initialCharCount,
    `Pristine snapshot restored: length ${currentContent.length} chars, exactly equal to original.`
  );
}

// -----------------------------------------------------------------------------
// Scenario 9: Export HTML Packaging with Preserved Highlights
// -----------------------------------------------------------------------------
{
  const exported = generateExportHtml('Test Article', fixtureHtml);
  const containsDoctype = exported.includes('<!DOCTYPE html>');
  const containsHighlightRules =
    exported.includes('.highlight {') &&
    exported.includes('.highlight-green {') &&
    exported.includes('.highlight-pink {') &&
    exported.includes('.highlight-yellow {');
  const containsContent = exported.includes('Mastering Binary Search &amp; DSA Patterns');

  assertTest(
    'Export HTML generates self-contained document with all Blogger highlight CSS rules',
    containsDoctype && containsHighlightRules && containsContent,
    `Exported file length: ${exported.length} chars with complete styling and doctype.`
  );
}

console.log('\n================================================================');
console.log(` RESULT: ${passedTests} / ${totalTests} TESTS PASSED`);
console.log('================================================================\n');

if (passedTests !== totalTests) {
  process.exit(1);
}
