# AralAlert

An early-warning web system for a CTU faculty adviser, whose job is to monitor how students are
doing, spot those at risk of failing and coordinate help for them. It reads a class record and
estimates each student's end-of-term risk on the 1.00–5.00 grading scale, so the adviser can talk to
them while there is still time. The AI is a Random Forest model that we train ourselves and that runs inside
our own Node.js server: no external AI API and no chatbot.

It is built for one subject, **CC 316 Applications Development and Emerging Technologies**. It is a
prototype: the model learned from computer-generated students, so its results are not predictions
about real ones.

Final project for Applications Development and Emerging Technologies (Track A: Web Development +
AI).

- **Running system:** <https://aralalert.onrender.com> (a free server, so the first visit can take
  about a minute to wake up)
- **All documentation in one file:**
  [docs/AralAlert_Documentation.pdf](docs/AralAlert_Documentation.pdf)
- **User guide with screenshots:** [docs/user-guide.md](docs/user-guide.md)
- **How the dataset works:** [docs/dataset.md](docs/dataset.md)
- **The algorithm and our research basis:**
  [docs/algorithm-and-research.md](docs/algorithm-and-research.md)
- **Demo script and likely questions:** [docs/demo-script.md](docs/demo-script.md)
- **Related research review:**
  [docs/AralAlert_Related_Research_Review_corrected.pdf](docs/AralAlert_Related_Research_Review_corrected.pdf)

## What it does

**Adviser**

- Imports a CSV of class records, one class in one subject at a time. A file with a wrong row saves
  nothing and lists each problem by line and column.
- Sees a worklist with the students who need help first, filtered by subject and section. Tags show
  who **Improved** or got **Worse** since the last upload and whose result is **Borderline**. The
  list can be downloaded as CSV or printed.
- Opens a student to see the result, up to three reasons, suggested actions, this term's records and
  earlier weeks.
- Writes follow-up notes and chooses whether the student can see each one.
- Reads the model report and runs a back-test on a past class.

**Student**

- **My status**: where they stand, why, and what to work on.
- **Adviser notes**: the notes their adviser chose to share, including notes written before the
  student account existed.

**Admin**

- A dashboard with totals only, and user accounts (create, edit, deactivate, reset password,
  delete). A student account is made from the student's number.

### Subjects

CC 316 is the main subject and the one selected by default. An adviser can also keep class records
for **PC 315** Networking 2, **PC 316** Systems Integration and Architecture 1 and **PC 318**
Database Management Systems. The same model scores them, but it was **not made or tested for
them**, and the pages say so beside their results.

## Try it online (for the instructor)

1. Open <https://aralalert.onrender.com> and wait for the sign-in page.
2. Sign in as `adviser@aralalert.test` with the demo password the team gave you.
3. Choose **Import**, leave the subject on CC 316, type the section code `BSIT-3C`, program `BSIT`,
   year level 3rd year, and upload `demo/BSIT-3C-week1.csv` from this repository.
   (`demo/BSIT-3C-week1-one-wrong-row.csv` shows the error report; `demo/BSIT-3C-week2.csv` is the
   next week's update.) If the page asks whether to move 30 students from another section, the file
   was already imported there: press **Cancel** and pick that section instead.
4. Open the worklist, then a student, then the model report.
5. Sign in as `student@aralalert.test` to see the student side.

Nothing needs to be installed. All students in the demo files are made up.

## Setup requirements

**Software:** Node.js 22.22 or newer, below 25 (24 LTS is what CI uses), npm, Git, and a PostgreSQL database
(Neon online, or PostgreSQL 16 on your own computer). To show the app online from a laptop you also
need [`cloudflared`](https://developers.cloudflare.com/cloudflare-one/connections/connect-networks/downloads/).
No GPU, no Python and no AI service account.

**Environment variables.** Copy `.env.example` to `.env` and fill it in. `.env` is ignored by Git.
The values below are placeholders; never put real ones in `.env.example`, which is public.

| Variable                 | Needed        | What it is                                                                       |
| ------------------------ | ------------- | -------------------------------------------------------------------------------- |
| `DATABASE_URL`           | Always        | Direct PostgreSQL connection string (Neon: the host without `-pooler`)           |
| `SESSION_SECRET`         | In production | 32+ random characters that sign the sign-in cookie                               |
| `ADMIN_INITIAL_PASSWORD` | First `seed`  | Starting password of the admin account, 10+ characters; changed at first sign-in |
| `ADMIN_EMAIL`            | Optional      | Admin email, default `admin@aralalert.test`                                      |
| `DEMO_PASSWORD`          | Optional      | Password of the three demo accounts, 10+ characters                              |
| `NODE_ENV`               | Optional      | `development` (default) for http://localhost, `production` for https hosting     |
| `PORT`                   | Optional      | Port the server listens on, default `3000`                                       |
| `BCRYPT_COST`            | Optional      | Password hashing cost, default `12`                                              |
| `TRUST_PROXY`            | Optional      | Number of proxies in front of the app, default `1`                               |
| `TEST_DATABASE_URL`      | Tests only    | A scratch database; tests only touch the schema `aralalert_test`                 |

**Ports:** the server uses `PORT` (3000 by default) and PostgreSQL uses 5432 on your own computer.
The Cloudflare tunnel only makes an outgoing connection, so no router or firewall setting changes.

**Login accounts:** see [Demo accounts](#demo-accounts) below.

## Run it on your computer

```bash
git clone https://github.com/leonardmori123-lang/AralAlert-FinalProject.git
cd AralAlert-FinalProject
npm ci                  # installs the exact versions in package-lock.json
cp .env.example .env    # Windows PowerShell: Copy-Item .env.example .env
# edit .env: DATABASE_URL, SESSION_SECRET, ADMIN_INITIAL_PASSWORD, DEMO_PASSWORD (keep NODE_ENV=development)
npm run db:migrate      # creates the tables (safe to run again)
npm run seed            # admin, demo accounts, 80 made-up CC 316 students, model v3 (safe to run again)
npm run dev             # http://localhost:3000
```

Sign in as `admin@aralalert.test` with `ADMIN_INITIAL_PASSWORD`; the system asks you to choose a new
password straight away. Sign in as `adviser@aralalert.test` to use the main features.

### Demo accounts

`npm run seed` also makes these accounts, so every role can be tried. Their password is
`DEMO_PASSWORD` from `.env` (the example file holds a placeholder, so put your own there). If the
line is left out, `scripts/seed.js` uses a default meant only for your own computer. The students are made
up; no real grades are used. Use `npm run seed -- --no-demo` to skip them, and deactivate them
under Admin > Users when the demo is over.

The password is only set when an account is created. If the demo accounts already exist and you
want your own `DEMO_PASSWORD` on them, run `npm run seed -- --reset-demo-passwords`. It also signs
those accounts out. It never touches the admin account.

| Email                     | Role    | What you see                                               |
| ------------------------- | ------- | ---------------------------------------------------------- |
| `admin@aralalert.test`    | Admin   | Dashboard and Users pages                                  |
| `adviser@aralalert.test`  | Adviser | Sections BSIT-3A and BSIT-3B                               |
| `adviser2@aralalert.test` | Adviser | Section BSCS-2A                                            |
| `student@aralalert.test`  | Student | My status and Adviser notes for Juan Dela Cruz (2024-0001) |

### Show it online with a Cloudflare tunnel

If the hosted site is down, a laptop can serve the app to anyone with a link. Sign-in cookies are
`secure` in production mode, so the page must be opened over `https`, which the tunnel provides.

1. In `.env` set `NODE_ENV=production` and a real `SESSION_SECRET` (32+ characters).
2. Start the server: `node --env-file=.env src/server.js` (`npm start` does not read `.env`).
3. In a second terminal: `cloudflared tunnel --url http://localhost:3000`
4. Copy the `https://….trycloudflare.com` link it prints. It changes every time you start it.

Opening `http://localhost:3000` in production mode shows "The page is out of date". That is the
secure cookie doing its job. For work on your own computer, use `NODE_ENV=development`.

## Libraries, frameworks and AI model

**AI model.** A Random Forest classifier written by us in `src/ml/` (no AI library, no outside
service). Input: eight class-record values. Output: a risk level (Excellent, Good, Average or
At-Risk) and the share of trees voting for each level. The trained model is the file
`models/model-v3.json`, which the server loads at startup. A Decision Tree and a Logistic
Regression, also written by us, are what it is compared with.

**Runtime libraries** (`dependencies` in `package.json`; versions from `package-lock.json`):

| Library            | Version | Licence      | Used for                                                            |
| ------------------ | ------- | ------------ | ------------------------------------------------------------------- |
| express            | 5.3.0   | MIT          | Web server and the JSON API                                         |
| express-session    | 1.19.0  | MIT          | Sign-in sessions                                                    |
| connect-pg-simple  | 10.0.0  | MIT          | Stores sessions in PostgreSQL so a restart does not sign people out |
| bcryptjs           | 3.0.3   | BSD-3-Clause | Hashing passwords (cost 12)                                         |
| helmet             | 9.0.0   | MIT          | Security headers, including a Content Security Policy               |
| express-rate-limit | 8.7.6   | MIT          | Slows down repeated failed sign-ins                                 |
| zod                | 4.6.7   | MIT          | Checking every request body                                         |
| csv-parse          | 7.0.3   | MIT          | Reading the adviser's CSV file                                      |
| pg                 | 8.23.1  | MIT          | PostgreSQL driver (we write the SQL ourselves)                      |

**Development tools:** Vitest 5.1.2 with V8 coverage and Supertest 7.3.2 (tests), ESLint 10.16.0,
Stylelint 18.2.0 and html-validate 11.28.0 (lint), Prettier 3.10.2 (formatting).

**Front end:** plain HTML, CSS and browser JavaScript modules. No framework and no build step. The
font is Atkinson Hyperlegible Next (SIL Open Font License, `public/fonts/OFL.txt`).

**Platforms:** Node.js, PostgreSQL on [Neon](https://neon.tech), [Render](https://render.com)
(`render.yaml`), Cloudflare quick tunnel (`cloudflared`), GitHub and GitHub Actions (CI runs lint,
formatting and all tests on every push).

## Security

- Secrets (`DATABASE_URL`, `SESSION_SECRET`, passwords) live only in environment variables or the
  Render dashboard. `.env` is ignored by Git and `.env.example` holds placeholders only.
- Passwords are hashed with bcrypt. The sign-in cookie is `HttpOnly`, `SameSite=Lax` and `Secure`
  in production, and a session ends after 30 idle minutes.
- Every change request carries a CSRF token tied to the session. Request bodies are checked with
  zod. SQL uses parameters only.
- Failed sign-ins are rate limited. Sign-ins, password changes, account changes, imports and
  follow-up notes are written to an audit log.
- Roles are enforced on the server: an adviser can only open their own sections and students.
- No real student records are in this repository, and `private-data/` is ignored by Git. All demo
  data is made up. The AI never sends data to anyone: prediction runs inside our own server.

## Database

The data lives in PostgreSQL (Neon online, any PostgreSQL 16 on your own computer). We use the
plain `pg` driver and write SQL ourselves. Nobody edits tables by hand: every change is a new file
in `db/migrations/` named like `0002_add_something.sql`, and `npm run db:migrate` applies the files
that have not run yet. A file that was already applied must never be edited; the runner refuses to
continue if it was.

Tests that need a database read `TEST_DATABASE_URL` from `.env`. They work only inside a schema
called `aralalert_test`, which they drop and rebuild, so your real tables are never touched. Use a
scratch database or a separate Neon branch for it. Without `TEST_DATABASE_URL`, those tests are
skipped (with a warning) and the rest still run; CI always runs them against a PostgreSQL 16
service.

## Commands

| Command                       | What it does                                                                      |
| ----------------------------- | --------------------------------------------------------------------------------- |
| `npm run dev`                 | Starts the server and restarts it when a file changes                             |
| `npm start`                   | Starts the server the way Render does (does not read `.env`)                      |
| `npm test`                    | Runs the unit and integration tests with coverage                                 |
| `npm run lint`                | Runs ESLint, Stylelint and html-validate                                          |
| `npm run format`              | Formats the code with Prettier (CI fails if a file isn't formatted)               |
| `npm run format:check`        | Only checks the formatting, which is what CI runs                                 |
| `npm run generate-data`       | Makes `data/synthetic-cc316-v2.csv` (2,000 made-up CC 316 students)               |
| `npm run generate-past-class` | Makes `demo/past-class-backtest.csv`, 120 made-up past students with final grades |
| `npm run train`               | Trains model v3, prints the report, saves `models/model-v3.json`                  |
| `npm run predict`             | Predicts one student from the command line (see "Try the model")                  |
| `npm run validate-uci`        | Cross-checks the model on the public UCI dataset (see below)                      |
| `npm run db:migrate`          | Applies the SQL files in `db/migrations/` that have not run yet                   |
| `npm run seed`                | Adds the admin, demo accounts, 80 made-up students and model v3                   |
| `npm run scan-secrets`        | Looks for passwords and keys committed by mistake (CI runs it too)                |

## The AI model

AralAlert estimates each student's end-of-term risk level from eight values: attendance, weekly
study hours, early-term grade, midterm grade (may be blank early in the term), quiz average,
activity average, previous semester GWA and participation.

| Risk level | Final grade | What the student is told       |
| ---------- | ----------- | ------------------------------ |
| Excellent  | 1.00–1.50   | On track for honors            |
| Good       | 1.75–2.25   | Doing well                     |
| Average    | 2.50–3.00   | Passing, but close to the line |
| At-Risk    | above 3.00  | Needs attention                |

Everything in `src/ml/` is our own code:

| File               | What it does                                                                   |
| ------------------ | ------------------------------------------------------------------------------ |
| `tree.js`          | CART decision tree: picks the cut that lowers Gini impurity the most           |
| `forest.js`        | Random Forest: bootstrap samples, random features per split, majority vote     |
| `logistic.js`      | Softmax Logistic Regression, the baseline the forest has to beat               |
| `preprocessing.js` | Duplicates, median fill, IQR outlier caps, standardization                     |
| `metrics.js`       | Stratified split and k-fold, precision, recall, F1, confusion matrix           |
| `importance.js`    | Permutation feature importance                                                 |
| `explain.js`       | The reasons shown for a student                                                |
| `trainer.js`       | The whole pipeline: cross-validated grid search, threshold tuning, test report |
| `predictor.js`     | Loads a model file and predicts one student                                    |
| `subject.js`       | The subjects, the sample grading system and the assumed mix of grades          |

### Data

The model learned from **2,000 computer-generated CC 316 students**, graded with a **sample** grading
system that we made up. It is not CTU's official grading rules. How a made-up student is built, the
numbers, and what the data cannot prove are in [docs/dataset.md](docs/dataset.md).

### Training and results

`npm run train` removes duplicates, keeps 20% of the records (401) as a test set, and tries 12
forest settings with 5-fold cross-validation on the other 1,599. It takes about a minute and a
half. The chosen forest has 50 trees, depth 8, and looks at half of the inputs at each split.
Add `-- --reuse models/model-v3.json` to skip the grid search.

| Algorithm           | Macro F1, cross-validation | Macro F1, test | Accuracy, test | At-Risk recall, test |
| ------------------- | -------------------------- | -------------- | -------------- | -------------------- |
| Random Forest       | 0.833                      | 0.870          | 86.5%          | 87.9%                |
| Decision Tree       | 0.800                      | 0.835          | 84.0%          | 83.3%                |
| Logistic Regression | 0.817                      | 0.852          | 86.0%          | 83.3%                |

Our targets were macro F1 0.80 and At-Risk recall 85%, and the forest meets both. It beats Logistic
Regression by only 0.018 macro F1. Early-term grade and midterm grade are by far the strongest
inputs. The full report is in `models/model-v3.report.txt`, and the **Model report** page in the app
shows the same numbers.

**These numbers come from invented students.** They show that the pipeline works. They do not say
how well the system would do on a real class. (Model v3 also scores higher than our first model,
but the data changed, so that is not an improvement in the method.)

### Back-test

The **Back-test** page answers "how would the model have done on a past class?" An adviser or admin
uploads a CSV with the eight inputs and each student's real `final_grade`
(`demo/past-class-backtest.csv` is a made-up example; names and student numbers are not needed). The
page shows the confusion matrix, accuracy, macro F1 and At-Risk recall for that class. Nothing from
the file is saved; the audit log keeps only the number of students. With an adviser's written
permission to use anonymized records, this is how real reliability could be measured.

### UCI cross-check

`npm run validate-uci` runs the same pipeline on the public
[UCI Student Performance](https://archive.ics.uci.edu/dataset/320/student+performance) data
(CC BY 4.0). Download `student-mat.csv` into `data/uci/` first. The mapping of columns is explained
at the top of `scripts/validate-uci.js`.

### Why a Random Forest

Trees handle our mix of percentages, grades and ratings, many trees voting are steadier than one, and
the forest scored highest in our own comparison. The reasons, how the algorithm works and the
published studies behind the choice are in
[docs/algorithm-and-research.md](docs/algorithm-and-research.md).

## Try the model

No login or database is needed. Give the model one student's numbers and it prints the risk level
and a probability for each level:

```bash
npm run predict -- --example weak
npm run predict -- --example strong --attendance_rate 70
npm run predict -- --example no-midterm
```

Change any of the eight values with a flag (`--attendance_rate`, `--study_hours_week`,
`--prelim_grade`, `--midterm_grade`, `--quiz_avg`, `--activity_avg`, `--prev_gwa`,
`--participation`). Use `--midterm_grade none` for a student who has not had midterms yet.

## How we work

- `main` is what Render deploys, so it has to keep working.
- Run `npm run lint`, `npm run format` and `npm test` before you push.
- GitHub Actions runs the secret scan, lint, format check and all tests on every push.

## Deployment

`render.yaml` is a Render Blueprint: one free web service in Singapore that deploys from `main`.
In Render, create the service from the Blueprint and enter `DATABASE_URL` and
`ADMIN_INITIAL_PASSWORD` in the dashboard. `SESSION_SECRET` is generated by Render. Every deploy
runs `npm run db:migrate` during the build, so the tables are always up to date.

The deploy does not add accounts or a model. Once, from your own computer, set `DATABASE_URL` in
`.env` to the Neon database and run `npm run seed`. That creates the demo accounts and students and
makes model v3 the model shown on the Model report. Run it again after training a new model.

After the first deploy, check which visitor address the app sees. Sign in once, then run
`SELECT ip_address FROM audit_logs ORDER BY id DESC LIMIT 3;` in the Neon SQL editor. It should be
your own public address. If it is an internal one (for example starting with `10.`), Render has more
than one proxy in front of the app: set `TRUST_PROXY` to that number in the Render dashboard. Leave
it at `1` otherwise. Never set it higher than the real number, because the extra hops can be
written by the visitor.

## Limits we know about

- The model was trained on 2,000 computer-generated records. Its scores show how well it learned
  those records, not how well it predicts real CTU students.
- It was made for CC 316. Results for other subjects are untested.
- The reasons shown for a student are differences from a typical Good student, not causes.
- Suggested actions are fixed rules written by us, not something the AI learned.
- Importing is all or nothing, one class in one subject per file, up to 500 rows and 1 MB.
- The list of subjects is in the code (`src/ml/subject.js`); there is no page to add one.
- A new follow-up note is visible to the student unless the adviser unticks **Student can see this
  note**.
- There is no "forgot password" email. An admin resets passwords.
- Deleting an adviser removes their sections and the students in them. A student an earlier import
  had already taken off a class is not removed.
- Student names in the demo are pseudonyms. Before any real records are used, they need the
  adviser's written permission and a stronger demo password; real files belong in `private-data/`.

## How this was built

We used an AI coding assistant (Claude) to help write and review parts of the code and the
documentation. We run everything ourselves, check it with the automated tests, and can explain every
part. The Random Forest, the Logistic Regression and the training pipeline are our own code, and no
AI service is called while the system runs.
