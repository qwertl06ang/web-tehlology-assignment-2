# Assignment 2 — Web Application Architecture with Express 5

## Identity & Variant

- **Student:** Aliakbar Adilzhan
- **Student ID:** `254165`
- **Group:** `SE-2521`
- **Variant:** `14` — **Clinic Appointments**
- **Main Resource:** `Doctor` (`/doctors`, `/api/doctors`, persisted in `data/doctors.json`)
- **A1 Calculator Feature:** Adult BMI & Healthy Weight Range Calculator (`/calculator`, `/api/calculate`, `lib/calculator.js`)
- **Branch / Tag:** `a2` / `a2-final`

## Dependencies

- **Runtime dependencies (`dependencies`):** only `express` (5.x) and `ejs`, as required by R1.
- **Development dependencies (`devDependencies`):** `supertest` is used exclusively by `npm test` alongside Node's built-in `node:test` runner to verify the JSON endpoints, validator middleware, and CRUD pages (Bonus +0.5).

## How to Run

Requires Node.js 20+ (tested on Node.js 24 LTS):

```bash
npm install
npm test
npm start
```

Open <http://localhost:3000>.

- Development mode with automatic reload:
  ```bash
  npm run dev
  ```
- Custom port:
  ```powershell
  $env:PORT = "3001"
  npm start
  ```
- Build clean LMS archive (`submission.zip` without `node_modules` or `.git`):
  ```bash
  npm run bundle
  ```

## Project Architecture (MVC + Service + Repository)

```text
app.js                         Express 5 app setup and middleware pipeline (exported without opening a port)
server.js                      Imports app.js and calls app.listen(process.env.PORT || 3000)
routes/
  pages.routes.js              GET /, GET /about
  doctors.routes.js            HTML CRUD routes for /doctors
  calculator.routes.js         GET /calculator
  api.routes.js                GET /api/doctors, GET /api/doctors/:id, GET /api/calculate
controllers/
  doctors.controller.js        Shared controller for HTML pages and /api/doctors JSON responses
  calculator.controller.js     Shared controller for /calculator EJS view and /api/calculate JSON
services/
  doctors.service.js           Domain rules (unique room 409), search, filter, sort & pagination (no req/res)
models/
  doctors.repository.js        Atomic JSON persistence on data/doctors.json using fs/promises
middlewares/
  logger.js                    Logs method, URL, status and duration in ms on res.on('finish')
  validate.js                  Reusable validate(schema) middleware factory (string, number, integer, date, enum, array)
  load-item.js                 Loads doctor by :id into req.item / res.locals.item or passes 404 NotFound
  not-found.js                 404 HTML page or 404 JSON for /api/* paths
  error-handler.js             Central 4-argument error handler (400, 404, 409, 500) for HTML and /api/* JSON
views/
  partials/header.ejs          Shared responsive navigation header
  partials/footer.ejs          Shared footer with Aliakbar Adilzhan and Student ID 254165
  doctors/list.ejs             Search, specialty filter, sorting, and Previous/Next pagination
  doctors/show.ejs             Doctor profile details view
  doctors/form.ejs             Shared create & edit form with validation errors and retained values
  calculator.ejs               BMI calculator form and result view
  home.ejs, about.ejs, error.ejs
lib/
  calculator.js                Unchanged pure A1 BMI calculator
  schemas.js                   Shared validation schema & domain constants
  errors.js                    Domain error classes (ValidationError, NotFoundError, ConflictError)
data/
  doctors.json                 10 realistic clinic doctor seed records (including student name & ID 254165)
tests/
  calculator.test.js           Unchanged A1 calculator unit tests (14 tests)
  validator.test.js            Validator middleware unit tests (4 tests)
  app.test.js                  Supertest integration tests for API, CRUD, 409 rule, pagination & XSS (11 tests)
```

Middleware registration order in `app.js`:
`parsers and static` → `logger` → `routes` → `notFound` → `errorHandler`.

## Server-Rendered Pages (EJS)

| Method | Path | Purpose | Success | Errors |
| --- | --- | --- | --- | --- |
| `GET` | `/` | Home page with clinic domain overview, specialty counts and links | `200` | — |
| `GET` | `/doctors` | Paginated doctors list with `?q=`, `?specialty=`, `?sort=&order=`, `?page=&limit=` | `200` | `400` on invalid filter/sort/page query |
| `GET` | `/doctors/new` | Empty doctor registration form | `200` | — |
| `POST` | `/doctors` | Create a new doctor (PRG pattern) | `303` redirect to `/doctors/:id?msg=created` | `400` validation / `409` duplicate room (re-renders form with errors & entered values) |
| `GET` | `/doctors/:id` | Doctor details page | `200` | `404` HTML error page |
| `GET` | `/doctors/:id/edit` | Pre-filled doctor edit form | `200` | `404` HTML error page |
| `POST` | `/doctors/:id` | Update doctor details (PRG pattern) | `303` redirect to `/doctors/:id?msg=updated` | `400`, `404`, `409` |
| `POST` | `/doctors/:id/delete` | Delete doctor after browser `confirm()` dialog | `303` redirect to `/doctors?msg=deleted` | `404` HTML error page |
| `GET` | `/calculator` | A1 BMI & healthy weight calculator as an Express route & EJS view | `200` | `400` with errors & retained inputs |
| `GET` | `/about` | Student name, ID (`254165`), variant (`14`), domain & architecture summary | `200` | — |

## Read-Only JSON Endpoints

| Method | Path | Success | Errors |
| --- | --- | --- | --- |
| `GET` | `/api/doctors` | `200` JSON array; supports `?q=`, `?specialty=`, `?sort=fullName\|experienceYears\|slotMinutes\|room\|createdAt`, `?order=asc\|desc`, `?page=&limit=` | `400` JSON `{ "error": "ValidationError", ... }` |
| `GET` | `/api/doctors/:id` | `200` JSON doctor object | `404` JSON `{ "error": "NotFound", "message": "..." }` |
| `GET` | `/api/calculate?weight=70&height=175&age=20` | `200` JSON `{ input, result, calculatedAt }` | `400` JSON `{ "error": "ValidationError", ... }` |

## Business Rule (R8)

**Unique Consultation Room Assignment (`409 Conflict`):**
In `services/doctors.service.js`, every doctor's `room` code is normalized (trimmed and uppercased, e.g. `101a` → `101A`). Before creating a doctor or updating a doctor's room, `ensureUniqueRoom` verifies that no other doctor in `data/doctors.json` is already assigned to that room. If a collision is detected, the service throws a `ConflictError`, which the central error handler renders with HTTP status **`409 Conflict`** and a clear field message on the form (or `409` JSON for API paths) while preserving all entered form values. Updating a doctor without changing their own room succeeds without false conflicts.

## Security & XSS Protection (R9)

All dynamic user and database values in EJS templates are rendered exclusively with escaped `<%= %>` tags. Unescaped `<%- %>` is used **only** for `<%- include(...) %>` layout partials (`header.ejs` and `footer.ejs`), which is enforced by an automated template audit test in `tests/app.test.js`. Submitting `<script>alert(1)</script>` as `fullName` stores the text and renders `&lt;script&gt;alert(1)&lt;/script&gt;` safely without executing JavaScript.

## Screenshots

Save or view project verification screenshots in `docs/screenshots/`:

1. **List with filters (`GET /doctors?specialty=cardiology&sort=experienceYears&order=desc`):**
   ![Doctors list with filters](docs/screenshots/list-filters.png)
2. **Form with validation errors (`POST /doctors` returning HTTP 400 with retained values):**
   ![Form with errors](docs/screenshots/form-errors.png)
3. **Doctor details page (`GET /doctors/:id`):**
   ![Doctor details](docs/screenshots/details.png)
4. **404 Not Found page (`GET /doctors/non-existent-id`):**
   ![404 Not Found](docs/screenshots/not-found-404.png)
5. **XSS `<script>alert(1)</script>` escaping test:**
   ![XSS escaping test](docs/screenshots/xss-script-test.png)
