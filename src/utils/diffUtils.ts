// ============================================================================
// MODULE 9: Diff & Revision Comparison Utility
// Coding with Shankking94 Educational Platform
// Free, zero-dependency, LCS-based side-by-side & unified diff engine
// ============================================================================

import { DiffLine, RevisionComparisonResult } from '@/types/moderation';
import { PostRecord } from '@/types/post';

/**
 * Computes Longest Common Subsequence (LCS) matrix for two string arrays (lines).
 */
function computeLcsTable(oldLines: string[], newLines: string[]): number[][] {
  const m = oldLines.length;
  const n = newLines.length;
  const dp: number[][] = Array.from({ length: m + 1 }, () => new Array(n + 1).fill(0));

  for (let i = 0; i < m; i++) {
    for (let j = 0; j < n; j++) {
      if (oldLines[i] === newLines[j]) {
        dp[i + 1][j + 1] = dp[i][j] + 1;
      } else {
        dp[i + 1][j + 1] = Math.max(dp[i + 1][j], dp[i][j + 1]);
      }
    }
  }

  return dp;
}

/**
 * Generates unified line-by-line diff between two texts.
 * Preserves exact whitespace, tabs, and indentation.
 */
export function computeLineDiff(oldText: string, newText: string): {
  lines: DiffLine[];
  additions: number;
  deletions: number;
  unchanged: number;
} {
  const oldLines = oldText ? oldText.split(/\r?\n/) : [];
  const newLines = newText ? newText.split(/\r?\n/) : [];

  const dp = computeLcsTable(oldLines, newLines);
  const diffLines: DiffLine[] = [];

  let i = oldLines.length;
  let j = newLines.length;

  let additions = 0;
  let deletions = 0;
  let unchanged = 0;

  const stack: DiffLine[] = [];

  while (i > 0 || j > 0) {
    if (i > 0 && j > 0 && oldLines[i - 1] === newLines[j - 1]) {
      stack.push({
        type: 'unchanged',
        content: oldLines[i - 1],
        oldLineNumber: i,
        newLineNumber: j,
      });
      unchanged++;
      i--;
      j--;
    } else if (j > 0 && (i === 0 || dp[i][j - 1] >= dp[i - 1][j])) {
      stack.push({
        type: 'added',
        content: newLines[j - 1],
        newLineNumber: j,
      });
      additions++;
      j--;
    } else if (i > 0 && (j === 0 || dp[i][j - 1] < dp[i - 1][j])) {
      stack.push({
        type: 'removed',
        content: oldLines[i - 1],
        oldLineNumber: i,
      });
      deletions++;
      i--;
    }
  }

  while (stack.length > 0) {
    diffLines.push(stack.pop()!);
  }

  return {
    lines: diffLines,
    additions,
    deletions,
    unchanged,
  };
}

/**
 * Compares two PostRevision records or a PostRecord against a PostRevision.
 */
export function compareRevisions(
  revA: { title: string; content_html: string; [key: string]: any },
  revB: { title: string; content_html: string; [key: string]: any },
  postContext?: Partial<PostRecord>
): RevisionComparisonResult {
  const contentDiff = computeLineDiff(revA.content_html || '', revB.content_html || '');

  const metadataDiff = [
    {
      key: 'title',
      label: 'Article Title',
      oldValue: revA.title || '',
      newValue: revB.title || '',
      changed: (revA.title || '') !== (revB.title || ''),
    },
    {
      key: 'summary',
      label: 'Revision Summary',
      oldValue: revA.summary || 'None',
      newValue: revB.summary || 'None',
      changed: (revA.summary || '') !== (revB.summary || ''),
    },
  ];

  if (postContext) {
    if (postContext.category !== undefined) {
      metadataDiff.push({
        key: 'category',
        label: 'Category',
        oldValue: postContext.category || '',
        newValue: postContext.category || '',
        changed: false,
      });
    }
  }

  return {
    titleDiff: {
      oldTitle: revA.title,
      newTitle: revB.title,
      changed: revA.title !== revB.title,
    },
    metadataDiff,
    contentLines: contentDiff.lines,
    additionsCount: contentDiff.additions,
    deletionsCount: contentDiff.deletions,
    unchangedCount: contentDiff.unchanged,
  };
}

/**
 * Strips HTML tags for human-readable textual diff comparison.
 */
export function stripHtmlTags(html: string): string {
  if (!html) return '';
  return html
    .replace(/<style[^>]*>[\s\S]*?<\/style>/gi, '')
    .replace(/<script[^>]*>[\s\S]*?<\/script>/gi, '')
    .replace(/<[^>]+>/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}
