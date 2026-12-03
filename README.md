# Exploration Lab Website

Website of the Exploration Lab at IIT Kanpur, built with [Astro](https://astro.build) and hosted on GitHub Pages
at [exploration-lab.github.io](https://exploration-lab.github.io).

> 🧑‍🔬 **Want to change content?** Don't edit this repository. Sign in to the CMS at `/cms` instead.

## 🆕 What's New

- **Content moved out of the code.** Every list on the site now loads from a Firebase CMS and its photos from Cloudinary, so this repository holds only code, logos and icons. Research areas share one page (`/research-areas/view`) and the seven areas were refreshed.

## 🚀 Project Structure

```text
/
├── public/
│   └── img/                    logos and icons only
├── src/
│   ├── components/             navbar, footer, page head
│   ├── data/                   placeholders.ts, gallery-sections.ts
│   ├── lib/                    Firestore access, Markdown renderer, image compression
│   └── pages/                  one .astro file per route
│       ├── cms.astro           the admin CMS
│       ├── explorers.astro     people, with the Graduate Researchers and Alumni dropdowns
│       └── research-areas/
│           └── view.astro      renders every research area
├── firestore.rules             Firestore security rules
└── package.json
```

Each page ships with two placeholder entries per list (`src/data/placeholders.ts`) and replaces them in the browser with the real content from Firestore (`src/lib/firebase-public.ts`).

The CMS works with a Google sign-in. The two root admins are set in `src/lib/firebase.ts` and add other admins in the CMS "Admins" tab. Every tab has a **Bulk JSON Upload** box (tick *Replace all existing items* to overwrite a list). Images are uploaded to Cloudinary (settings in `image-host-config.json`); Firestore stores only their links.

`firestore.rules` must be published in the Firebase console (Firestore Database, then Rules). `security_spec.md` describes what the rules allow.

## 🧞 Commands

All commands are run from the root of the project, from a terminal:

| Command           | Action                                        |
| :---------------- | :-------------------------------------------- |
| `npm install`     | Installs dependencies                         |
| `npm run dev`     | Starts local dev server at `localhost:3000`   |
| `npm run build`   | Builds your production site to `./dist/`      |
| `npm run preview` | Previews your build locally, before deploying |

## 🌐 Deployment

Pushing to `main` runs `.github/workflows/deploy.yml`, which builds the site and publishes it to GitHub Pages.

## 👀 Want to learn more?

Feel free to check the [Astro documentation](https://docs.astro.build).
