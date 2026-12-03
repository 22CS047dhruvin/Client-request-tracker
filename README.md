# Client Request Tracker

A small full-stack web app for freelancers to track incoming client requests: add a request, filter by status, update progress, and see at a glance what needs attention first.

## Features

- Add a request with client name, description, deadline, and an optional urgent flag
- List all requests, filtered by status (New / In progress / Done)
- Change a request's status and toggle its urgent flag
- Automatic urgency: requests are marked **Overdue** or **Due soon** from their deadline
- Requests are sorted by priority, so the most pressing work is always on top
- Data is saved to disk, so it survives page refreshes and server restarts
- Server-side validation with clear error messages

## Tech stack

- **Backend:** Node.js and Express
- **Storage:** a JSON file, accessed only through `store.js`
- **Frontend:** plain HTML, CSS and JavaScript (no build step)
- **Tests:** Node's built-in test runner (`node:test`), no extra dependencies

## Getting started

Requires **Node.js 18 or newer**.

```bash
git clone https://github.com/22CS047dhruvin/Client-request-tracker.git
cd client-request-tracker
npm install
npm start
```

Then open http://localhost:3000.

If `npm start` is blocked by PowerShell's script policy on Windows, run `node server.js` instead.

The data file (`data/requests.json`) is created automatically on the first request. To use another port, set the `PORT` environment variable.

## Running the tests

```bash
npm test
```

This runs the urgency logic tests and the API tests. The API tests use a temporary data file, so your real data is never touched.

## API

| Method | Endpoint | Description |
|---|---|---|
| `POST` | `/api/requests` | Create a request. Body: `client_name`, `description`, `deadline` (`YYYY-MM-DD`), optional `is_urgent` |
| `GET` | `/api/requests` | List requests in priority order. Optional filter: `?status=new\|in_progress\|done` |
| `PATCH` | `/api/requests/:id` | Update `status` and/or `is_urgent` |

Errors return a JSON body such as `{ "errors": ["..."] }` with status `400` for invalid input or `404` for an unknown id. Every returned request includes an `urgency` field: `"overdue"`, `"soon"`, or `null`.

## How urgency works

I used two signals, because they mean different things:

1. **Manual urgent flag.** Clients often say "ASAP", and only the freelancer knows what a client really needs first.
2. **Deadline-based urgency.** Deadlines are objective, so the app works this out itself:
   - **Overdue:** the deadline has passed
   - **Due soon:** the deadline is today or within the next 2 days
   - Requests that are **Done** are never overdue or due soon.

**Sort order:** overdue, then manually urgent, then due soon, then everything else, then done. Within a group, the earliest deadline comes first.

**Design decisions**
- Deadline urgency is **computed whenever requests are read**, not stored. A stored label would go stale overnight, and computing it avoids needing a background job.
- Date differences are calculated in UTC midnight to avoid timezone and daylight-saving errors.
- The urgency logic lives in `urgency.js` as pure functions that take "today" as a parameter, which makes them easy to test.

## Project structure

```
client-request-tracker/
├── server.js        # Express app: routes and validation
├── store.js         # JSON file storage (the only file that touches the data file)
├── urgency.js       # Urgency calculation and priority sorting
├── public/          # Frontend: index.html, style.css, app.js
├── tests/           # urgency.test.js, api.test.js
└── data/            # Created at runtime (git-ignored)
```

## Decisions and trade-offs

- **JSON file instead of a database:** I wanted anyone to run the project with no setup. All data access goes through `store.js`, so moving to a real database would mean changing that one file.
- **Plain JavaScript frontend:** the interface is small, so a framework would add build tooling without much benefit.
- **Server-side validation:** the server never trusts the browser. It checks required fields, the date format, and rejects impossible dates such as 2026-02-31.
- **User text is rendered with `textContent`**, never `innerHTML`, to prevent script injection.

## Known limitations

- The JSON file store is not suitable for many simultaneous users, since each write rewrites the whole file.
- The "due soon" window (2 days) is fixed in code.
- There are no user accounts, so all requests are in one shared list.
- "Today" uses the server's local date.

## What I would do next

- Replace the JSON file with a real database such as SQLite or Postgres
- Make the due-soon window configurable
- Add editing and deleting of requests
- Add user accounts, so each freelancer sees only their own requests

## AI usage

I used AI tools throughout the project. Full prompts are in my work-session recording.

- **Planning:** [FILL IN: which tool you used and what you asked it to plan]
- **Code:** [FILL IN: what the AI generated and what you reviewed or changed yourself]
- **Suggestions I rejected:** [FILL IN: one real suggestion you rejected and why]