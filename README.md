# From Batch 107 — IELTS Heaven

A local first IELTS teaching workspace built with React, TypeScript and Vite.

## Run it

```bash
npm install
npm run dev
```

Open the local address printed by Vite (usually `http://localhost:5173`). To create a production build, run `npm run build`; preview it with `npm run preview`.

## Included

- Responsive home page, client side routes, navigation drawer, keyboard searchable page index (`Ctrl+K`), theme toggle and classroom text scaling.
- Browser fullscreen focus mode with an in-page exit control.
- Smart Board canvas with pen, pencil, highlighter, eraser, selectable shapes and text, image insertion, zoom/pan, touch pinch/pan, layers, slides, templates and autosave.
- Saved board management in IndexedDB, JSON backup/import, PNG export for the current slide, and print-to-PDF for all slides.
- Resizable split teaching view, ratio presets, board focus, timer, page bookmarks and private local teacher notes.
- IELTS skill routes are intentionally empty and ready for lesson content.

## Storage and export

Board files use this browser profile's IndexedDB. Bookmarks, theme, text scale, split preference, recently opened boards and teacher notes use local browser storage. Nothing synchronizes to another device; export JSON backups to transfer or protect boards. Clearing browser data can remove locally saved work.

PNG exports the selected slide. PDF opens a print-ready copy of all slides; choose “Save as PDF” in the browser's print dialog. PDF export requires pop-ups to be allowed.

## Checks

`npm run build` runs the TypeScript check and production bundler. For a quick manual workflow, start the dev server and open the menu, expand Notes, use `Ctrl+K` to search, change themes, open a board beside a page, draw and add a slide, then refresh and reopen the board from Smart Board → Saved boards.

Touch behavior is implemented with Pointer Events, but should also be checked on the target classroom touchscreen or Smart TV browser.
