# Implementation plan

- [x] Inspect the repository and both supplied Figma nodes. **Accept:** current code and design authority are documented.
- [x] Define the MVP journey, state model, persistence, and boundaries. **Accept:** `PRODUCT_SPEC.md` resolves incomplete product behavior.
- [x] Configure validation, CORS, environment, Swagger auth, and Prisma lifecycle. **Accept:** malformed input is rejected and local web origin works.
- [x] Implement registration, login, JWT identity, and `/auth/me`. **Accept:** hashes never leave the API and protected routes reject anonymous requests.
- [x] Centralize session transitions and accurate remaining-time calculation. **Accept:** valid transitions work and invalid transitions return conflict.
- [x] Implement owned session create/list/get/start/pause/resume/finish endpoints. **Accept:** one user cannot read or mutate another user's session.
- [x] Add the Prisma timer fields and migration. **Accept:** running and paused sessions reconstruct after process or browser restart.
- [x] Add backend unit and end-to-end behavior checks. **Accept:** auth, duplication, ownership, lifecycle, and completion are covered.
- [x] Create the React/Vite application and shared design tokens. **Accept:** production build works and visual language matches the supplied account screen.
- [x] Implement register/login and connect the real API. **Accept:** a new user reaches the timer and a returning user can log in.
- [x] Implement idle, running, paused, and finished timer states. **Accept:** countdown uses timestamps and lifecycle actions persist.
- [x] Implement responsive session history and all loading/error/empty/disabled states. **Accept:** desktop and mobile remain usable.
- [x] Replace scaffold documentation and provide `.env.example`. **Accept:** a fresh developer can run API, database, web, Swagger, and tests.
- [x] Run backend and frontend lint, tests, type checks, and production builds; visually review key screens. **Accept:** all gates pass and the core journey works end to end.
