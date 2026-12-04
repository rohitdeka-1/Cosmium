# Cosmium frontend

This is the React + TypeScript frontend. To run it locally, start the backend on port 8080, then run:

```bash
npm install
npm run dev
```

## Where to find things

- `src/App.tsx` keeps track of the current user, project and page. It connects the screens to the backend.
- `src/components/` contains the individual screens and workspace pieces, such as the file explorer, lesson panel and help drawer.
- `src/ProjectWalkthrough.tsx` and `src/StepGuide.tsx` show the project introduction and detailed lesson guidance.
- `src/CodeEditor.tsx` is the editable code area and line numbers.
- `src/hooks/useWorkspaceFiles.ts` loads files, tracks edits and saves them to the backend.
- `src/api.ts` contains the shared API request and streaming helpers, plus the data types used by the screens.
- `src/styles/` groups the styles by screen and feature. The styles are imported in order in `src/main.tsx`.

For a production build, run `npm run build`. Vite forwards `/api` requests to the local backend during development.
