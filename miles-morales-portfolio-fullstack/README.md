# Miles Morales Portfolio — Full-Stack

Aryan Singh's developer portfolio, themed after *Spider-Man: Miles Morales* /
*Spider-Verse*. It is split into two independently runnable pieces:

```
frontend/   React + Vite + TypeScript + Tailwind — the actual site
backend/    Spring Boot REST API + PostgreSQL — serves projects, skills,
            certifications, and stores contact submissions
```

**Live site:** [miles-morales-portfolio-iota.vercel.app](https://miles-morales-portfolio-iota.vercel.app)

## Screenshots

### Hero
![Hero — Earth-1610 transmission and suit recon HUD](docs/screenshots/hero.png)

### About
![About — background protocol, education and coursework](docs/screenshots/about.png)

### Skills
![Skills — the suit systems](docs/screenshots/skills.png)

### Projects
![Projects — mission cards](docs/screenshots/projects.png)

### Contact
![Contact — send a web signal](docs/screenshots/contact.png)

## Tech stack

| Layer     | Tools                                                                          |
|-----------|--------------------------------------------------------------------------------|
| Frontend  | React 18, Vite 6, TypeScript, Tailwind CSS 3, Motion, Lenis (smooth scroll), canvas-confetti, Vitest |
| Backend   | Java 21, Spring Boot 3 (Web, Data JPA, Validation, Mail), Flyway, Maven        |
| Database  | PostgreSQL 16                                                                  |
| Packaging | Docker (multi-stage backend image), Docker Compose                             |
| Hosting   | Frontend on Vercel (SPA rewrite in `frontend/vercel.json`), backend on Render, Postgres on Neon |

## Features

- **Cinematic boot sequence** that doubles as the real loading and failure UI
  (see [`frontend/src/boot/README.md`](frontend/src/boot/README.md)).
- **Day / night suit theming** via a web-shooter toggle in the navbar.
- **Spider-themed effects**: custom cursor, halftone background, scroll web-fall,
  hanging Spider-Man, and an easter egg or two.
- **Procedural sound engine** built on the Web Audio API, with optional
  background music.
- **Sections**: Hero, About, Missions (projects) with detail modals, Skills,
  Timeline, Contact.
- **Contact form** that stores every message and emails it to the owner.
- **Works with or without the backend** (see below).

## Why it's split up

The frontend works completely standalone: it ships with the same content baked
into `frontend/src/data/resumeData.ts` as a fallback. Point it at the backend
via an env var and it transparently switches to live data, with no component
code changes either way. That's what `frontend/src/data/useResumeData.ts`
does: render the static data immediately, then try the API and upgrade to live
data if the API is configured and reachable.

## Run it locally

**Backend + database** (from this folder):

```bash
docker compose up --build
```

This starts Postgres and the Spring Boot API on `:8080`. Flyway runs the
migrations in `backend/src/main/resources/db/migration` automatically on first
boot (`V1` schema, `V2` seed data, `V3` Gym Desk project).

**Frontend** (in a separate terminal):

```bash
cd frontend
cp .env.example .env      # sets VITE_API_BASE_URL=http://localhost:8080
npm install
npm run dev               # http://localhost:5173
```

Leave `.env` out (or leave `VITE_API_BASE_URL` empty) and the frontend runs fine
on its own, serving the static resume data. That's useful for deploying just
the frontend as a static site with no backend at all.

### Useful scripts (`frontend/`)

| Command                          | What it does                                                    |
|----------------------------------|-----------------------------------------------------------------|
| `npm run dev`                    | Vite dev server                                                 |
| `npm run build`                  | Type-check (`tsc`) and produce a production build in `dist/`    |
| `npm run preview`                | Serve the production build locally                              |
| `npm test`                       | Vitest: boot state machine and choreography tests               |
| `node scripts/mock-api.mjs 8080` | Tiny mock backend to exercise the boot loader's success, slow, 500 and down paths without running Spring |

## Configuration

### Backend environment variables

| Variable                    | Default                                      | Notes                                                        |
|-----------------------------|----------------------------------------------|---------------------------------------------------------------|
| `PORT`                      | `8080`                                       | HTTP port                                                     |
| `SPRING_DATASOURCE_URL`     | `jdbc:postgresql://localhost:5432/portfolio` | JDBC URL                                                      |
| `SPRING_DATASOURCE_USERNAME`| `portfolio`                                  | Local-dev default, change it in production                    |
| `SPRING_DATASOURCE_PASSWORD`| `portfolio`                                  | Local-dev default, change it in production                    |
| `APP_CORS_ALLOWED_ORIGINS`  | `http://localhost:5173`                      | Comma-separated frontend origin(s)                            |
| `ADMIN_API_KEY`             | *(unset)*                                    | Enables `GET /api/contact`; sent as the `X-Admin-Key` header  |
| `SMTP_*`, `NOTIFY_*`        | *(unset)*                                    | Optional email notifications, see below                       |

`docker-compose.yml` wires up the database, CORS and SMTP/notification
variables. It does not pass `ADMIN_API_KEY` through, so add it there if you
want the admin endpoint locally.

### Frontend environment variables

| Variable            | Notes                                                                   |
|---------------------|--------------------------------------------------------------------------|
| `VITE_API_BASE_URL` | Backend base URL, no trailing slash. Unset means static data only.       |

## API

| Method | Path                  | Description                                                        |
|--------|-----------------------|--------------------------------------------------------------------|
| GET    | `/api/profile`        | Personal info + education                                          |
| GET    | `/api/projects`       | All projects, in display order                                     |
| GET    | `/api/skills`         | Skill categories, in display order                                 |
| GET    | `/api/certifications` | Certifications/credentials                                         |
| POST   | `/api/contact`        | `{ name, email, message }`, stored (and emailed if SMTP is set up) |
| GET    | `/api/contact`        | Lists stored messages, newest first. Requires the `X-Admin-Key` header; returns 503 if `ADMIN_API_KEY` isn't set |

`/api/profile` is an addition beyond the 4 endpoints described for the sibling
"Personal Portfolio Full-Stack" project on the resume. It's here so *all*
content is backend-managed, not just three of the four sections.

### Contact form → email notifications

Submitting the contact form does two things:

1. Always saves the message to the `contact_messages` table.
2. If SMTP is configured, emails it straight to you (`NOTIFY_TO_EMAIL`,
   defaults to the resume's address) with **Reply-To set to the sender**, so
   hitting Reply in your inbox goes straight back to the recruiter. The email
   is sent in the background, so a slow SMTP relay never delays the response.

If SMTP isn't configured, step 2 is skipped (logged, not an error) and the
frontend falls back to opening the visitor's own mail client instead. The
frontend also gives up on the API after 8 seconds and uses the same fallback,
so a cold-starting free-tier backend can't leave the send button hanging. See
`frontend/src/components/sections/ContactSection.tsx`.

To enable it, set these env vars on the backend:

| Variable            | Required  | Notes                                                    |
|---------------------|-----------|----------------------------------------------------------|
| `SMTP_HOST`         | to enable | e.g. `smtp.gmail.com`, or your provider's relay host     |
| `SMTP_PORT`         | no        | defaults to `587`                                        |
| `SMTP_USERNAME`     | yes*      | SMTP auth username                                       |
| `SMTP_PASSWORD`     | yes*      | SMTP auth password / app password                        |
| `NOTIFY_TO_EMAIL`   | no        | where notifications land; defaults to the resume email   |
| `NOTIFY_FROM_EMAIL` | no        | "From" header; defaults to `SMTP_USERNAME`               |

\* required once `SMTP_HOST` is set.

Two easy ways to get SMTP credentials:

- **Gmail**: enable 2-Step Verification, then create an
  [App Password](https://myaccount.google.com/apppasswords). Use
  `SMTP_HOST=smtp.gmail.com`, `SMTP_PORT=587`, your Gmail address as
  `SMTP_USERNAME`, and the 16-character app password as `SMTP_PASSWORD`.
- **A transactional email service** (Brevo, Resend, SendGrid, etc.). All of
  these give you an SMTP relay and credentials on their free tier, and don't
  require touching your personal Gmail security settings at all.

On Render, add these as environment variables on the backend service. In
Docker Compose, export them in your shell before `docker compose up` (or put
them in a `.env` file next to `docker-compose.yml`). They're already wired
through in `docker-compose.yml`.

## Deploying

Same pattern as the sibling project: Postgres on Neon, backend on Render (or
any host that runs a Docker image / JAR), frontend as a static build on
Vercel.

1. Create the database and set `SPRING_DATASOURCE_URL`, `SPRING_DATASOURCE_USERNAME`
   and `SPRING_DATASOURCE_PASSWORD` on the backend. Flyway creates the schema on
   first boot.
2. Deploy the backend (`backend/Dockerfile`) and set `APP_CORS_ALLOWED_ORIGINS`
   to the deployed frontend URL.
3. Deploy `frontend/` with `VITE_API_BASE_URL` set to the deployed backend URL.

## Project structure

```
backend/
  src/main/java/com/aryansingh/portfolio/
    controller/   REST endpoints (profile, projects, skills, certifications, contact)
    service/      EmailService (async, fail-soft notifications)
    model/ dto/ repository/ config/
  src/main/resources/
    application.yml
    db/migration/ Flyway migrations (V1 schema, V2 seed, V3 Gym Desk)
frontend/
  src/
    boot/         Cinematic / animated loader and its state machine (+ tests)
    components/   sections/, effects/, layout/, eastereggs/
    data/         resumeData.ts (static fallback) + useResumeData.ts (API seam)
    services/     api.ts (typed fetch client)
    audio/        soundEngine.ts (Web Audio SFX + BGM)
    theme/        themeEngine.ts (light/dark palette store)
  scripts/        mock-api.mjs
```

## Theming

Every colour resolves through CSS variables defined in `src/index.css`
(`:root` for the night suit, `html.light` for the day suit). The web-shooter
button in the navbar fires a web across the screen and swaps the palette
behind it. An inline script in `index.html` applies the saved choice before
first paint so the light theme never flashes dark on load.

## Background music

The BGM player looks for `frontend/public/assets/audio/theme.mp3` and loops it,
labelled from the `BGM_TRACK` constant in `src/audio/soundEngine.ts`. If the
file is missing it falls back to a short original procedural loop synthesized
with the Web Audio API, so nothing 404s or goes silently dead.

> **Heads up:** the repo currently contains a `theme.mp3`. Only keep it
> committed if you have the rights to distribute that track, otherwise swap it
> for one you do, or delete it and let the procedural fallback play.

## Known gaps

- The backend has no automated tests yet. The frontend's boot logic does
  (`npm test`).
- `POST /api/contact` has no rate limiting or spam protection yet, so put it
  behind one (reverse proxy, Bucket4j, CAPTCHA) before relying on it publicly.
