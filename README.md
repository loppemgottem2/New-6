# Life Force

A mobile-only web app that works like a research-based doctor in your pocket: fast check-ins, a pain body map and instant advice drawn from published medical research.

- **Scan:** 12 quick 1–10 questions on mood and physical health, plus smoking and alcohol. Every tap gives instant feedback tied to a published study.
- **Describe it:** every scan question has an optional "Describe it" text box, and there is an "In your own words" box at the end. The doc reads what you write and replies with research-based advice. Notes are saved with each scan and can be edited.
- **Body map:** a front and back body diagram. Tap as many spots as you need, then set how bad each one is (1–10), what it feels like, how long it has lasted, and an optional description. Each area gets research-based self-care advice and a note on when to get it checked. Maps are saved with history, 30-day hotspots, edit and delete.
- **Pulse:** your Life Force score, the healthy years within reach from your top habits, Habits / Mind / Body score rings, today's protocol ranked by years at stake, a "stop doing" list, the years each habit adds or costs, disease-risk estimates against an average adult, and immune-readiness and injury-resilience gauges.
- **Monthly goal:** raise your healthy-habit score by 3 / 5 / 10 / 15% this month, with a progress ring and your biggest lever.
- **Research Doc:** describe symptoms, pain or how you feel and get an instant, evidence-backed reply that uses your own numbers. It runs on the device, with no server.
- **Trends:** score and habit charts, a sparkline per signal, and a full history where you can edit or delete any scan.
- **Your data** stays in your browser's localStorage. You can export it as JSON, clear the chat or erase everything at any time.

Every estimate comes from the studies in `evidence.js` (Li 2018 *Circulation*, Wen 2011 *Lancet*, Doll 2004 *BMJ*, Holt-Lunstad 2010 *PLOS Med*, Prather 2015 *Sleep*, and others). The model applies those population-level effects as rough, capped estimates. **This app is not medical advice.**

## Run it

The app is plain static files with no build step. Open `index.html` on a phone, or host the repo with GitHub Pages (Settings → Pages → Deploy from branch → `main` / root). On a desktop, the app shows an "open on your phone" screen, with an option to preview it in a phone-sized frame.
