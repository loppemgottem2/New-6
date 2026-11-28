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
  movement:   { name: 'Movement',       hr: .61, study: 'arem2015' },
  fitness:    { name: 'Fitness',        hr: .80, study: 'kodama2009' },
  nutrition:  { name: 'Nutrition',      hr: .78, study: 'schwingshackl2018' },
  connection: { name: 'Connection',     hr: .775, study: 'holt2015' },
  calm:       { name: 'Stress & anxiety', hr: .77, study: 'russ2012' },
  strength:   { name: 'Strength',       hr: .83, study: 'momma2022' },
  purpose:    { name: 'Purpose',        hr: .83, study: 'cohen2016' },
  sitting:    { name: 'Sitting less',   hr: .84, study: 'patel2018' },
  mood:       { name: 'Optimism',       hr: .86, study: 'rozanski2019' },
  sleep:      { name: 'Sleep',          hr: .893, study: 'cappuccio2010' },
  hydration:  { name: 'Hydration',      hr: .91, study: 'dmitrieva2023' },
  focus:      { name: 'Focus' }, energy: { name: 'Energy' }, comfort: { name: 'Pain-free' },
  nature:     { name: 'Outdoors' }, screens: { name: 'Screen time' }, gut: { name: 'Digestion' },
  smoking:    { name: 'Smoke-free', study: 'jha2013' },
  alcohol:    { name: 'Alcohol',    study: 'wood2018' }
};
/* Hazard ratios for the lifestyle picks, and the average US adult's blended risk (already inside the life table). */
LF.PICK_HR = { smoking: { none: 1, some: 1.6, daily: 2.8, avg: 1.2 }, alcohol: { 0: 1, 1: 1, 2: 1, 3: 1.05, 4: 1.2, avg: 1.03 } };
/* US Social Security Administration period life table (2019, pre-pandemic): remaining life expectancy by age. */
LF.LIFE_TABLE = {
  ages:   [0, 10, 20, 30, 40, 50, 60, 70, 80, 90, 100, 110],
  male:   [76.2, 66.8, 57.1, 47.9, 38.8, 30.0, 21.9, 14.7, 8.7, 4.4, 2.2, 1.2],
  female: [81.1, 71.6, 61.7, 52.0, 42.4, 33.2, 24.6, 16.7, 9.9, 4.9, 2.4, 1.3]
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

  { id: 'anxiety', group: 'mind', factor: 'calm', invert: true, label: 'Anxiety', ask: 'Worry or anxiety today', lo: 'None', hi: 'Intense',
    insight: {
      bad: ['High anxiety. Try 5 minutes of slow breathing (4 s in, 6 s out). Mindfulness programs measurably reduce anxiety.', 'goyal2014'],
      ok: ['Some anxiety is normal. Regular exercise is one of the best-proven ways to reduce it.', 'singh2023'],
      good: ['Low anxiety protects your sleep, heart and immune system.', 'russ2012'] } },
  { id: 'outdoors', group: 'mind', factor: 'nature', label: 'Outdoors', ask: 'Time outside in daylight (1 = none, 10 = 2 h+)', lo: 'None', hi: '2 h+',
    insight: {
      bad: ['Barely outside today. 120 min a week in nature is linked to better health, and morning daylight anchors your sleep clock.', 'white2019'],
      ok: ['Aim for 20 min outside a day. That adds up to the 120-minute weekly sweet spot.', 'white2019'],
      good: ['Great. Regular time outdoors is linked to better mood and health.', 'white2019'] } },
  { id: 'screens', group: 'mind', factor: 'screens', invert: true, label: 'Screen time', ask: 'Leisure screen time (1 = under 1 h, 10 = 8 h+)', lo: 'Little', hi: '8 h+',
    insight: {
      bad: ['Heavy screen time crowds out sleep and movement. Set a screens-off time 1 hour before bed.', 'hale2015'],
      ok: ['Moderate. Keep screens out of the bedroom to protect your sleep.', 'hale2015'],
      good: ['Low screen time leaves more room for sleep, movement and people.', null] } },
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
  { id: 'fitness', group: 'body', factor: 'fitness', label: 'Stamina', ask: 'How easy are 2 flights of stairs? (1 = very hard, 10 = easy)', lo: 'Very hard', hi: 'Easy',
    insight: {
      bad: ['Low fitness is one of the strongest predictors of early death, but it improves within weeks. Start with brisk walks and taking the stairs.', 'mandsager2018'],
      ok: ['Each step up in fitness lowers mortality about 13%. Add 1–2 harder cardio sessions a week.', 'kodama2009'],
      good: ['High fitness is linked to the lowest mortality of any group studied.', 'mandsager2018'] } },
  { id: 'sitting', group: 'body', factor: 'sitting', invert: true, label: 'Sitting', ask: 'Time sitting today (1 = under 4 h, 10 = 10 h+)', lo: '< 4 h', hi: '10 h+',
    insight: {
      bad: ['Long sitting raises mortality risk, but 60–75 min a day of moderate activity cancels it out. Stand and move every hour.', 'ekelund2016'],
      ok: ['Break up sitting every 30–60 minutes with 2–3 minutes of movement.', 'patel2018'],
      good: ['Low sitting time. Good for your circulation and metabolism.', 'patel2018'] } },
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
  { id: 'produce', group: 'body', factor: 'nutrition', label: 'Fruit & veg', ask: 'Servings today (1 = none, 10 = 5+)', lo: 'None', hi: '5+',
    insight: {
      bad: ['Little fruit or veg today. About 5 servings a day is linked to 13% lower mortality.', 'wang2021'],
      ok: ['Add one more serving. 2 fruit plus 3 veg is the sweet spot.', 'wang2021'],
      good: ['Five a day reached. That is linked to lower heart disease, cancer and respiratory death.', 'wang2021'] } },
  { id: 'digestion', group: 'body', factor: 'gut', label: 'Digestion', ask: 'How your gut feels (1 = upset, 10 = smooth)', lo: 'Upset', hi: 'Smooth',
    insight: {
      bad: ['Upset gut today. Note what you ate, eat more slowly, and tick any symptoms below for specific tips.', null],
      ok: ['Fiber (25–30 g a day), water and daily movement keep digestion regular.', 'chey2021'],
      good: ['Smooth digestion. Fiber-rich food keeps it that way.', null] } },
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
  movement:   { do: 'Do a 20-min brisk walk or ride: breathing harder, but still able to talk.', stop: 'Driving or taking the elevator for short trips you could walk.', study: 'arem2015' },
  fitness:    { do: 'Take the stairs today, and do one 10-minute session that gets you out of breath.', stop: 'Avoiding anything that makes you breathe hard.', study: 'kodama2009' },
  sitting:    { do: 'Set an hourly reminder: stand up and walk for 2–3 minutes.', stop: 'Sitting for hours without a break.', study: 'patel2018' },
  nature:     { do: 'Get 20 minutes outside in daylight, ideally in the morning.', stop: 'Staying indoors all day.', study: 'white2019' },
  screens:    { do: 'Set a screens-off time 1 hour before bed.', stop: 'Scrolling in bed.', study: 'hale2015' },
  strength:   { do: '2 rounds of 10 squats, 10 push-ups and a 30-sec plank. About 8 minutes.', stop: 'Skipping strength work entirely.', study: 'momma2022' },
  nutrition:  { do: 'Add a portion of legumes or a handful of nuts, plus one extra serving of fruit or veg.', stop: 'Ultra-processed snacks and sugary drinks.', study: 'schwingshackl2018' },
  sleep:      { do: 'Lights out 30 min earlier, and wake at the same time every day.', stop: 'Screens in bed, and caffeine after 2 pm.', study: 'cappuccio2010' },
  hydration:  { do: 'Drink 2 full glasses of water before noon.', stop: 'Replacing water with sugary or energy drinks.', study: 'dmitrieva2023' },
  connection: { do: 'Call or meet one person you care about today.', stop: 'Cancelling plans and withdrawing.', study: 'holt2015' },
  calm:       { do: '5 minutes of slow breathing: 4 seconds in, 6 seconds out.', stop: 'Doom-scrolling news before bed.', study: 'goyal2014' },
  mood:       { do: 'Write down 3 things that went well today, and why.', stop: 'Ruminating alone. Get up and change your surroundings.', study: 'rozanski2019' },
  purpose:    { do: 'Finish one task today that genuinely matters to you.', stop: 'Spending the whole day reacting to other people.', study: 'cohen2016' },
  smoking:    { do: 'Set a quit date this week and use nicotine replacement or a stop-smoking service.', stop: 'Smoking and vaping, the largest avoidable loss of life-years.', study: 'jha2013' },
  alcohol:    { do: 'Make 3 or more days a week alcohol-free.', stop: 'Drinking more than about 7 drinks a week.', study: 'wood2018' }
};

/* Extra studies used by the body map. */
Object.assign(LF.STUDIES, {
  ssa2019: { cite: 'US Social Security Administration, Period Life Table 2019', finding: 'Official US life expectancy by exact age and sex. Life Force uses it as your average baseline: years remaining for someone your age and sex.' },
  arem2015: { cite: 'Arem et al., JAMA Internal Medicine 2015', finding: 'In 661,000 adults, 1–2× the recommended activity was linked to 31% lower mortality and 3–5× to 39% lower, compared with no leisure activity.' },
  kodama2009: { cite: 'Kodama et al., JAMA 2009', finding: 'Each 1-MET increase in cardiorespiratory fitness was linked to 13% lower all-cause mortality.' },
  schwingshackl2018: { cite: 'Schwingshackl et al., J Acad Nutr Diet 2018', finding: 'Diets scoring highest on quality indices (HEI, AHEI, DASH) were linked to 22% lower all-cause mortality than the lowest-scoring diets.' },
  holt2015: { cite: 'Holt-Lunstad et al., Perspect Psychol Sci 2015', finding: 'Social isolation was linked to 29% higher mortality, loneliness to 26% and living alone to 32%.' },
  rozanski2019: { cite: 'Rozanski et al., JAMA Network Open 2019', finding: 'Optimism was linked to 35% fewer cardiovascular events and 14% lower all-cause mortality.' },
  cohen2016: { cite: 'Cohen et al., Psychosomatic Medicine 2016', finding: 'A higher sense of purpose in life was linked to 17% lower all-cause mortality.' },
  patel2018: { cite: 'Patel et al., American Journal of Epidemiology 2018', finding: 'Sitting 6+ hours a day of leisure time, versus under 3 hours, was linked to 19% higher mortality.' },
  jha2013: { cite: 'Jha et al., NEJM 2013', finding: 'Smokers lost at least 10 years of life expectancy. Quitting before 40 avoided about 90% of the excess risk.' },
  singh2023: { cite: 'Singh et al., Br J Sports Med 2023', finding: 'An umbrella review of 97 reviews found physical activity highly effective at reducing depression, anxiety and distress.' },
  hale2015: { cite: 'Hale & Guan, Sleep Medicine Reviews 2015', finding: 'Screen time was linked to later bedtimes and shorter sleep in about 90% of the studies reviewed.' },
  halmos2014: { cite: 'Halmos et al., Gastroenterology 2014', finding: 'A low-FODMAP diet reduced IBS symptoms, including bloating and gas, compared with a typical diet.' },
  kaltenbach2006: { cite: 'Kaltenbach et al., Archives of Internal Medicine 2006', finding: 'For reflux, raising the head of the bed and losing excess weight improved symptoms. Late meals worsened night reflux.' },
  chey2021: { cite: 'Chey et al., American Journal of Gastroenterology 2021', finding: 'Two green kiwifruit a day, prunes and psyllium all increased bowel movements in constipation. Kiwi had the fewest side effects.' },
  ernst2000: { cite: 'Ernst & Pittler, British Journal of Anaesthesia 2000', finding: 'A systematic review found ginger more effective than placebo for nausea and vomiting.' },
  hermelingmeier2012: { cite: 'Hermelingmeier et al., Am J Rhinol Allergy 2012', finding: 'Saline nasal irrigation improved allergic rhinitis symptoms in adults and children.' },
  abuelgasim2021: { cite: 'Abuelgasim et al., BMJ Evidence-Based Medicine 2021', finding: 'Honey improved cough frequency and severity in upper respiratory infections better than usual care.' },
  hallegraeff2012: { cite: 'Hallegraeff et al., Journal of Physiotherapy 2012', finding: 'Stretching the calves and hamstrings before bed reduced the frequency and severity of night leg cramps.' },
  qaseem2017: { cite: 'Qaseem et al. (ACP guideline), Annals of Internal Medicine 2017', finding: 'For low back pain, heat, massage, acupuncture and spinal manipulation are first-line options. For chronic pain, exercise, rehabilitation, mindfulness, yoga and tai chi are recommended before medication.' },
  hayden2021: { cite: 'Hayden et al., Cochrane Review 2021', finding: 'Exercise therapy reduced pain in chronic low back pain compared with no treatment or usual care.' },
  fransen2015: { cite: 'Fransen et al., Cochrane Review 2015', finding: 'Land-based exercise reduced knee osteoarthritis pain and improved physical function.' },
  gross2015: { cite: 'Gross et al., Cochrane Review 2015', finding: 'Specific neck, shoulder and shoulder-blade strengthening and stretching exercises reduced chronic neck pain.' },
  spigt2012: { cite: 'Spigt et al., Family Practice 2012', finding: 'In headache sufferers, drinking about 1.5 L more water a day improved headache-related quality of life.' }
});

/* Body-map regions: research-based self-care plus when to get it checked. */
LF.REGIONS = {
  head:      { front: 'Head', back: 'Back of head', study: 'spigt2012',
    tips: ['Drink 2 glasses of water. In a trial, extra water improved headache quality of life.', 'Check the common triggers: short sleep, long screen time, skipped meals and caffeine swings.', 'Relax your jaw and shoulders. A 10-minute walk outside often eases tension headaches.'],
    stop: 'Skipping meals and long unbroken screen sessions.',
    check: 'Worth seeing a doctor if headaches are new for you, getting more frequent, or come with vision changes.' },
  neck:      { front: 'Neck', back: 'Back of neck', study: 'gross2015',
    tips: ['Specific neck and shoulder-blade strengthening exercises reduce neck pain.', 'Raise your screen to eye level and take a posture break every 30 minutes.', '15 minutes of heat can relax tight muscles.'],
    stop: 'Looking down at your phone for long stretches. Hold it at eye height.',
    check: 'See a doctor if it spreads into your arm with numbness or weakness.' },
  shoulder:  { front: 'Shoulder', back: 'Shoulder', study: null,
    tips: ['Keep it moving within comfort: pendulum swings and wall slides.', 'Strengthen the rotator cuff with a light resistance band 3 times a week.', 'Try not to sleep on the sore side.'],
    stop: 'Sleeping on the sore shoulder, or lifting it overhead again and again.',
    check: 'See a doctor or physio if you cannot lift your arm, or it has not improved in 2–3 weeks.' },
  chest:     { front: 'Chest', back: 'Chest', study: null,
    tips: ['Chest-wall muscle pain often comes from strain, coughing or posture. Gentle stretching and heat can help.'],
    stop: 'Ignoring chest pain and hoping it goes away on its own.',
    check: 'Chest pain should be checked by a doctor promptly to rule out heart or lung causes.' },
  upperback: { front: 'Upper back', back: 'Upper back', study: 'qaseem2017',
    tips: ['Rows, band pull-aparts and upper-back extensions build strength and loosen stiffness.', 'Set an hourly reminder to reset your posture.', 'Heat and massage give short-term relief.'],
    stop: 'Hunching over a laptop or phone for hours without a break.',
    check: 'See a doctor if it comes with fever, weight loss, or night pain that does not ease.' },
  abdomen:   { front: 'Stomach', back: 'Stomach', study: null,
    tips: ['Note what you ate. Food, fiber and stress all affect the gut.', 'Increase fiber gradually and drink more water.', 'A slow walk after meals helps digestion.'],
    stop: 'Big late-night meals and eating fast.',
    check: 'See a doctor if pain is severe or persistent, or comes with fever, vomiting, blood or weight loss.' },
  lowerback: { front: 'Lower back', back: 'Lower back', study: 'qaseem2017',
    tips: ['Keep moving. For most back pain, staying active beats bed rest.', 'Heat, massage and spinal manipulation are first-line options in medical guidelines.', 'If it has lasted over 3 months, exercise therapy, yoga and tai chi have the strongest evidence.'],
    stop: 'Bed rest, and sitting for hours without getting up.',
    check: 'See a doctor if you have leg weakness, numbness around the groin, bladder changes or fever, or if it followed a fall.' },
  hip:       { front: 'Hip', back: 'Glute / hip', study: null,
    tips: ['Glute bridges and side-lying leg raises strengthen the muscles that support your hips.', 'Break up long sitting and walk on flat ground.', 'Hip arthritis pain responds well to regular exercise therapy.'],
    stop: 'Sitting for long periods with your legs crossed.',
    check: 'See a doctor if you cannot put weight on it, or it followed a fall.' },
  arm:       { front: 'Arm / elbow', back: 'Arm / elbow', study: null,
    tips: ['Rest from the movement that hurts, but do not stop moving altogether.', 'Gradual loading with light weights helps tendon pain recover.'],
    stop: 'Repeating the movement that hurts without breaks.',
    check: 'See a doctor if there is swelling, a visible deformity or numbness.' },
  wrist:     { front: 'Wrist & hand', back: 'Wrist & hand', study: null,
    tips: ['Take a micro-break from typing or your phone every 30 minutes.', 'Keep your wrists straight. Check your keyboard and mouse height.', 'Nerve-glide and tendon-glide exercises can ease symptoms.'],
    stop: 'Typing or scrolling for long stretches with bent wrists.',
    check: 'See a doctor if finger numbness or tingling keeps coming back. It can be carpal tunnel.' },
  thigh:     { front: 'Thigh', back: 'Hamstring', study: null,
    tips: ['Gentle stretching and foam rolling help muscle soreness.', 'Ease back into activity, increasing load about 10% a week.'],
    stop: 'Jumping straight back into hard training at full intensity.',
    check: 'See a doctor if the leg is swollen, warm and red.' },
  knee:      { front: 'Knee', back: 'Back of knee', study: 'fransen2015',
    tips: ['Exercise therapy reduces knee pain and improves function.', 'Strengthen your quads with straight-leg raises, wall sits and step-ups.', 'Cycling and swimming are gentle on the knee.'],
    stop: 'Avoiding all movement. Gentle strengthening protects the knee.',
    check: 'See a doctor if it locks, gives way or swells a lot.' },
  calf:      { front: 'Shin', back: 'Calf', study: null,
    tips: ['Do calf raises and stretches twice a day.', 'For cramps: drink water and eat magnesium-rich foods (nuts, beans, greens).'],
    stop: 'Running or training without warming up and stretching first.',
    check: 'See a doctor promptly if one calf is swollen, warm and tender.' },
  foot:      { front: 'Foot & ankle', back: 'Heel & ankle', study: null,
    tips: ['Stretch your calf and the sole of your foot before getting out of bed.', 'Wear supportive shoes and avoid going barefoot on hard floors.', 'Roll your foot on a frozen water bottle for 10 minutes.'],
    stop: 'Walking barefoot on hard floors, or wearing flat, unsupportive shoes.',
    check: 'See a doctor if you cannot walk on it, or it feels numb.' }
};
LF.PAIN_TYPES = ['Aching', 'Sharp', 'Burning', 'Throbbing', 'Stiff', 'Numb / tingling'];
LF.PAIN_DURS = [['days', 'Days'], ['weeks', 'Weeks'], ['months', 'Months+']];

/* Things to stop when these signals are low (factors without a lifespan effect). */
LF.STOPS = {
  focus: 'Checking your phone during focused work. Every notification breaks concentration.',
  energy: 'Relying on late-day caffeine to push through tiredness.',
  comfort: 'Pushing through sharp pain, or staying in bed all day. Both slow recovery.'
};

/* Symptom checklist: grouped by body system, each with a research-based tip. */
LF.SYM_GROUPS = [['gut', 'Digestive'], ['immune', 'Immune & breathing'], ['skin', 'Allergy & skin'], ['msk', 'Muscles & joints'], ['neuro', 'Head & general'], ['heart', 'Heart & other']];
LF.SYMPTOMS = [
  { id: 'bloating', g: 'gut', label: 'Bloating', tip: 'Eat more slowly and cut fizzy drinks. If it happens regularly, a 2–6 week low-FODMAP trial helps many people.', st: 'halmos2014', stop: 'Fizzy drinks and eating in a rush.' },
  { id: 'burping', g: 'gut', label: 'Constant burping', tip: 'Frequent burping is usually swallowed air. Eat slowly with your mouth closed, and skip gum, straws and fizzy drinks.', st: null, stop: 'Chewing gum, using straws and gulping food.' },
  { id: 'heartburn', g: 'gut', label: 'Heartburn / reflux', tip: 'Finish eating 3 hours before bed and raise the head of your bed. Both reduce night reflux.', st: 'kaltenbach2006', stop: 'Eating big meals within 3 hours of bedtime.' },
  { id: 'constipation', g: 'gut', label: 'Constipation', tip: 'Two kiwifruit a day, prunes or psyllium all improved constipation in a trial. Add water and daily walks.', st: 'chey2021', stop: 'Ignoring the urge to go, and low-fiber days.' },
  { id: 'diarrhea', g: 'gut', label: 'Diarrhea', tip: 'Replace fluids and salts (oral rehydration drinks or broth). Get checked if it lasts over 2 days, or comes with fever or blood.', st: null },
  { id: 'gas', g: 'gut', label: 'Gas', tip: 'Common triggers are beans, onions, sugar-free sweeteners (sorbitol) and dairy if you are lactose intolerant. Note what you ate.', st: 'halmos2014' },
  { id: 'nausea', g: 'gut', label: 'Nausea', tip: 'Ginger (about 1 g a day: tea or capsules) reduced nausea in trials. Eat small, bland meals.', st: 'ernst2000' },
  { id: 'stomachache', g: 'gut', label: 'Stomach pain', tip: 'Mark it on the body map so I can track it. Get checked if it is severe, persistent or comes with fever.', st: null },
  { id: 'sneezing', g: 'immune', label: 'Sneezing', tip: 'Frequent sneezing with itchy eyes suggests allergies. Saline nasal rinses reduce symptoms. Keep windows shut on high-pollen days.', st: 'hermelingmeier2012' },
  { id: 'nose', g: 'immune', label: 'Runny / stuffy nose', tip: 'Saline nasal rinses clear congestion and improve allergy symptoms.', st: 'hermelingmeier2012' },
  { id: 'throat', g: 'immune', label: 'Sore throat', tip: 'Warm drinks with honey and salt-water gargles. Most sore throats clear within a week.', st: 'abuelgasim2021' },
  { id: 'cough', g: 'immune', label: 'Cough', tip: 'Honey eased cough frequency and severity better than usual care in a review of trials.', st: 'abuelgasim2021' },
  { id: 'fever', g: 'immune', label: 'Fever / chills', tip: 'Rest and fluids. Get checked if it is over 39.4°C / 103°F or lasts more than 3 days.', st: null },
  { id: 'sick', g: 'immune', label: 'Getting sick often', tip: 'Sleeping 7+ hours and keeping stress down both cut infection risk.', st: 'prather2015', stop: 'Short nights when you feel run down.' },
  { id: 'breath', g: 'immune', label: 'Short of breath', tip: 'If it is new or getting worse, get it checked by a doctor.', st: null },
  { id: 'eyes', g: 'skin', label: 'Itchy / watery eyes', tip: 'Cool compresses help, and an over-the-counter antihistamine may too. Ask a pharmacist.', st: null },
  { id: 'rash', g: 'skin', label: 'Rash / hives', tip: 'Note any new foods, soaps or medicines. Get checked if it spreads or blisters.', st: null },
  { id: 'itchy', g: 'skin', label: 'Dry / itchy skin', tip: 'Moisturize right after showering, and keep showers short and lukewarm.', st: null, stop: 'Long, hot showers.' },
  { id: 'joints', g: 'msk', label: 'Joint pain', tip: 'Exercise therapy reduces arthritis pain. Mark the exact spot on the body map.', st: 'fransen2015' },
  { id: 'stiff', g: 'msk', label: 'Muscle stiffness', tip: 'Gentle mobility and a short walk loosen stiff muscles better than staying still.', st: null },
  { id: 'cramps', g: 'msk', label: 'Muscle cramps', tip: 'Stretching your calves and hamstrings before bed reduced night cramps in a trial. Stay hydrated.', st: 'hallegraeff2012' },
  { id: 'swelling', g: 'msk', label: 'Swelling', tip: 'Raise the swollen area. Get checked if one leg is swollen, warm and red.', st: null },
  { id: 'headache', g: 'neuro', label: 'Headache', tip: 'Drink 2 glasses of water and check sleep, screens and skipped meals.', st: 'spigt2012', stop: 'Skipping meals and water on busy days.' },
  { id: 'dizzy', g: 'neuro', label: 'Dizziness', tip: 'Stand up slowly and drink water. Get checked if it happens often.', st: null },
  { id: 'fatigue', g: 'neuro', label: 'Constant tiredness', tip: 'If it lasts weeks despite good sleep, ask a doctor about blood tests (iron, thyroid, B12, vitamin D).', st: null },
  { id: 'fog', g: 'neuro', label: 'Brain fog', tip: 'Brain fog usually follows short sleep. Protect 7–9 hours and get daylight in the morning.', st: 'cappuccio2010' },
  { id: 'tingling', g: 'neuro', label: 'Tingling / numbness', tip: 'This can mean an irritated nerve. Get it checked if it spreads or comes with weakness.', st: null },
  { id: 'appetite', g: 'neuro', label: 'Poor appetite', tip: 'Try small, frequent meals. Get checked if it lasts with weight loss.', st: null },
  { id: 'sweats', g: 'neuro', label: 'Night sweats', tip: 'Keep your room cool. Get checked if it persists or comes with weight loss.', st: null },
  { id: 'snoring', g: 'neuro', label: 'Loud snoring', tip: 'Loud snoring with daytime tiredness can be sleep apnea. It is worth a sleep check.', st: null },
  { id: 'palpitations', g: 'heart', label: 'Racing heartbeat', tip: 'Cut back on caffeine and alcohol and protect your sleep. Get checked if it is frequent or comes with dizziness.', st: null, stop: 'Energy drinks and lots of coffee.' },
  { id: 'urination', g: 'heart', label: 'Peeing a lot', tip: 'Watch caffeine and evening fluids. Get checked if it comes with strong thirst or weight loss (blood sugar).', st: null }
];
LF.SEVERITY = ['', 'Mild', 'Moderate', 'Severe'];

/* Body systems shown as pictures. f = factor weights, sym = symptom groups that count against it. */
LF.SYSTEMS = [
  { id: 'brain',  name: 'Brain & mood',     f: { mood: 1, calm: 1.2, focus: .8, purpose: .6, nature: .4, screens: .4 }, sym: ['neuro'], states: ['On fire', 'Frazzled', 'Steady', 'Clear & calm'] },
  { id: 'heart',  name: 'Heart',            f: { movement: 1, fitness: 1, nutrition: .8, sitting: .6, calm: .4, smoking: 1.2, alcohol: .5 }, sym: ['heart'], states: ['Under strain', 'Working hard', 'Steady', 'Strong'] },
  { id: 'energy', name: 'Energy',           f: { sleep: 1.2, energy: 1, hydration: .6 }, sym: [], states: ['Drained', 'Running low', 'Steady', 'Charged'] },
  { id: 'gut',    name: 'Gut',              f: { gut: 1.4, nutrition: .6, hydration: .4 }, sym: ['gut'], states: ['Upset', 'Unsettled', 'Steady', 'Happy'] },
  { id: 'immune', name: 'Immune system',    f: { sleep: 1, calm: .7, nutrition: .6, movement: .5 }, sym: ['immune', 'skin'], states: ['Weakened', 'Under pressure', 'Steady', 'Strong'] },
  { id: 'joints', name: 'Muscles & joints', f: { strength: 1, comfort: 1.2, movement: .6 }, sym: ['msk'], map: true, states: ['Aching', 'Stiff', 'Steady', 'Strong'] },
  { id: 'social', name: 'Connection',       f: { connection: 1 }, sym: [], states: ['Isolated', 'A bit distant', 'Steady', 'Connected'] }
];
