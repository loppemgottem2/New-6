/* Life Force — evidence base.
 * Every number the app shows is derived from the population studies below.
 * Effects are associations from large cohorts / trials / meta-analyses, applied
 * as rough, capped estimates. They are not a diagnosis or medical advice.
 */
window.LF = window.LF || {};

LF.STUDIES = {
  li2018: { cite: 'Li et al., Circulation 2018', finding: 'Five low-risk habits (no smoking, healthy weight, 30+ min/day of activity, moderate alcohol, a quality diet) were linked to 14.0 extra years of life expectancy at 50 for women and 12.2 for men.' },
  wen2011: { cite: 'Wen et al., The Lancet 2011', finding: '15 minutes a day of moderate exercise was linked to 14% lower all-cause mortality and about 3 extra years of life.' },
  paluch2022: { cite: 'Paluch et al., Lancet Public Health 2022', finding: 'Over-60s walking 6,000–8,000 steps a day, and under-60s walking 8,000–10,000, had 40–53% lower mortality than people with the lowest step counts.' },
  ekelund2016: { cite: 'Ekelund et al., The Lancet 2016', finding: '60–75 minutes a day of moderate activity appeared to cancel out the higher death risk that comes with long sitting time.' },
  mandsager2018: { cite: 'Mandsager et al., JAMA Network Open 2018', finding: 'Low cardiorespiratory fitness carried a mortality risk comparable to, or greater than, smoking, diabetes and heart disease.' },
  momma2022: { cite: 'Momma et al., Br J Sports Med 2022', finding: '30–60 minutes a week of muscle-strengthening activity was linked to 10–20% lower all-cause, cardiovascular and cancer mortality.' },
  lauersen2014: { cite: 'Lauersen et al., Br J Sports Med 2014', finding: 'Strength training cut sports injuries to under a third and overuse injuries by almost half.' },
  fadnes2022: { cite: 'Fadnes et al., PLOS Medicine 2022', finding: 'Switching from a typical Western diet to an optimized one (more legumes, whole grains and nuts; less red and processed meat) at age 20 could add about 10.7 years for women and 13 for men, and about 8 years if started at 60.' },
  estruch2018: { cite: 'Estruch et al. (PREDIMED), NEJM 2018', finding: 'A Mediterranean diet with extra olive oil or nuts led to about 30% fewer heart attacks, strokes and cardiovascular deaths.' },
  lane2024: { cite: 'Lane et al., BMJ 2024', finding: 'An umbrella review found heavy ultra-processed food intake linked to about 50% higher risk of cardiovascular death and 48–53% higher risk of anxiety and common mental disorders.' },
  wang2021: { cite: 'Wang et al., Circulation 2021', finding: 'About 5 servings of fruit and vegetables a day was linked to 13% lower all-cause mortality.' },
  cappuccio2010: { cite: 'Cappuccio et al., Sleep 2010', finding: 'Habitually sleeping less than about 6 hours a night was linked to a 12% higher risk of death.' },
  cappuccio2011: { cite: 'Cappuccio et al., Eur Heart J 2011', finding: 'Short sleep was linked to a 48% higher risk of developing or dying from coronary heart disease.' },
  prather2015: { cite: 'Prather et al., Sleep 2015', finding: 'People sleeping under 6 hours were 4.2× more likely to catch a cold after virus exposure than those sleeping over 7 hours.' },
  baglioni2011: { cite: 'Baglioni et al., J Affective Disorders 2011', finding: 'Insomnia roughly doubled the risk of later developing depression.' },
  cohen1991: { cite: 'Cohen et al., NEJM 1991', finding: 'The more psychological stress people reported, the more likely they were to catch a cold after virus exposure.' },
  russ2012: { cite: 'Russ et al., BMJ 2012', finding: 'Even mild psychological distress was linked to about 20% higher mortality.' },
  goyal2014: { cite: 'Goyal et al., JAMA Internal Medicine 2014', finding: 'Mindfulness meditation programs gave moderate improvements in anxiety, depression and pain.' },
  holt2010: { cite: 'Holt-Lunstad et al., PLOS Medicine 2010', finding: 'People with strong social relationships had about 50% higher odds of survival, an effect comparable to quitting smoking.' },
  lee2019: { cite: 'Lee et al., PNAS 2019', finding: 'The most optimistic people lived 11–15% longer on average and had higher odds of reaching 85.' },
  alimujiang2019: { cite: 'Alimujiang et al., JAMA Network Open 2019', finding: 'People with the weakest sense of life purpose had about 2.4× the all-cause mortality of those with the strongest.' },
  pearce2022: { cite: 'Pearce et al., JAMA Psychiatry 2022', finding: 'Half the recommended activity (2.5 h of brisk walking a week) was linked to 18% lower depression risk; the full amount, to 25% lower.' },
  noetel2024: { cite: 'Noetel et al., BMJ 2024', finding: 'Walking or jogging, yoga and strength training were among the most effective treatments for depression.' },
  white2019: { cite: 'White et al., Scientific Reports 2019', finding: 'Spending 120+ minutes a week in nature was linked to clearly better health and wellbeing.' },
  doll2004: { cite: 'Doll et al., BMJ 2004', finding: 'Smoking cost about 10 years of life. Quitting at 30 won back about 10 years, at 40 about 9, at 50 about 6 and at 60 about 3.' },
  wood2018: { cite: 'Wood et al., The Lancet 2018', finding: 'Mortality rose above about 100 g of alcohol a week (around 7 US drinks). 200–350 g a week meant 1–2 fewer years of life expectancy at 40; over 350 g, 4–5 fewer.' },
  dmitrieva2023: { cite: 'Dmitrieva et al., eBioMedicine 2023', finding: 'Adults with higher serum sodium (a marker of low fluid intake) had up to 39% higher risk of chronic disease and an older biological age.' },
  psc2009: { cite: 'Prospective Studies Collaboration, The Lancet 2009', finding: 'A BMI of 30–35 cut median survival by 2–4 years, and a BMI of 40–45 by 8–10 years.' },
  smith2016: { cite: 'Smith et al., Diabetologia 2016', finding: '150 minutes a week of activity was linked to 26% lower type 2 diabetes risk.' },
  moore2016: { cite: 'Moore et al., JAMA Internal Medicine 2016', finding: 'More leisure-time activity was linked to lower risk of 13 types of cancer.' },
  livingston2024: { cite: 'Livingston et al., Lancet Commission 2024', finding: 'About 45% of dementia cases could potentially be prevented by tackling 14 modifiable risk factors.' }
};

/* Lifespan factors. `years` = the maximum swing (±) versus an average adult,
 * before scaling by how much life is still ahead. */
LF.FACTORS = {
  movement:   { name: 'Movement',        years: 3.0, study: 'wen2011' },
  nutrition:  { name: 'Nutrition',       years: 3.0, study: 'fadnes2022' },
  connection: { name: 'Connection',      years: 2.0, study: 'holt2010' },
  sleep:      { name: 'Sleep',           years: 1.5, study: 'cappuccio2010' },
  mood:       { name: 'Optimism',        years: 1.5, study: 'lee2019' },
  strength:   { name: 'Strength',        years: 1.2, study: 'momma2022' },
  purpose:    { name: 'Purpose',         years: 1.2, study: 'alimujiang2019' },
  calm:       { name: 'Stress control',  years: 1.0, study: 'russ2012' },
  hydration:  { name: 'Hydration',       years: 0.5, study: 'dmitrieva2023' },
  focus:      { name: 'Focus',           years: 0 },
  energy:     { name: 'Energy',          years: 0 },
  comfort:    { name: 'Pain-free',       years: 0 },
  smoking:    { name: 'Smoke-free',      years: 10, study: 'doll2004' },
  alcohol:    { name: 'Alcohol',         years: 4.4, study: 'wood2018' }
};

/* Each question: 1–10. `invert` = a higher answer is worse. */
LF.QUESTIONS = [
  { id: 'mood', group: 'mind', factor: 'mood', label: 'Mood', ask: 'Overall mood right now', lo: 'Low', hi: 'Great',
    insight: {
      bad: ['Low mood is a signal, not a verdict. The fastest evidence-backed lift is a 10–20 min brisk walk, preferably outside. In trials, exercise rivals standard treatments for depression.', 'noetel2024'],
      ok: ['Solid baseline. Optimism can be trained: writing down three good things each night is a cheap way to push it up.', 'lee2019'],
      good: ['High mood protects you: the most optimistic people live 11–15% longer on average.', 'lee2019'] } },
  { id: 'stress', group: 'mind', factor: 'calm', invert: true, label: 'Stress', ask: 'How stressed are you?', lo: 'Calm', hi: 'Overloaded',
    insight: {
      bad: ['High stress weakens your immune defenses and is linked to higher mortality. Do this now: 5 slow breaths, 4 seconds in and 6 seconds out.', 'cohen1991'],
      ok: ['Manageable. A daily 10-minute mindfulness block measurably lowers anxiety.', 'goyal2014'],
      good: ['A calm nervous system means better immunity, sleep and heart health. Protect it.', 'russ2012'] } },
  { id: 'focus', group: 'mind', factor: 'focus', label: 'Focus', ask: 'Mental clarity & focus', lo: 'Foggy', hi: 'Sharp',
    insight: {
      bad: ['Brain fog usually tracks sleep debt, dehydration and constant task-switching. Try one 25-min single-task block with your phone in another room.', 'cappuccio2010'],
      ok: ['Decent. Protect your first 90 minutes of the day from notifications to lift it further.', null],
      good: ['Sharp. Use this window for your hardest, highest-value task.', null] } },
  { id: 'connection', group: 'mind', factor: 'connection', label: 'Connection', ask: 'Feeling connected to people', lo: 'Isolated', hi: 'Close',
    insight: {
      bad: ['Isolation carries a mortality risk comparable to smoking. Message one person you like right now.', 'holt2010'],
      ok: ['Good. Strong ties raise survival odds by about 50%. Book one real, face-to-face conversation this week.', 'holt2010'],
      good: ['Your social life is one of the strongest longevity assets research has measured. Keep investing in it.', 'holt2010'] } },
  { id: 'purpose', group: 'mind', factor: 'purpose', label: 'Purpose', ask: 'Sense of purpose today', lo: 'Drifting', hi: 'Driven',
    insight: {
      bad: ['A weak sense of purpose is linked to higher mortality. Pick one small thing that matters to you today and finish it.', 'alimujiang2019'],
      ok: ['Tie today to something bigger: one task that moves a long-term goal forward.', 'alimujiang2019'],
      good: ['A strong sense of purpose is linked to markedly lower all-cause mortality.', 'alimujiang2019'] } },

  { id: 'sleep', group: 'body', factor: 'sleep', label: 'Sleep', ask: 'Last night (1 = under 5 h or broken, 10 = 8 h, deep)', lo: 'Wrecked', hi: 'Deep',
    insight: {
      bad: ['Under about 6 hours, you are 4.2× more likely to catch a cold after exposure. Tonight: screens off, and lights out 30 min earlier.', 'prather2015'],
      ok: ['Aim for 7–9 hours on a fixed schedule. Keeping the same times every night matters as much as total hours.', 'cappuccio2010'],
      good: ['Elite recovery. Sleeping this well helps your immunity, mood and metabolism.', 'prather2015'] } },
  { id: 'energy', group: 'body', factor: 'energy', label: 'Energy', ask: 'Physical energy', lo: 'Drained', hi: 'Charged',
    insight: {
      bad: ['Check the basics first: sleep, water and movement. For many people, a 10-minute walk lifts energy more than caffeine does.', null],
      ok: ['Steady. Get daylight within an hour of waking to anchor your energy rhythm.', null],
      good: ['Charged. Spend it on movement. Today is a good day to train.', null] } },
  { id: 'movement', group: 'body', factor: 'movement', label: 'Movement', ask: 'Activity today (1 = sat all day, 10 = 45+ min of sweat)', lo: 'Still', hi: 'Intense',
    insight: {
      bad: ['Even 15 min a day of moderate movement is linked to 14% lower mortality and about 3 extra years of life.', 'wen2011'],
      ok: ['Push toward 60–75 min a day of moderate activity. That is enough to cancel out the risk of sitting.', 'ekelund2016'],
      good: ['This is one of the highest-return habits there is: low fitness is as deadly as smoking.', 'mandsager2018'] } },
  { id: 'strength', group: 'body', factor: 'strength', label: 'Strength', ask: 'Strength training this week (1 = none, 10 = 3+ sessions)', lo: 'None', hi: '3+',
    insight: {
      bad: ['No strength work yet. 30–60 min a week of resistance training is linked to 10–20% lower mortality.', 'momma2022'],
      ok: ['Strength training cuts sports injuries to under a third. Add one more session.', 'lauersen2014'],
      good: ['Muscle is armor: lower injury risk, better metabolic health and more independence later in life.', 'lauersen2014'] } },
  { id: 'nutrition', group: 'body', factor: 'nutrition', label: 'Nutrition', ask: 'Food today (1 = junk / ultra-processed, 10 = whole foods)', lo: 'Junk', hi: 'Clean',
    insight: {
      bad: ['Ultra-processed food is linked to about 50% higher cardiovascular death risk. Swap your next snack for fruit, nuts or yogurt.', 'lane2024'],
      ok: ['In diet modelling, adding legumes, whole grains and nuts gave the biggest life-expectancy gains.', 'fadnes2022'],
      good: ['In a large trial, Mediterranean-style eating cut major cardiovascular events by about 30%.', 'estruch2018'] } },
  { id: 'hydration', group: 'body', factor: 'hydration', label: 'Hydration', ask: 'Water today (1 = barely, 10 = 2 L+)', lo: 'Dry', hi: '2 L+',
    insight: {
      bad: ['Chronically low fluid intake is linked to faster biological aging. Drink a full glass of water now.', 'dmitrieva2023'],
      ok: ['Keep a bottle in sight. People drink more when water is visible.', 'dmitrieva2023'],
      good: ['Well hydrated. That is linked to lower chronic disease risk and a younger biological age.', 'dmitrieva2023'] } },
  { id: 'pain', group: 'body', factor: 'comfort', invert: true, label: 'Pain', ask: 'Pain or soreness', lo: 'None', hi: 'Severe',
    insight: {
      bad: ['Significant pain: do not push through it. If it is new, severe or getting worse, see a clinician. For most back pain, gentle movement beats bed rest.', null],
      ok: ['Some soreness. Easy movement, sleep and protein speed up recovery.', null],
      good: ['Pain-free. A good day to load your body with training.', null] } }
];

LF.PICKS = [
  { id: 'smoking', label: 'Smoking / vaping', options: [ { v: 'none', l: 'Never' }, { v: 'some', l: 'Sometimes' }, { v: 'daily', l: 'Daily' } ],
    insight: { none: ['Smoke-free protects about 10 years of life, the largest single factor you control.', 'doll2004'],
               some: ['Even occasional smoking substantially raises heart and cancer risk. Quitting now wins back most of the lost years.', 'doll2004'],
               daily: ['Smoking costs about 10 years. Quitting before 40 recovers about 9 of them. This is your #1 lever.', 'doll2004'] } },
  { id: 'alcohol', label: 'Alcoholic drinks this week', options: [ { v: 0, l: '0' }, { v: 1, l: '1–3' }, { v: 2, l: '4–7' }, { v: 3, l: '8–14' }, { v: 4, l: '15+' } ],
    insight: { 0: ['Zero alcohol: no added risk. That is the cleanest setting there is.', 'wood2018'],
               1: ['Low intake. Below about 7 drinks a week, the mortality signal is small.', 'wood2018'],
               2: ['Close to the threshold (~7 drinks a week) where mortality starts climbing.', 'wood2018'],
               3: ['8–14 drinks a week is linked to 1–2 fewer years of life. Make 3 days alcohol-free.', 'wood2018'],
               4: ['15+ drinks a week is linked to 4–5 fewer years of life. Cutting back is a major lever.', 'wood2018'] } }
];

/* Disease risk model: each part = max relative risk reduction when that factor is optimal. */
LF.RISKS = [
  { id: 'cvd', name: 'Heart disease & stroke', study: 'estruch2018', parts: { movement: .30, nutrition: .30, sleep: .20, calm: .12, smoking: .50, alcohol: .10, strength: .08 } },
  { id: 't2d', name: 'Type 2 diabetes', study: 'smith2016', parts: { movement: .26, nutrition: .30, sleep: .20, strength: .15 } },
  { id: 'dep', name: 'Depression', study: 'pearce2022', parts: { movement: .25, connection: .30, sleep: .35, purpose: .15, nutrition: .10 } },
  { id: 'cancer', name: 'Cancer', study: 'moore2016', parts: { smoking: .45, movement: .15, nutrition: .15, alcohol: .15 } },
  { id: 'dementia', name: 'Dementia', study: 'livingston2024', parts: { movement: .20, connection: .20, smoking: .10, sleep: .10, alcohol: .08, calm: .08 } },
  { id: 'infection', name: 'Colds & infections', study: 'prather2015', parts: { sleep: .50, calm: .30, movement: .15, nutrition: .10 } }
];

/* Concrete actions per factor. */
LF.ACTIONS = {
  movement:   { do: 'Do a 20-min brisk walk or ride: breathing harder, but still able to talk.', stop: 'Sitting for more than an hour without moving.', study: 'wen2011' },
  strength:   { do: '2 rounds of 10 squats, 10 push-ups and a 30-sec plank. About 8 minutes.', stop: 'Skipping strength work entirely.', study: 'momma2022' },
  nutrition:  { do: 'Add a portion of legumes or a handful of nuts today.', stop: 'Ultra-processed snacks and sugary drinks.', study: 'fadnes2022' },
  sleep:      { do: 'Lights out 30 min earlier, and wake at the same time every day.', stop: 'Screens in bed, and caffeine after 2 pm.', study: 'cappuccio2010' },
  hydration:  { do: 'Drink 2 full glasses of water before noon.', stop: 'Replacing water with sugary or energy drinks.', study: 'dmitrieva2023' },
  connection: { do: 'Call or meet one person you care about today.', stop: 'Cancelling plans and withdrawing.', study: 'holt2010' },
  calm:       { do: '5 minutes of slow breathing: 4 seconds in, 6 seconds out.', stop: 'Doom-scrolling news before bed.', study: 'goyal2014' },
  mood:       { do: '10 minutes outside in daylight, moving.', stop: 'Ruminating alone. Get up and change your surroundings.', study: 'noetel2024' },
  purpose:    { do: 'Finish one task today that genuinely matters to you.', stop: 'Spending the whole day reacting to other people.', study: 'alimujiang2019' },
  smoking:    { do: 'Set a quit date this week and use nicotine replacement or a stop-smoking service.', stop: 'Smoking and vaping, the largest avoidable loss of life-years.', study: 'doll2004' },
  alcohol:    { do: 'Make 3 or more days a week alcohol-free.', stop: 'Drinking more than about 7 drinks a week.', study: 'wood2018' }
};
