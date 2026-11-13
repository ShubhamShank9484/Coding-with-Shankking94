// ============================================================================
// MODULE 6: Post & Publishing Workflow Service
// Coding with Shankking94 Educational Platform
// ============================================================================

import {
  PostRecord,
  PostRevision,
  ArticleActivityLog,
  PostFilterOptions,
  PostListResponse,
  PostStatus,
} from '@/types/post';
import { supabase, isSupabaseConfigured } from './supabase';

const LOCAL_STORAGE_POSTS_KEY = 'shankking94_published_posts';
const LOCAL_STORAGE_REVISIONS_KEY = 'shankking94_post_revisions';
const LOCAL_STORAGE_ACTIVITY_LOGS_KEY = 'shankking94_activity_logs';

/**
 * Determines if Supabase should be queried.
 * Bypasses network in test harness or offline development to avoid timeouts.
 */
const shouldUseSupabase = (): boolean => {
  if (!isSupabaseConfigured()) return false;
  if (typeof window !== 'undefined' && localStorage.getItem('shankking94_test_auth') === 'true') {
    return false;
  }
  return true;
};

/**
 * Timeout helper for Supabase PostgREST queries.
 */
const withTimeout = <T>(promise: PromiseLike<T>, ms: number = 2500): Promise<T> => {
  return Promise.race([
    Promise.resolve(promise),
    new Promise<T>((_, reject) => setTimeout(() => reject(new Error('Supabase query timed out')), ms)),
  ]);
};

// ============================================================================
// 1. Timezone Helpers for Asia/Kolkata (IST = UTC+5:30)
// ============================================================================

/**
 * Converts an IST date-time input string ("YYYY-MM-DDTHH:mm") into a UTC ISO string.
 * Asia/Kolkata is UTC+05:30 with no daylight saving time shifts.
 */
export const convertIstToUtc = (istString?: string | null): string | null => {
  if (!istString) return null;
  try {
    // If input already has 'Z' or timezone offset, parse directly
    if (istString.includes('Z') || /[+-]\d{2}:\d{2}$/.test(istString)) {
      return new Date(istString).toISOString();
    }
    // IST is fixed at UTC+05:30
    const istOffsetMs = 5.5 * 60 * 60 * 1000;
    const localDate = new Date(istString);
    if (isNaN(localDate.getTime())) return null;

    // Interpret user's values as IST
    const [datePart, timePart] = istString.split('T');
    const [year, month, day] = datePart.split('-').map(Number);
    const [hours, minutes] = (timePart || '00:00').split(':').map(Number);

    // Create UTC timestamp treating the input as IST
    const utcMs = Date.UTC(year, month - 1, day, hours, minutes) - istOffsetMs;
    return new Date(utcMs).toISOString();
  } catch (err) {
    console.error('Error converting IST to UTC:', err);
    return null;
  }
};

/**
 * Converts a UTC ISO string into an IST formatted string suitable for <input type="datetime-local"> ("YYYY-MM-DDTHH:mm").
 */
export const convertUtcToIstInputString = (utcIsoString?: string | null): string => {
  if (!utcIsoString) {
    // Default to current time in IST
    const nowUtc = new Date();
    const istMs = nowUtc.getTime() + 5.5 * 60 * 60 * 1000;
    const istDate = new Date(istMs);
    return istDate.toISOString().slice(0, 16);
  }

  try {
    const utcDate = new Date(utcIsoString);
    if (isNaN(utcDate.getTime())) return '';
    const istMs = utcDate.getTime() + 5.5 * 60 * 60 * 1000;
    const istDate = new Date(istMs);
    return istDate.toISOString().slice(0, 16);
  } catch (err) {
    console.error('Error converting UTC to IST input string:', err);
    return '';
  }
};

/**
 * Formats a UTC ISO string for display in Asia/Kolkata (IST).
 * e.g., "10 Nov 2026, 04:30 PM IST"
 */
export const formatIstDisplay = (utcIsoString?: string | null): string => {
  if (!utcIsoString) return 'Not set';
  try {
    const date = new Date(utcIsoString);
    if (isNaN(date.getTime())) return 'Invalid date';

    const formatted = new Intl.DateTimeFormat('en-IN', {
      timeZone: 'Asia/Kolkata',
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
      hour12: true,
    }).format(date);

    return `${formatted} IST`;
  } catch (err) {
    return new Date(utcIsoString).toLocaleString();
  }
};

// ============================================================================
// 2. Slug Generation & Uniqueness
// ============================================================================

/**
 * Generates a clean URL-friendly kebab-case slug.
 */
export const slugify = (text: string): string => {
  return text
    .toString()
    .toLowerCase()
    .trim()
    .replace(/\s+/g, '-') // Replace spaces with -
    .replace(/[^\w-]+/g, '') // Remove all non-word chars
    .replace(/--+/g, '-') // Replace multiple - with single -
    .replace(/^-+/, '') // Trim - from start of text
    .replace(/-+$/, ''); // Trim - from end of text
};

/**
 * Ensures slug uniqueness by checking existing posts.
 */
export const generateUniqueSlug = async (
  title: string,
  excludePostId?: string
): Promise<string> => {
  const baseSlug = slugify(title) || 'untitled-post';
  let candidate = baseSlug;
  let counter = 1;

  // Retrieve existing slugs
  const existingPosts = await getLocalPosts();
  const isSlugTaken = (slug: string) => {
    return existingPosts.some(
      (p) => p.slug === slug && p.id !== excludePostId && p.status !== 'trashed' && !p.deleted_at
    );
  };

  while (isSlugTaken(candidate)) {
    candidate = `${baseSlug}-${counter}`;
    counter++;
  }

  return candidate;
};

// ============================================================================
// 3. Local Storage Management & Seed Data
// ============================================================================

const SEED_POSTS: PostRecord[] = [
  {
    id: 'post-seed-001',
    author_id: 'f49368ee-0000-0000-0000-000000000000',
    title: 'Binary Search in a Descending Sorted Array',
    slug: 'binary-search-descending-array',
    content_html: `<style>
.highlight { color: #7c9cff; font-weight: bold; }
.highlight-green { color: #8bd49c; font-weight: bold; }
.highlight-pink { color: #ff6b9d; font-weight: bold; }
.highlight-yellow { color: #e6c86e; font-weight: bold; }
</style>
<h2>Problem Statement</h2>
<p>Given an array of integers sorted in <span class="highlight">descending order</span>, write an efficient algorithm to find the index of a target value. If the target does not exist, return <code>-1</code>.</p>
<h3>Example</h3>
<pre><code class="language-java">Input: nums = [90, 75, 60, 45, 30, 15], target = 45
Output: 3
Explanation: Element 45 is located at index 3.</code></pre>
<h3>Algorithm Approach</h3>
<ul>
  <li>Calculate <code>mid = left + Math.floor((right - left) / 2)</code>.</li>
  <li>If <code>nums[mid] === target</code>, return <span class="highlight-green">mid</span>.</li>
  <li>In a <strong>descending</strong> array, if <code>target &gt; nums[mid]</code>, search the <span class="highlight-yellow">left</span> partition (<code>right = mid - 1</code>).</li>
  <li>Otherwise, search the <span class="highlight-pink">right</span> partition (<code>left = mid + 1</code>).</li>
</ul>
<h3>Java Code Solution</h3>
<pre><code class="language-java" data-title="BinarySearchDescending.java">// Optimal O(log N) Binary Search in a Descending Array
public class Solution {
    public static int searchDescending(int[] nums, int target) {
        int left = 0;
        int right = nums.length - 1;

        while (left <= right) {
            int mid = left + (right - left) / 2;

            if (nums[mid] == target) {
                return mid; // Target element found
            }

            // In descending order: larger values are on the left
            if (target > nums[mid]) {
                right = mid - 1; // Search left partition
            } else {
                left = mid + 1;  // Search right partition
            }
        }
        return -1; // Target not found
    }

    public static void main(String[] args) {
        int[] nums = {90, 75, 60, 45, 30, 15};
        int target = 45;
        int result = searchDescending(nums, target);
        System.out.println("Element " + target + " found at index: " + result);
    }
}</code></pre>
<h3>Complexity Analysis</h3>
<table>
  <thead><tr><th>Metric</th><th>Complexity</th><th>Justification</th></tr></thead>
  <tbody>
    <tr><td>Time Complexity</td><td><span class="highlight">O(log N)</span></td><td>Search space halved at each step.</td></tr>
    <tr><td>Space Complexity</td><td><span class="highlight-green">O(1)</span></td><td>Iterative pointers use constant memory.</td></tr>
  </tbody>
</table>
<blockquote><p><strong>Interview Pro-Tip:</strong> Always clarify whether duplicates can exist in the input array before implementing binary search.</p></blockquote>`,
    excerpt: 'Optimal O(log N) algorithm and complete Java implementation for searching sorted descending arrays.',
    category: 'Data Structures & Algorithms',
    subcategory: 'Searching Algorithms',
    tags: ['DSA', 'Binary Search', 'Java', 'Interview'],
    status: 'published',
    editor_type: 'html',
    view_count: 142,
    published_at: new Date(Date.now() - 86400000 * 2).toISOString(),
    created_at: new Date(Date.now() - 86400000 * 3).toISOString(),
    updated_at: new Date(Date.now() - 86400000 * 2).toISOString(),
    author: {
      id: 'f49368ee-0000-0000-0000-000000000000',
      fullName: 'Shankking94 Admin',
      email: 'shankking94@example.com',
    },
  },
  {
    id: 'post-seed-002',
    author_id: 'f49368ee-0000-0000-0000-000000000000',
    title: 'Java 21 Virtual Threads & Structured Concurrency Guide',
    slug: 'java-21-virtual-threads-guide',
    content_html: `<style>
.highlight { color: #7c9cff; font-weight: bold; }
.highlight-green { color: #8bd49c; font-weight: bold; }
</style>
<h2>Introduction to Virtual Threads</h2>
<p>Project Loom brings lightweight virtual threads to Java 21, allowing millions of concurrent tasks without carrier thread exhaustion.</p>
<h3>Benchmark &amp; Throughput</h3>
<p>Unlike platform threads that allocate 1MB of stack memory per OS thread, virtual threads consume mere kilobytes on the heap.</p>`,
    excerpt: 'Master high-throughput lightweight concurrency in modern Java applications.',
    category: 'Java Core & Advanced',
    subcategory: 'Concurrency & Multithreading',
    tags: ['Java', 'Virtual Threads', 'Concurrency', 'JVM'],
    status: 'published',
    editor_type: 'html',
    view_count: 98,
    published_at: new Date(Date.now() - 86400000 * 5).toISOString(),
    created_at: new Date(Date.now() - 86400000 * 6).toISOString(),
    updated_at: new Date(Date.now() - 86400000 * 5).toISOString(),
    author: {
      id: 'f49368ee-0000-0000-0000-000000000000',
      fullName: 'Shankking94 Admin',
      email: 'shankking94@example.com',
    },
  },
];

export const getLocalPosts = (): PostRecord[] => {
  if (typeof window === 'undefined') return SEED_POSTS;
  try {
    const raw = localStorage.getItem(LOCAL_STORAGE_POSTS_KEY);
    if (!raw) {
      localStorage.setItem(LOCAL_STORAGE_POSTS_KEY, JSON.stringify(SEED_POSTS));
      return SEED_POSTS;
    }
    return JSON.parse(raw);
  } catch (err) {
    console.warn('Error reading local posts:', err);
    return SEED_POSTS;
  }
};

export const saveLocalPosts = (posts: PostRecord[]): void => {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(LOCAL_STORAGE_POSTS_KEY, JSON.stringify(posts));
  } catch (err) {
    console.error('Error saving local posts:', err);
  }
};

export const getLocalRevisions = (postId?: string): PostRevision[] => {
  if (typeof window === 'undefined') return [];
  try {
    const raw = localStorage.getItem(LOCAL_STORAGE_REVISIONS_KEY);
    const allRevisions: PostRevision[] = raw ? JSON.parse(raw) : [];
    if (postId) {
      return allRevisions
        .filter((r) => r.post_id === postId)
        .sort((a, b) => b.revision_number - a.revision_number);
    }
    return allRevisions;
  } catch (err) {
    return [];
  }
};

export const saveLocalRevision = (revision: PostRevision): void => {
  if (typeof window === 'undefined') return;
  try {
    const current = getLocalRevisions();
    current.unshift(revision);
    localStorage.setItem(LOCAL_STORAGE_REVISIONS_KEY, JSON.stringify(current));
  } catch (err) {
    console.error('Error saving local revision:', err);
  }
};

export const getLocalActivityLogs = (postId?: string): ArticleActivityLog[] => {
  if (typeof window === 'undefined') return [];
  try {
    const raw = localStorage.getItem(LOCAL_STORAGE_ACTIVITY_LOGS_KEY);
    const logs: ArticleActivityLog[] = raw ? JSON.parse(raw) : [];
    if (postId) {
      return logs
        .filter((l) => l.post_id === postId)
        .sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime());
    }
    return logs.sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime());
  } catch (err) {
    return [];
  }
};

export const saveLocalActivityLog = (log: ArticleActivityLog): void => {
  if (typeof window === 'undefined') return;
  try {
    const current = getLocalActivityLogs();
    current.unshift(log);
    localStorage.setItem(LOCAL_STORAGE_ACTIVITY_LOGS_KEY, JSON.stringify(current));
  } catch (err) {
    console.error('Error saving local activity log:', err);
  }
};

// ============================================================================
// 4. Scheduled Posts Auto-Checker (Opportunistic Trigger)
// ============================================================================

/**
 * Checks for scheduled posts whose scheduled_at timestamp has arrived and publishes them.
 * Safe to execute on page transitions or admin dashboard loads.
 */
export const checkAndPublishDueScheduledPosts = async (): Promise<number> => {
  let publishedCount = 0;
  const now = new Date();

  // Try database function if connected
  if (shouldUseSupabase()) {
    try {
      const response = await withTimeout(supabase.rpc('publish_due_posts'));
      const { data, error } = response as any;
      if (!error && typeof data === 'number') {
        publishedCount += data;
      }
    } catch {
      // Continue to local sync
    }
  }

  // Also check local store
  const posts = getLocalPosts();
  let updatedLocal = false;

  const updatedPosts = posts.map((post) => {
    const isApproved = post.review_status === 'approved' || Boolean(post.approved_at);
    const isDisallowed =
      post.review_status === 'rejected' ||
      post.review_status === 'changes_requested' ||
      post.status === 'rejected' ||
      post.status === 'changes_requested';

    if (
      post.status === 'scheduled' &&
      post.scheduled_at &&
      new Date(post.scheduled_at) <= now &&
      !post.deleted_at &&
      isApproved &&
      !isDisallowed
    ) {
      publishedCount++;
      updatedLocal = true;
      saveLocalActivityLog({
        id: `log-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`,
        post_id: post.id,
        user_id: post.author_id,
        action: 'auto_published',
        notes: 'Automatically published as scheduled time arrived with verified editorial approval.',
        created_at: new Date().toISOString(),
      });
      return {
        ...post,
        status: 'published' as PostStatus,
        review_status: 'approved' as const,
        published_at: post.scheduled_at,
        updated_at: new Date().toISOString(),
      };
    }
    return post;
  });

  if (updatedLocal) {
    saveLocalPosts(updatedPosts);
  }

  return publishedCount;
};

// ============================================================================
// 5. Post Retrieval & Filtering
// ============================================================================

export const getPosts = async (options: PostFilterOptions = {}): Promise<PostListResponse> => {
  await checkAndPublishDueScheduledPosts();

  const {
    status = 'all',
    category,
    categorySlug,
    subcategory,
    subcategorySlug,
    categoryId,
    subcategoryId,
    authorId,
    tag,
    search,
    page = 1,
    limit = 20,
    sortBy = 'created_at',
    sortOrder = 'desc',
    onlyPublished = false,
  } = options;

  let allPosts: PostRecord[] = [];

  // Determine effective status filter
  const effectiveStatus = onlyPublished ? 'published' : status;

  // Attempt database fetch if Supabase configured
  if (shouldUseSupabase()) {
    try {
      let query = supabase
        .from('posts')
        .select('*, author:profiles(id, full_name, email, avatar_url)', { count: 'exact' });

      if (effectiveStatus !== 'all') {
        if (effectiveStatus === 'trashed') {
          query = query.not('deleted_at', 'is', null);
        } else {
          query = query.eq('status', effectiveStatus).is('deleted_at', null);
        }
      } else {
        query = query.is('deleted_at', null);
      }

      if (onlyPublished) {
        query = query.lte('published_at', new Date().toISOString());
      }

      if (categoryId) query = query.eq('category_id', categoryId);
      if (subcategoryId) query = query.eq('subcategory_id', subcategoryId);
      if (category) query = query.eq('category', category);
      if (subcategory) query = query.eq('subcategory', subcategory);
      if (authorId) query = query.eq('author_id', authorId);
      if (tag) query = query.contains('tags', [tag]);
      if (search) {
        query = query.or(`title.ilike.%${search}%,slug.ilike.%${search}%,excerpt.ilike.%${search}%`);
      }

      query = query.order(sortBy, { ascending: sortOrder === 'asc' });
      const from = (page - 1) * limit;
      const to = from + limit - 1;
      query = query.range(from, to);

      const response = await withTimeout(query);
      const { data, count, error } = response as any;

      if (!error && data) {
        const posts: PostRecord[] = data.map((item: any) => ({
          ...item,
          author: item.author
            ? {
                id: item.author.id,
                fullName: item.author.full_name,
                email: item.author.email,
                avatarUrl: item.author.avatar_url,
              }
            : undefined,
        }));

        return {
          posts,
          total: count ?? posts.length,
          page,
          limit,
          totalPages: Math.ceil((count ?? posts.length) / limit) || 1,
        };
      }
    } catch {
      // Fallback to local
    }
  }

  // Local fallback
  allPosts = getLocalPosts();
  const now = new Date();

  // Apply filters
  let filtered = allPosts.filter((post) => {
    if (onlyPublished) {
      if (post.status !== 'published' || post.deleted_at) return false;
      if (post.published_at && new Date(post.published_at) > now) return false;
    } else if (effectiveStatus !== 'all') {
      if (effectiveStatus === 'trashed') {
        if (!post.deleted_at && post.status !== 'trashed') return false;
      } else {
        if (post.deleted_at || post.status !== effectiveStatus) return false;
      }
    } else {
      if (post.deleted_at || post.status === 'trashed') return false;
    }

    if (categoryId && post.category_id !== categoryId) return false;
    if (subcategoryId && post.subcategory_id !== subcategoryId) return false;

    if (category) {
      const matchCat = post.category.toLowerCase() === category.toLowerCase();
      if (!matchCat) return false;
    }

    if (categorySlug) {
      const matchSlug =
        post.category.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '') ===
          categorySlug.toLowerCase() ||
        (categorySlug === 'dsa-algorithms' && post.category.toLowerCase().includes('data structure')) ||
        (categorySlug === 'programming-languages' && post.category.toLowerCase().includes('java'));
      if (!matchSlug) return false;
    }

    if (subcategory) {
      const matchSub = post.subcategory && post.subcategory.toLowerCase() === subcategory.toLowerCase();
      if (!matchSub) return false;
    }

    if (subcategorySlug) {
      const matchSubSlug =
        post.subcategory?.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '') ===
          subcategorySlug.toLowerCase() ||
        (subcategorySlug === 'searching' && (post.subcategory?.toLowerCase().includes('search') || post.title.toLowerCase().includes('binary search'))) ||
        (subcategorySlug === 'binary-search' && post.title.toLowerCase().includes('binary search'));
      if (!matchSubSlug) return false;
    }

    if (authorId && post.author_id !== authorId) return false;
    if (tag && !post.tags.map((t) => t.toLowerCase()).includes(tag.toLowerCase())) return false;

    if (search) {
      const q = search.toLowerCase();
      const matchTitle = post.title.toLowerCase().includes(q);
      const matchSlug = post.slug.toLowerCase().includes(q);
      const matchExcerpt = (post.excerpt || '').toLowerCase().includes(q);
      const matchTags = post.tags.some((t) => t.toLowerCase().includes(q));
      const matchCat = post.category.toLowerCase().includes(q);
      const matchSub = (post.subcategory || '').toLowerCase().includes(q);
      if (!matchTitle && !matchSlug && !matchExcerpt && !matchTags && !matchCat && !matchSub) return false;
    }

    return true;
  });

  // Sorting
  filtered.sort((a, b) => {
    let aVal = a[sortBy] || '';
    let bVal = b[sortBy] || '';
    if (sortBy === 'view_count') {
      return sortOrder === 'asc' ? a.view_count - b.view_count : b.view_count - a.view_count;
    }
    if (aVal < bVal) return sortOrder === 'asc' ? -1 : 1;
    if (aVal > bVal) return sortOrder === 'asc' ? 1 : -1;
    return 0;
  });

  const total = filtered.length;
  const from = (page - 1) * limit;
  const paginated = filtered.slice(from, from + limit);

  return {
    posts: paginated,
    total,
    page,
    limit,
    totalPages: Math.ceil(total / limit) || 1,
  };
};

/**
 * Public Learning Hub: Fetch strictly published articles.
 */
export const getPublicPublishedPosts = async (
  options: Omit<PostFilterOptions, 'onlyPublished' | 'status'> = {}
): Promise<PostListResponse> => {
  return getPosts({
    ...options,
    onlyPublished: true,
    status: 'published',
  });
};

/**
 * Public Learning Hub: Popular articles based on genuine database view counts.
 */
export const getPopularPosts = async (limit: number = 6): Promise<PostRecord[]> => {
  const response = await getPublicPublishedPosts({
    sortBy: 'view_count',
    sortOrder: 'desc',
    limit,
  });
  return response.posts;
};

/**
 * Public Learning Hub: Latest articles sorted by publication timestamp.
 */
export const getLatestPosts = async (limit: number = 6): Promise<PostRecord[]> => {
  const response = await getPublicPublishedPosts({
    sortBy: 'published_at',
    sortOrder: 'desc',
    limit,
  });
  return response.posts;
};

/**
 * Public Learning Hub: Recently updated published articles.
 */
export const getRecentlyUpdatedPosts = async (limit: number = 6): Promise<PostRecord[]> => {
  const response = await getPublicPublishedPosts({
    sortBy: 'updated_at',
    sortOrder: 'desc',
    limit,
  });
  return response.posts;
};

/**
 * Public Learning Hub: Related articles for reader recommendation.
 */
export const getRelatedPosts = async (
  currentPostId: string,
  category: string,
  _tags: string[] = [],
  limit: number = 3
): Promise<PostRecord[]> => {
  const response = await getPublicPublishedPosts({
    category,
    limit: 10,
  });
  return response.posts.filter((p) => p.id !== currentPostId).slice(0, limit);
};

/**
 * Public Learning Hub: Distinct tags from published posts with counts.
 */
export const getAllPublishedTags = async (): Promise<{ tag: string; count: number }[]> => {
  const response = await getPublicPublishedPosts({ limit: 100 });
  const tagCounts: Record<string, number> = {};

  response.posts.forEach((post) => {
    post.tags.forEach((t) => {
      const normalized = t.trim();
      if (normalized) {
        tagCounts[normalized] = (tagCounts[normalized] || 0) + 1;
      }
    });
  });

  return Object.entries(tagCounts)
    .map(([tag, count]) => ({ tag, count }))
    .sort((a, b) => b.count - a.count);
};

export const getPostById = async (id: string): Promise<PostRecord | null> => {
  if (shouldUseSupabase()) {
    try {
      const response = await withTimeout(
        supabase
          .from('posts')
          .select('*, author:profiles(id, full_name, email, avatar_url)')
          .eq('id', id)
          .single()
      );
      const { data, error } = response as any;
      if (!error && data) {
        return {
          ...data,
          author: data.author
            ? {
                id: data.author.id,
                fullName: data.author.full_name,
                email: data.author.email,
                avatarUrl: data.author.avatar_url,
              }
            : undefined,
        };
      }
    } catch {
      // fallback
    }
  }

  const local = getLocalPosts();
  return local.find((p) => p.id === id) || null;
};

export const getPostBySlug = async (
  slug: string,
  previewAllowed: boolean = false
): Promise<PostRecord | null> => {
  await checkAndPublishDueScheduledPosts();

  if (shouldUseSupabase()) {
    try {
      let query = supabase
        .from('posts')
        .select('*, author:profiles(id, full_name, email, avatar_url)')
        .eq('slug', slug)
        .is('deleted_at', null);

      if (!previewAllowed) {
        query = query.eq('status', 'published');
      }

      const response = await withTimeout(query.maybeSingle());
      const { data, error } = response as any;
      if (!error && data) {
        // Increment view count asynchronously
        incrementViewCount(data.id);
        return {
          ...data,
          author: data.author
            ? {
                id: data.author.id,
                fullName: data.author.full_name,
                email: data.author.email,
                avatarUrl: data.author.avatar_url,
              }
            : undefined,
        };
      }
    } catch {
      // fallback
    }
  }

  const local = getLocalPosts();
  const match = local.find(
    (p) => p.slug === slug && !p.deleted_at && (previewAllowed || p.status === 'published')
  );

  if (match) {
    incrementViewCount(match.id);
  }

  return match || null;
};

export const incrementViewCount = async (id: string): Promise<void> => {
  if (shouldUseSupabase()) {
    try {
      await Promise.resolve(supabase.rpc('increment_post_view_count', { post_id: id })).catch(() => {
        // direct update fallback
        supabase
          .from('posts')
          .update({ view_count: 1 })
          .eq('id', id);
      });
    } catch {
      // no-op
    }
  }

  // Update local
  const posts = getLocalPosts();
  const post = posts.find((p) => p.id === id);
  if (post) {
    post.view_count = (post.view_count || 0) + 1;
    saveLocalPosts(posts);
  }
};

// ============================================================================
// 6. Post CRUD & Publishing Operations
// ============================================================================

export const createPost = async (
  postData: Partial<PostRecord>,
  authorId: string,
  authorProfile?: { fullName: string | null; email: string }
): Promise<PostRecord> => {
  const now = new Date().toISOString();
  const title = postData.title?.trim() || 'Untitled Post';
  const slug = postData.slug?.trim() || (await generateUniqueSlug(title));
  const newId = postData.id || `post-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`;

  const newPost: PostRecord = {
    id: newId,
    author_id: authorId,
    title,
    slug,
    content_html: postData.content_html || '',
    excerpt: postData.excerpt || '',
    category: postData.category || 'Data Structures & Algorithms',
    subcategory: postData.subcategory || '',
    tags: postData.tags || [],
    featured_image_url: postData.featured_image_url || null,
    featured_image_alt: postData.featured_image_alt || null,
    featured_image_caption: postData.featured_image_caption || null,
    status: postData.status || 'draft',
    editor_type: postData.editor_type || 'html',
    form_data: postData.form_data || null,
    seo_title: postData.seo_title || null,
    seo_description: postData.seo_description || null,
    seo_canonical_url: postData.seo_canonical_url || null,
    og_image_url: postData.og_image_url || null,
    published_at: postData.published_at || null,
    scheduled_at: postData.scheduled_at || null,
    rejection_reason: null,
    approved_by: postData.approved_by || null,
    approved_at: postData.approved_at || null,
    view_count: 0,
    created_at: now,
    updated_at: now,
    deleted_at: null,
    author: {
      id: authorId,
      fullName: authorProfile?.fullName || 'Author',
      email: authorProfile?.email || 'author@example.com',
    },
  };

  // Attempt database save
  if (shouldUseSupabase()) {
    try {
      const { author, ...dbPayload } = newPost;
      const response = await withTimeout(
        supabase.from('posts').insert(dbPayload).select().single()
      );
      const { data, error } = response as any;
      if (!error && data) {
        newPost.id = data.id;
      }
    } catch {
      // fallback
    }
  }

  // Save to local cache
  const posts = getLocalPosts();
  posts.unshift(newPost);
  saveLocalPosts(posts);

  // Initial revision (Revision #1)
  const initialRevision: PostRevision = {
    id: `rev-${Date.now()}-1`,
    post_id: newPost.id,
    author_id: authorId,
    revision_number: 1,
    title: newPost.title,
    content_html: newPost.content_html,
    summary: 'Initial article creation',
    created_at: now,
  };
  saveLocalRevision(initialRevision);

  if (shouldUseSupabase()) {
    try {
      await supabase.from('post_revisions').insert(initialRevision);
    } catch {}
  }

  // Activity Log
  const log: ArticleActivityLog = {
    id: `log-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`,
    post_id: newPost.id,
    user_id: authorId,
    action: 'created',
    notes: `Article created with status "${newPost.status}"`,
    created_at: now,
    user_email: authorProfile?.email,
  };
  saveLocalActivityLog(log);

  if (shouldUseSupabase()) {
    try {
      await supabase.from('article_activity_logs').insert(log);
    } catch {}
  }

  return newPost;
};

export const updatePost = async (
  id: string,
  updates: Partial<PostRecord>,
  summary?: string,
  userEmail?: string
): Promise<PostRecord> => {
  const now = new Date().toISOString();
  const existing = await getPostById(id);
  if (!existing) {
    throw new Error(`Post with id "${id}" not found.`);
  }

  // Safeguard: Ensure posts.status cannot be set to 'approved' (constraint consistency)
  if ((updates as any).status === 'approved') {
    throw new Error(
      "Database constraint violation: 'approved' is not a valid posts.status. Use review_status = 'approved' instead."
    );
  }

  // Safeguard: Prevent rejected or changes_requested posts from publishing or scheduling without explicit approval
  if (updates.status === 'published' || updates.status === 'scheduled') {
    const isDisallowed =
      existing.status === 'rejected' ||
      existing.status === 'changes_requested' ||
      existing.review_status === 'rejected' ||
      existing.review_status === 'changes_requested';
    const isExplicitlyApproving = updates.review_status === 'approved';

    if (isDisallowed && !isExplicitlyApproving) {
      throw new Error(
        'Cannot publish or schedule an article that is rejected or has changes requested without explicit editorial approval.'
      );
    }
  }

  const updated: PostRecord = {
    ...existing,
    ...updates,
    updated_at: now,
  };

  // Check if content or title changed -> Record revision
  const contentChanged =
    updates.content_html !== undefined && updates.content_html !== existing.content_html;
  const titleChanged = updates.title !== undefined && updates.title !== existing.title;

  if (contentChanged || titleChanged) {
    const prevRevisions = getLocalRevisions(id);
    const nextRevNum = (prevRevisions[0]?.revision_number || 1) + 1;
    const newRevision: PostRevision = {
      id: `rev-${Date.now()}-${nextRevNum}`,
      post_id: id,
      author_id: updated.author_id,
      revision_number: nextRevNum,
      title: updated.title,
      content_html: updated.content_html,
      summary: summary || (titleChanged ? 'Title and content updated' : 'Content updated'),
      created_at: now,
    };
    saveLocalRevision(newRevision);

    if (shouldUseSupabase()) {
      try {
        await supabase.from('post_revisions').insert(newRevision);
      } catch {}
    }
  }

  // Try Supabase update
  if (shouldUseSupabase()) {
    try {
      const { author, ...dbPayload } = updated;
      await withTimeout(supabase.from('posts').update(dbPayload).eq('id', id));
    } catch {
      // fallback
    }
  }

  // Update local cache
  const posts = getLocalPosts();
  const index = posts.findIndex((p) => p.id === id);
  if (index !== -1) {
    posts[index] = updated;
    saveLocalPosts(posts);
  }

  // Log activity
  const log: ArticleActivityLog = {
    id: `log-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`,
    post_id: id,
    user_id: updated.author_id,
    action: 'updated',
    notes: summary || 'Article content and metadata updated',
    created_at: now,
    user_email: userEmail,
  };
  saveLocalActivityLog(log);

  return updated;
};

// ============================================================================
// 7. Workflow Actions (Draft, Submit, Approve, Reject, Schedule, Publish, Trash)
// ============================================================================

export const saveDraft = async (
  postData: Partial<PostRecord>,
  authorId: string,
  authorProfile?: { fullName: string | null; email: string }
): Promise<PostRecord> => {
  if (postData.id) {
    return updatePost(
      postData.id,
      { ...postData, status: 'draft' },
      'Draft saved',
      authorProfile?.email
    );
  }
  return createPost({ ...postData, status: 'draft' }, authorId, authorProfile);
};

export const savePrivate = async (
  postData: Partial<PostRecord>,
  authorId: string,
  authorProfile?: { fullName: string | null; email: string }
): Promise<PostRecord> => {
  if (postData.id) {
    return updatePost(
      postData.id,
      { ...postData, status: 'private' },
      'Saved as private article',
      authorProfile?.email
    );
  }
  return createPost({ ...postData, status: 'private' }, authorId, authorProfile);
};

export const submitForApproval = async (
  id: string,
  authorEmail?: string,
  submissionNotes?: string
): Promise<PostRecord> => {
  const updated = await updatePost(
    id,
    {
      status: 'pending_approval',
      rejection_reason: null, // Clear past rejection notes upon resubmission
    },
    'Submitted for admin review and approval',
    authorEmail
  );

  const log: ArticleActivityLog = {
    id: `log-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`,
    post_id: id,
    user_id: updated.author_id,
    action: 'submitted_for_approval',
    notes: submissionNotes || 'Student submitted article to moderation queue.',
    created_at: new Date().toISOString(),
    user_email: authorEmail,
  };
  saveLocalActivityLog(log);

  return updated;
};

export const approveAndPublish = async (
  id: string,
  adminId: string,
  adminEmail: string,
  publishedAtUtc?: string
): Promise<PostRecord> => {
  const now = new Date().toISOString();
  const pubTime = publishedAtUtc || now;

  const updated = await updatePost(
    id,
    {
      status: 'published',
      review_status: 'approved',
      published_at: pubTime,
      scheduled_at: null,
      approved_by: adminId,
      approved_at: now,
      rejection_reason: null,
    },
    'Approved and published by administrator',
    adminEmail
  );

  const log: ArticleActivityLog = {
    id: `log-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`,
    post_id: id,
    user_id: adminId,
    action: 'published',
    notes: `Article approved and published live by admin (${adminEmail}).`,
    created_at: now,
    user_email: adminEmail,
  };
  saveLocalActivityLog(log);

  return updated;
};

export const approveAndSchedule = async (
  id: string,
  adminId: string,
  adminEmail: string,
  scheduledAtUtc: string
): Promise<PostRecord> => {
  const now = new Date().toISOString();

  const updated = await updatePost(
    id,
    {
      status: 'scheduled',
      review_status: 'approved',
      scheduled_at: scheduledAtUtc,
      approved_by: adminId,
      approved_at: now,
      rejection_reason: null,
    },
    `Approved and scheduled for publication at ${formatIstDisplay(scheduledAtUtc)}`,
    adminEmail
  );

  const log: ArticleActivityLog = {
    id: `log-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`,
    post_id: id,
    user_id: adminId,
    action: 'scheduled',
    notes: `Article approved and scheduled by admin for ${formatIstDisplay(scheduledAtUtc)}.`,
    created_at: now,
    user_email: adminEmail,
  };
  saveLocalActivityLog(log);

  return updated;
};

export const rejectPost = async (
  id: string,
  adminId: string,
  adminEmail: string,
  reason: string
): Promise<PostRecord> => {
  if (!reason.trim()) {
    throw new Error('A rejection reason must be provided to the author.');
  }

  const now = new Date().toISOString();
  const updated = await updatePost(
    id,
    {
      status: 'rejected',
      rejection_reason: reason.trim(),
    },
    `Submission rejected: ${reason}`,
    adminEmail
  );

  const log: ArticleActivityLog = {
    id: `log-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`,
    post_id: id,
    user_id: adminId,
    action: 'rejected',
    notes: `Moderation rejected with reason: ${reason}`,
    created_at: now,
    user_email: adminEmail,
  };
  saveLocalActivityLog(log);

  return updated;
};

export const unpublishPost = async (
  id: string,
  adminEmail?: string
): Promise<PostRecord> => {
  return updatePost(
    id,
    { status: 'draft' },
    'Article unpublished back to draft mode',
    adminEmail
  );
};

export const trashPost = async (
  id: string,
  userEmail?: string
): Promise<PostRecord> => {
  const now = new Date().toISOString();
  const updated = await updatePost(
    id,
    {
      status: 'trashed',
      deleted_at: now,
    },
    'Post moved to trash',
    userEmail
  );

  const log: ArticleActivityLog = {
    id: `log-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`,
    post_id: id,
    action: 'trashed',
    notes: 'Moved to trash.',
    created_at: now,
    user_email: userEmail,
  };
  saveLocalActivityLog(log);

  return updated;
};

export const restorePost = async (
  id: string,
  userEmail?: string
): Promise<PostRecord> => {
  const updated = await updatePost(
    id,
    {
      status: 'draft',
      deleted_at: null,
    },
    'Post restored from trash to draft',
    userEmail
  );

  const log: ArticleActivityLog = {
    id: `log-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`,
    post_id: id,
    action: 'restored',
    notes: 'Restored from trash.',
    created_at: new Date().toISOString(),
    user_email: userEmail,
  };
  saveLocalActivityLog(log);

  return updated;
};

export const deletePostPermanently = async (
  id: string,
  adminEmail?: string
): Promise<void> => {
  if (shouldUseSupabase()) {
    try {
      await supabase.from('posts').delete().eq('id', id);
    } catch {}
  }

  const posts = getLocalPosts().filter((p) => p.id !== id);
  saveLocalPosts(posts);

  const log: ArticleActivityLog = {
    id: `log-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`,
    post_id: id,
    action: 'deleted_permanently',
    notes: 'Permanently deleted article and associated history.',
    created_at: new Date().toISOString(),
    user_email: adminEmail,
  };
  saveLocalActivityLog(log);
};

// ============================================================================
// 8. Revisions & Rollback
// ============================================================================

export const getPostRevisions = async (postId: string): Promise<PostRevision[]> => {
  if (shouldUseSupabase()) {
    try {
      const response = await withTimeout(
        supabase
          .from('post_revisions')
          .select('*')
          .eq('post_id', postId)
          .order('revision_number', { ascending: false })
      );
      const { data, error } = response as any;
      if (!error && data && data.length > 0) {
        return data;
      }
    } catch {}
  }

  return getLocalRevisions(postId);
};

export const restoreRevision = async (
  postId: string,
  revisionId: string,
  userEmail?: string
): Promise<PostRecord> => {
  const revisions = await getPostRevisions(postId);
  const targetRev = revisions.find((r) => r.id === revisionId);
  if (!targetRev) {
    throw new Error(`Revision ${revisionId} not found.`);
  }

  return updatePost(
    postId,
    {
      title: targetRev.title,
      content_html: targetRev.content_html,
    },
    `Restored to Revision #${targetRev.revision_number} (${targetRev.created_at})`,
    userEmail
  );
};

// ============================================================================
// 9. Storage / Image Uploads
// ============================================================================

export const uploadArticleImage = async (
  file: File,
  isPublic: boolean = true,
  authorId?: string
): Promise<string> => {
  if (file.size > 5 * 1024 * 1024) {
    throw new Error('Image size exceeds 5MB limit.');
  }

  const allowedTypes = ['image/jpeg', 'image/png', 'image/webp', 'image/gif', 'image/svg+xml'];
  if (!allowedTypes.includes(file.type)) {
    throw new Error('Unsupported image format. Allowed formats: JPG, PNG, WEBP, GIF, SVG.');
  }

  const bucket = isPublic ? 'article-public' : 'article-drafts';
  const fileExt = file.name.split('.').pop() || 'png';

  // Determine user-scoped folder under articles/
  let effectiveAuthor = authorId;
  if (!effectiveAuthor && shouldUseSupabase()) {
    try {
      const { data } = await supabase.auth.getUser();
      if (data?.user?.id) {
        effectiveAuthor = data.user.id;
      }
    } catch {}
  }

  const folderSegment = effectiveAuthor ? `${effectiveAuthor}/` : '';
  const filePath = `articles/${folderSegment}${Date.now()}-${Math.random().toString(36).substring(2, 8)}.${fileExt}`;

  if (shouldUseSupabase()) {
    try {
      const { error: uploadError } = await supabase.storage.from(bucket).upload(filePath, file, {
        cacheControl: '3600',
        upsert: false,
      });

      if (!uploadError) {
        const { data } = supabase.storage.from(bucket).getPublicUrl(filePath);
        if (data?.publicUrl) {
          return data.publicUrl;
        }
      }
    } catch (err) {
      console.warn('Supabase storage upload failed, falling back to local object reader:', err);
    }
  }

  // Fallback: Read file as Data URL
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result as string);
    reader.onerror = () => reject(new Error('Failed to read image file locally.'));
    reader.readAsDataURL(file);
  });
};
