# IELTS Prep

Timed IELTS practice for all four modules. AI marks Writing and Speaking against the public band descriptors; Reading
and Listening are scored from an answer key.

- **Practice**: Writing Tasks 1 and 2, Speaking Parts 1 to 3, and Reading and Listening tests. Each attempt is marked and saved.
- **Full mock test**: all four papers in exam order, ending with a live voice interview and one report.
- **Mentor and study plan**: a chat for questions, and a weekly plan built from your target, exam date and scores.

An independent practice tool, not affiliated with IELTS, the British Council, IDP or Cambridge University Press & Assessment.

## How it fits together

| Directory | What it is |
| --- | --- |
| `frontend/` | The Next.js app: pages, plus the API routes in `app/api` that call the AI providers |
| `agent/` | A LiveKit worker that plays the examiner in the mock test's interview |
| `supabase/` | The database schema. Every table has row level security, and the app only ever acts as the signed-in user |

Marking and chat go to Groq, falling back to OpenRouter's free models. Speech is transcribed by Groq Whisper.
Reading and listening papers live in `frontend/data`.

## Run it locally

You need Node 24, Docker and a [Groq](https://console.groq.com) key.

```bash
npm run install:all
npx supabase start                               # prints the local API URL and anon key
cp frontend/.env.example frontend/.env.local     # fill in the Supabase values and GROQ_API_KEY
npm run dev                                      # http://localhost:3000
```

The live interview also needs a [LiveKit Cloud](https://cloud.livekit.io) project. Put its credentials in both
`frontend/.env.local` and `agent/.env.local`, then run `npm run dev:agent` in a second terminal. Everything else
works without it.

`npm run check` type-checks, lints and tests everything.

## Deploy

1. **Supabase**: `npx supabase link`, then `npx supabase db push`. In Authentication > URL Configuration, set the site
   URL and allow `https://<your-domain>/auth/callback`. For Google sign-in, enable the Google provider.
2. **Vercel**: import the repository with `frontend` as the root directory and add the variables from
   `frontend/.env.example`. `frontend/vercel.json` runs the app in Tokyo, beside the database; change it if yours is
   elsewhere.
3. **Render**: create a Blueprint from `render.yaml` for the examiner worker, with the same LiveKit credentials.
