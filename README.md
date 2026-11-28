# Life Force

A mobile-only web app that acts as a fast, evidence-based personal health coach.

- **Scan:** 12 quick 1–10 questions on mood and physical health, plus smoking and alcohol. Every tap gives instant feedback tied to a published study.
- **Pulse:** an estimated lifespan, a live countdown clock, a life timeline, Life Force / Mind / Body score rings, today's protocol ranked by years at stake, a "stop doing" list, the years each habit adds or costs, disease-risk estimates against an average adult, and immune-readiness and injury-resilience gauges.
- **Monthly goal:** raise your healthy-habit score by 3 / 5 / 10 / 15% this month, with a progress ring and your biggest lever.
- **Coach:** type how you feel or what you did and get an instant, evidence-backed reply that uses your own numbers. It runs on the device, with no server. It also responds to crisis and emergency messages with hotline and emergency-number guidance.
- **Trends:** score and lifespan charts, a sparkline per signal, and a full history where you can edit or delete any scan.
- **Your data** stays in your browser's localStorage. You can export it as JSON, clear the chat or erase everything at any time.

Every estimate comes from the studies in `evidence.js` (Li 2018 *Circulation*, Wen 2011 *Lancet*, Doll 2004 *BMJ*, Holt-Lunstad 2010 *PLOS Med*, Prather 2015 *Sleep*, and others). The model applies those population-level effects as rough, capped estimates. **This app is not medical advice.**

## Run it

The app is plain static files with no build step. Open `index.html` on a phone, or host the repo with GitHub Pages (Settings → Pages → Deploy from branch → `main` / root). On a desktop, the app shows an "open on your phone" screen, with an option to preview it in a phone-sized frame.
