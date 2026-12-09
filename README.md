# Exploration Lab Website

Website of the [Exploration Lab](https://exploration-lab.github.io), Department of Computer Science and Engineering, IIT Kanpur. Built with [Astro](https://astro.build) and hosted on GitHub Pages.

> **To change content, don't edit this repository.** Sign in to the CMS at `/cms` instead.

## How it works

- **The repository holds code only**, plus logos and icons. Everything else (research areas, publications, people, collaborations, news, courses, openings, gallery, About page) lives in a Firebase CMS (Firestore).
- **Photos are on Cloudinary.** Firestore stores only their links, and pages ask Cloudinary for the size the screen needs.
- **Pages fill themselves in the browser.** Each page ships with a placeholder entry per list and swaps in the real content from Firestore. The last copy is kept in the visitor's browser for five minutes (`src/lib/content-cache.ts`), so pages open instantly and still work if Firestore is unreachable.
- **No server and no paid plan.** It runs on the Firebase free (Spark) plan and a free Cloudinary account.

## Editing content (the CMS)

1. Open `/cms` and sign in with Google. Only admins can edit.
2. Pick a tab (Research Areas, Publications, Explorers, Collaborators, Projects & Funding, News, Courses, Openings, Gallery, About Slides, Research Framework), then add, edit, reorder or delete items.
3. For many items at once, use **Bulk JSON Upload** on the tab. Tick *Replace all existing items in this section* to overwrite the list instead of merging.
4. New News, Gallery and Openings items start at the top of their list.

Two root admins are set in `src/lib/firebase.ts`. They add other admins in the **Admins** tab.

Notes on a few pages:
- **Openings:** PhD, MS, MTech and BTech are written in `src/pages/openings.astro`. Jobs added in the CMS appear in the *Current Openings* dropdown when their status is *Open* or *Closing soon*.
- **News:** a headline (up to 140 characters), an optional short summary (up to 200) and a category (Publication, Events, Awards, Talks).
- **Collaborations:** the Collaborators tab (industry and academia) and the Projects & Funding tab (industrial projects and funding).

## Project structure

```text
.
├── public/img/            logos and icons
├── src/
│   ├── components/        navbar, footer, page head
│   ├── data/              placeholder entries, gallery sections
│   ├── lib/               Firestore access and cache, renderers, lightbox, image links, upload compression
│   ├── pages/             one .astro file per route (cms.astro is the admin CMS)
│   └── scss/              design tokens and global styles
├── firestore.rules        Firestore security rules
├── image-host-config.json Cloudinary settings
└── .github/workflows/     deploy to GitHub Pages
```

## Development

```sh
npm install
npm run dev      # local server at http://localhost:3000
npm run build    # production build in ./dist
npm run preview  # preview the build
```

## Deployment

Pushing to `main` runs `.github/workflows/deploy.yml`, which builds the site and publishes it to GitHub Pages.

Site content is separate from the code: CMS edits show up on the live site without a deploy.

## Security

- `firestore.rules` is the source of truth. Anyone can read the public collections. Only verified admins can write, and every write is checked for allowed fields, types, lengths and a server timestamp.
- Only the two root admins can manage the admin list.
- After changing `firestore.rules`, publish it in the Firebase console (Firestore Database, then Rules).
- Image uploads go from the browser to Cloudinary with an unsigned upload preset (`image-host-config.json`). Keep that preset limited to image formats and one folder.

## License

See [LICENSE](LICENSE).
