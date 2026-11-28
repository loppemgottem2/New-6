# Life Force

A mobile-only web app that works like a research-based doctor in your pocket: fast check-ins, a pain body map and instant advice drawn from published medical research.

- **Scan:** 19 quick 1–10 questions on mind and body (mood, stress, anxiety, focus, connection, purpose, daylight, screens, sleep, energy, movement, stamina, sitting, strength, diet, fruit and veg, digestion, water, pain), plus smoking and alcohol. Each tap gives instant feedback tied to a published study.
- **Symptoms:** an optional checklist of 32 symptoms across digestive, immune and breathing, allergy and skin, muscles and joints, head, and heart (e.g. constant burping, sneezing, constipation, heartburn). Tap to set mild, moderate or severe. Each has a research-based tip.
- **Lifespan estimate:** your average comes from the US SSA 2019 period life table for your age and sex. Each habit's effect comes from its study's hazard ratio, converted to years with the Gompertz law (shift = −ln(HR)/0.085) and read off the life table, with a 20% discount for overlapping habits. Pulse shows your estimate without protocols, the US average, your estimate today and your potential if you follow every protocol.
- **Daily checklist:** every protocol, body-map tip, symptom tip and stop-doing item can be checked off. Checks reset at midnight. Each check moves that habit 1/14 of the way toward ideal across a rolling 14-day window, so each item shows "+0.12 today" and "+1.55 yrs if kept up".
- **Body systems:** brain, heart, energy, gut, immune, muscles and joints, and connection are shown as pictures with a state (e.g. brain "On fire" with flames, battery "Drained", shield "Strong" with sparkles) instead of scores.
- **Describe it:** every scan question has an optional "Describe it" text box, and there is an "In your own words" box at the end. The doc reads what you write and replies with research-based advice. Notes are saved with each scan and can be edited.
- **Body map:** a front and back body diagram. Tap as many spots as you need, then set how bad each one is (1–10), what it feels like, how long it has lasted, and an optional description. Each area gets research-based self-care advice and a note on when to get it checked. Maps are saved with history, 30-day hotspots, edit and delete.
- **Pulse:** your lifespan estimate and range, body-system pictures, today's protocol ranked by years at stake, a "stop doing" list, the years each habit adds or costs, disease-risk estimates against an average adult.
- **Monthly goal:** raise your healthy-habit score by 3 / 5 / 10 / 15% this month, with a progress ring and your biggest lever.
- **Research Doc:** describe symptoms, pain or how you feel and get an instant, evidence-backed reply that uses your own numbers. It runs on the device, with no server.
- **Trends:** score and habit charts, a sparkline per signal, and a full history where you can edit or delete any scan.
- **Your data** stays in your browser's localStorage. You can export it as JSON, clear the chat or erase everything at any time.

Every estimate comes from the studies in `evidence.js` (Li 2018 *Circulation*, Wen 2011 *Lancet*, Doll 2004 *BMJ*, Holt-Lunstad 2010 *PLOS Med*, Prather 2015 *Sleep*, and others). The model applies those population-level effects as rough, capped estimates. **This app is not medical advice.**

## Run it

The app is plain static files with no build step. Open `index.html` on a phone, or host the repo with GitHub Pages (Settings → Pages → Deploy from branch → `main` / root). On a desktop, the app shows an "open on your phone" screen, with an option to preview it in a phone-sized frame.
