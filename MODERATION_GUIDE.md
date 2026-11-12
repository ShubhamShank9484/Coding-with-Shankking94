# Advanced Admin Moderation & Content Review Guide (Module 9)
**Coding with Shankking94 – Full-Stack Coding Knowledge & AI Learning Platform**

---

## 1. Overview & Architecture

Module 9 upgrades the platform's editorial workflow into an enterprise-grade, 100% free-tier **Admin Moderation & Content Review System**. It provides a rigorous quality-assurance barrier between student-submitted articles and public publication.

```mermaid
stateDiagram-v2
    [*] --> Draft : Student Draft
    Draft --> Pending : Student Submits Article
    Pending --> InReview : Admin Starts Review
    InReview --> Approved : Admin Approves (Meets Standards)
    InReview --> ChangesRequested : Admin Requests Changes
    InReview --> Rejected : Admin Rejects (Policy Violation)
    
    ChangesRequested --> Draft : Student Edits in Form/HTML Editor
    Draft --> Pending : Student Resubmits (New Revision Snapshot)
    
    Approved --> Published : Admin Publishes Now (Module 6)
    Approved --> Scheduled : Admin Schedules for Future (Module 6)
    Published --> [*]
```

---

## 2. Moderation Workflow & State Transitions

### Review States (`review_status` on `posts` and `post_reviews`)
1. **`pending`**: Initial submission state. The article appears in the Admin Moderation Queue and the Student Submissions Dashboard.
2. **`in_review`**: An administrator has claimed or opened the article for evaluation.
3. **`changes_requested`**: The reviewer has requested specific adjustments. The article becomes unlocked for editing by its student author.
4. **`approved`**: The article has passed editorial review. It remains unpublished until an administrator chooses to publish it immediately or schedule it for a future timestamp.
5. **`rejected`**: The article does not meet quality or policy standards. A mandatory rejection reason is recorded and displayed to the student. Historical revisions and audit logs are never deleted.

### Publication States Integration (Module 6)
- **`pending_approval`**: Post is locked from student deletion, awaiting admin review.
- **`changes_requested`**: Post is editable by author to address feedback.
- **`rejected`**: Preserved for audit trail; author can review feedback and resubmit if permitted.
- **`scheduled`**: Approved post scheduled for automated publishing at an IST timestamp.
- **`published`**: Live in the Learning Hub with online/inline compiler execution.

---

## 3. Section-Based Review Comments

Administrators and students can collaborate using section-anchored comments:
- **Anchors**: General Feedback, Introduction & Title, Theory & Explanation, Source Code & Syntax, Indentation & Formatting, Time & Space Complexity, Diagrams & Images, Conclusion & Summary.
- **Internal Admin Notes**: Checkbox `Internal Admin-only Note` sets `is_admin_private = true`. Protected at both database RLS and service levels — never exposed to students.
- **Student Replies**: Students can respond to feedback comments on their submissions to clarify questions or report corrections.
- **Resolution Status**: Comments can be toggled as Resolved or Unresolved.

---

## 4. 16-Point Educational Quality Checklist

The review suite enforces 16 educational standards across 4 dimensions:

| Category | Standard Key | Description |
|---|---|---|
| **Article Structure** | `article_title` | Clear and meaningful technical title |
| | `article_intro` | Comprehensive introduction and real-world context |
| | `article_taxonomy` | Accurate category & subcategory classification |
| | `article_explanation` | Step-by-step educational breakdown |
| | `article_headings` | Proper semantic heading hierarchy (H2, H3) |
| | `article_conclusion` | Summary of takeaways and practice advice |
| **Code Quality** | `code_language` | Programming language explicitly declared in code block |
| | `code_formatting` | Clean syntax and proper formatting |
| | `code_indentation` | Indentation and line breaks preserved |
| | `code_explanation` | Line-by-line explanation of algorithmic steps |
| | `code_complexity` | Time and Space complexity specified |
| **Media & Layout** | `image_cover` | High quality featured image URL |
| | `image_alt_text` | Descriptive alt text for accessibility |
| | `image_responsive` | Responsive image formatting across all viewports |
| **Content Safety** | `safety_no_scripts` | Zero executable `<script>` tags or malicious attributes |
| | `safety_no_spam` | No affiliate spam or unauthorized external links |

---

## 5. LCS Revision Comparison Engine

Implemented in `src/utils/diffUtils.ts`:
- **Algorithm**: Longest Common Subsequence (LCS) matrix computation with backtracking.
- **Capabilities**:
  - Unified line-by-line diff.
  - Side-by-side split comparison.
  - Raw HTML source diff vs clean text diff.
  - Metrics: Additions (`+`), deletions (`-`), and unchanged line counters.
  - Code preservation: Exact indentation, tabs, and line breaks preserved.
  - Non-destructive version restoration: Restoring an older revision creates a new revision record (`Revision #N+1`), maintaining a complete immutable audit trail.

---

## 6. Public Article Reporting Subsystem

- **Placement**: "Report" action button on public article pages (`/learn/:slug`).
- **Authentication**: Requires authenticated account; guests are prompted to sign in.
- **Reasons**:
  - Incorrect Information (`incorrect_info`)
  - Broken or Buggy Code (`broken_code`)
  - Broken Images or Links (`broken_links`)
  - Spam or Promotional Content (`spam`)
  - Copyright or Plagiarism (`copyright`)
  - Inappropriate Content (`inappropriate`)
  - Other Issue (`other`)
- **Duplicate Prevention**: A unique database index (`idx_article_reports_active_user_post`) prevents multiple active reports on the same article by the same user.
- **Admin Review Queue**: Dedicated tab at `/admin/moderation?tab=reported` allowing moderators to investigate, dismiss, or resolve reports with notes.

---

## 7. Database Migrations & Security (RLS)

All Module 9 structures are defined in:
`supabase/migrations/20261107000007_create_advanced_moderation.sql`

### Manual Execution in Supabase SQL Editor
To apply this migration in your Supabase project:
1. Open your Supabase Dashboard: `https://supabase.com/dashboard`
2. Select your project: `Coding with Shankking94`
3. Navigate to **SQL Editor** -> **New Query**
4. Copy the entire contents of `supabase/migrations/20261107000007_create_advanced_moderation.sql`
5. Click **Run**
6. Verify that the following tables now exist with RLS enabled:
   - `public.post_reviews`
   - `public.post_review_comments`
   - `public.post_review_checklist`
   - `public.article_reports`
   - `public.in_app_notifications`
