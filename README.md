# JobPilot

A job application tracker: paste a job description, see how well your resume matches it, and move applications across a Kanban board.

![JobPilot board with sample data](images/board.png)

## Features

- Sign up with email and password, or Google (optional)
- Resume match score with matched and missing skills
- Kanban board: Saved, Applied, Interview, Offer, Rejected (drag and drop or dropdown)
- "Skills to work on": the skills most often missing across your saved jobs

## How scoring works

By default a keyword matcher compares the skills named in the job description with those in your resume. It only knows the skills listed in `server/src/matcher.js`, so treat the score as a guide. If `ANTHROPIC_API_KEY` is set, scoring uses the Claude API and falls back to the keyword matcher on any error.

## Tech stack

MongoDB, Express, React (Vite), Node.js, JWT, bcrypt

## Run locally

Needs Node.js 20 or later and a MongoDB database (a free Atlas cluster works).

```bash
npm run install:all
cp server/.env.example server/.env   # then fill in MONGODB_URI and JWT_SECRET
npm run dev:server                   # terminal 1
npm run dev:client                   # terminal 2, then open http://localhost:5173
```

Tests: `npm test`

## Deploy (for example on Render)

- Build command: `npm run build`
- Start command: `npm start`
- Environment variables: `MONGODB_URI`, `JWT_SECRET`, and `GOOGLE_CLIENT_ID` if used

## Author

Shamini S
