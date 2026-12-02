# Backend Revision Sheet

A daily revision app for backend interview prep: Java, Collections, Concurrency, JVM, Spring Boot, Microservices, Kafka (with Avro), SQL, DBMS, low-level design, system design, OS, Networking, DevOps and AWS, plus 'My project stories' for behavioural and project questions.

## Run it

Needs Node.js 20+.

```bash
npm install
npm run dev
```

Open the URL it prints (usually http://localhost:5173).

To build a static version you can host anywhere (Vercel, GitHub Pages, Netlify):

```bash
npm run build      # output goes to dist/
npm run preview    # check the built version locally
```

## Deploying (Vercel)

Import the repo in Vercel (or run `vercel` in this folder). It detects Vite automatically: build command `npm run build`, output directory `dist`. No extra config is needed — views use `#` URLs, so there are no server routes.

`src/content/projects.js` (personal project stories) is in `.gitignore` and `.vercelignore`, so it's never committed or uploaded. The app loads it only if it exists, so the deployed site simply has no "My project stories" tab.

## How to use it

- **Today** — 6 cards picked for you each day. Cards you mark *Revise again* come first, then cards you haven't seen, then ones you reviewed longest ago. At most 2 cards per topic.
- **Skim / Full / Full + answers** — Skim shows only the one-line summary and the gotcha. Full shows key points, code, and questions you tap to reveal. Full + answers opens everything.
- **Most asked** questions are the standard ones from common interview lists — read these daily. **Follow-ups** are the deeper questions interviewers ask next — revise these before an interview.
- **Got it / Revise again** — tracks your progress. Saved in your browser's localStorage, so it's per browser and per device.
- **Print** — open a topic tab and press Ctrl+P (⌘P on Mac). Every card prints in full with answers.
- Each view has its own URL (`#java`, `#collections`, `#concurrency`, `#jvm`, `#spring`, `#microservices`, `#kafka`, `#sql`, `#dbms`, `#lld`, `#hld`, `#os`, `#networking`, `#devops`, `#aws`, `#projects`, `#weak`), so you can bookmark them.

## Project structure

```
src/
  content/          ← all the revision content, one file per topic
    index.js        ← register topics here
    java.js
    collections.js
    concurrency.js
    jvm.js
    spring.js
    microservices.js
    kafka.js
    sql.js
    dbms.js
    lld.js
    hld.js
    os.js
    networking.js
    devops.js
    aws.js
    projects.js     ← private, gitignored; only on your machine
  components/Card.jsx
  lib/daily.js      ← how today's set is picked
  lib/storage.js    ← localStorage helpers
  lib/text.jsx      ← `inline code` + Java highlighting
  App.jsx
  styles.css
```

## Editing or adding content

Each card in a topic file looks like this:

```js
{
  id: "c-hashmap",            // unique id
  p: 1,                       // 1 = high priority, 2 = medium
  title: "How HashMap works internally",
  line: "One-line summary.",
  pts: ["Key point 1", "Key point 2"],
  code: `optional Java snippet`,
  ask: [["Most asked question?", "Answer."]],
  follow: [["Follow-up question?", "Answer."]],
  gotcha: "Optional common mistake.",
  tip: "Optional real-work tip, shown as 'At work'."
}
```

Wrap code words in backticks inside any text and they render as inline code.

To add a new topic, create `src/content/<topic>.js` in the same format and add it to the `topics` array in `src/content/index.js`.
