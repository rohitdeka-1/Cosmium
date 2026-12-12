# Cosmium frontend

The homepage is a vanilla JavaScript journey served by Vite. The workspace, accounts and pricing use React and TypeScript. Run these commands from the client directory with Node 22.12 or newer:

```bash
npm install
npm run dev
```

Open the local URL printed by Vite. The landing page runs without the API. Start the backend on port 8080 for account, pricing and workspace actions. The animated version loads pinned modules from jsDelivr and fonts from Google Fonts. Reduced motion, unavailable WebGL 2 or a failed module download selects the stacked layout.

## Editing the journey

- Edit the six sections in `index.html` (home, learn, run, guide, practice, start). Keep their IDs and order. The editor particles sample the text inside `code`.
- Change the palette at the top of `styles.css`. Edit shader colors and particle positions in `space.js`.
- Adjust the scene boundaries and navigation positions in `main.js` (`edges` and `stops`). Keep the morph windows in `space.js` aligned with these percentages.

## Where to find things

- `src/App.tsx` keeps track of the current user, project and page. It connects the screens to the backend.
- `src/components/` contains the individual screens and workspace pieces, such as the file explorer, lesson panel and help drawer.
- `src/ProjectWalkthrough.tsx` and `src/StepGuide.tsx` show the project introduction and detailed lesson guidance.
- `src/CodeEditor.tsx` is the editable code area and line numbers.
- `src/hooks/useWorkspaceFiles.ts` loads files, tracks edits and saves them to the backend.
- `src/api.ts` contains the shared API request and streaming helpers, plus the data types used by the screens.
- `src/styles/` groups the styles by screen and feature. The styles are imported in order in `src/main.tsx`.

For a production build, run `npm run build`. Vite forwards `/api` requests to the local backend during development.
