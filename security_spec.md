# Exploration Lab CMS — Security Specification

## 1. Data Invariants
1. Public visitors may read (`get`, `list`) `researchAreas`, `publications`, `people`, `news`, `courses`, `openings`, `gallery`, `heroSlides`, `aboutSlides`, and `siteAssets` so the public website works without sign-in.
2. Verified admins (`request.auth != null && request.auth.token.email_verified == true` and either listed in `/admins/{id}` or case-insensitively matching primary bootstrapped admin emails `exploration.lab.ai@gmail.com` / `mrinaldevnathiitk@gmail.com`) may create, update, or delete any CMS content collection document (`researchAreas`, `publications`, `people`, `news`, `courses`, `openings`, `gallery`, `heroSlides`, `aboutSlides`, `siteAssets`).
3. Document IDs must match `^[a-zA-Z0-9_\-]+$` with length <= 128.
4. All writes enforce exact key allowlists (`hasOnly`), field types, string `.size()` bounds (including `courses` syllabus fields `credits`, `semester`, `instructor`, `level`, `prerequisites`, `description`, `topics`, `evaluation`, `link`), enum checks (`people.role`, `gallery.section`, `admins.role`), and server-verified timestamps (`updatedAt == request.time`, `createdAt == request.time`).
5. `/admins/{adminId}` (keyed deterministically from normalized email) is listable, creatable, and deletable ONLY by primary bootstrapped admins (`exploration.lab.ai@gmail.com`, `mrinaldevnathiitk@gmail.com`); non-primary admins can read only their own `/admins/{selfEmailId}` document and can never list, add, modify, or remove admins.

## 2. Image Hosting (Cloudinary, not Firebase Storage)
1. CMS image uploads go straight from the browser to a Cloudinary free-plan account using an **unsigned upload preset** named in `image-host-config.json`. No Firebase Storage or Blaze plan is used.
2. Only signed-in CMS administrators see a working Upload button, but Cloudinary itself does not know about Firebase sign-in: anyone who learns the cloud name and preset name could upload to that account. Mitigate by restricting the preset (allowed formats jpg/png/webp, fixed folder) and watching the free-plan usage.
3. Images are served publicly from `res.cloudinary.com`; the CMS stores only the resulting https link in Firestore.

## 3. Adversarial Payloads Blocked ("Dirty Dozen")
1. Unauthenticated `create` on `/publications/pub1` -> `PERMISSION_DENIED`.
2. Signed-in non-admin `create` on `/news/n1` -> `PERMISSION_DENIED`.
3. Signed-in admin with `email_verified: false` spoofing email -> `PERMISSION_DENIED`.
4. Shadow field injection (`extraAdminFlag: true`) on `/researchAreas/a1` -> `PERMISSION_DENIED` via `hasOnly`.
5. Oversized `bibtex` (> 4000 chars) on `/publications/p1` -> `PERMISSION_DENIED`.
6. Invalid `role: "superadmin"` on `/people/per1` -> `PERMISSION_DENIED` via enum check.
7. Invalid document ID containing spaces or slashes on `/news/bad id` -> `PERMISSION_DENIED` via `isValidId`.
8. Client-forged `updatedAt` timestamp != `request.time` -> `PERMISSION_DENIED`.
9. Non-admin reading `/admins` -> `PERMISSION_DENIED`.
10. Self-promotion creating `/admins/{selfUid}` by non-admin -> `PERMISSION_DENIED`.
11. Unauthenticated `delete` on `/people/p1` -> `PERMISSION_DENIED`.
12. Wrong type (`order: "first"`) on `/researchAreas/a1` -> `PERMISSION_DENIED`.
