# Frontend Best Practices

Applies to `frontend/` (React 19, Vite, ESM, Redux Toolkit, React Router 7, Axios, Tailwind CSS, CoreUI/Bootstrap).

## Component & State Design

- **Small, Focused Components**: Split large pages into smaller presentational and container components. Keep JSX readable by extracting complex conditional blocks or list items.
- **Hooks Rules**: Follow `eslint-plugin-react-hooks` strictly—never call hooks conditionally, and keep `useEffect` dependency arrays accurate and minimal.
- **State Placement**:
  - Use local component state (`useState`) for ephemeral UI state (modals, form inputs, toggles).
  - Use Redux Toolkit slices for shared application state (auth, permissions, cached entities).
- **Side Effects & Cleanup**: Clean up subscriptions, timers, and Socket.IO listeners in `useEffect` return callbacks to prevent memory leaks.

## Conventions

- **Module format**: Use ES Modules (`import` / `export`) consistently with `"type": "module"` in `frontend/package.json`.
- **API Calls**: Reuse existing Axios instances/interceptors rather than creating ad-hoc fetch/axios configurations with duplicated base URLs or auth headers. Always handle loading and error states in the UI.
- **ESLint & Fast Refresh**: Follow `frontend/eslint.config.js` (`no-unused-vars`, `react-refresh/only-export-components`). Avoid mixing non-component exports with component files when avoidable.
- **Verification**: Run `npm run lint` and `npm run build` in `frontend/` after edits.
