// Content for the Solitude planner. Facts checked December 2026.
// Nothing personal belongs in this file. Dates that depend on a person's service come from tokens such as {E3}.
// Every id (plan steps, money steps, books) is a saved-progress key: never rename or reuse one. Add new items with new ids.
window.AS = (function () {

// Phases of the plan.
var PH = [
 { n: 1, t: 'Stabilize', r: 'Dec 2026 to Mar 2027', g: 'Kill the card, lock the routine, pass Security+.', w: 'Card at zero, $1,000 saved, Security+ passed, watch quals signed.' },
 { n: 2, t: 'Stack', r: 'Apr 2027 to {PRE}', g: 'Rank, certs, savings and school pile up while the Navy pays for them.', w: 'E-4, three certs, warfare pin, five figures saved, college credits started.' },
 { n: 3, t: 'Position', r: '{YRM} to {SEPM}', g: 'Line up the exit so there is no gap: job, claim, loan, SkillBridge.', w: 'Signed offer, VA claim filed, loan pre-approval, references in hand.' },
 { n: 4, t: 'Launch', r: '{SEPM} to {SEPY1}', g: 'First civilian job, first property, degree on the GI Bill.', w: 'Cleared job started, a 2 to 4 unit home bought and lived in.' },
 { n: 5, t: 'Compound', r: '{SEPY2} on', g: 'Raise income, add assets, keep options open.', w: 'A higher role or clearance, a year of rental history, steady investing.' }
];

// Plan steps, in date order. p: phase, m: month, d: exact date if there is one, auto: happens on its own.
// sm: months after the service start date, e: days from the separation date, em: months after it. Those replace m and d at run time.
var MS = [
 { p: 1, m: '2026-12', d: '2026-12-15', id: 'card1', t: 'Mid-December payday: the card gets paid first', s: 'Everything left after bills and spending money goes to the card. The Money tab shows the exact amount.',
   why: 'Card debt is a hole in the bucket. Every dollar of interest is a dollar you worked for and never got to use. Unpaid debt is also one of the first things a clearance review looks at.',
   how: ['Pay the card from the banking app the morning pay lands.', 'Put the card in a drawer and delete it from your phone wallet.', 'Use debit or cash until the balance reads zero.'] },
 { p: 1, m: '2026-12', d: '2026-12-31', id: 'card0', t: 'End-of-December payday: clear the rest of the card', s: 'Zero balance. From here it is paid in full every month.',
   why: 'Zero is the starting line. Until then you are paying to stand still.',
   how: ['Pay whatever balance is left.', 'Turn on autopay for the full statement balance.', 'Set the card balance on the Money tab to 0.'] },
 { p: 1, m: '2026-12', id: 'clr', t: 'Confirm your clearance level', s: 'Ask the security manager. Write down the level and the date it was granted.',
   why: 'You cannot plan around a clearance you only think you have. The level and the date decide which jobs you can apply for in 2029.',
   how: ['Ask: what is my eligibility level, and when was it granted?', 'Write both in your notes on the Calendar tab.', 'Ask whether a Top Secret investigation (SSBI, now called Tier 5) is open or finished for you.'], ask: 'Security manager' },
 { p: 1, m: '2026-12', id: 'ts', t: 'Find out where your Top Secret investigation stands', s: 'Your rating requires the Top Secret-level background investigation, so yours may already be open or done.',
   why: 'In the 2025 pay survey, people with TS/SCI averaged about $32,000 a year more than people with Secret. The Navy’s own IT career path says ITs must have an SSBI, the investigation behind Top Secret. You may be closer than you think. SCI access is separate and depends on the billet.',
   how: ['Ask the security manager: is my SSBI (Tier 5) open, finished or not started?', 'Ask your supervisor which IT billets aboard need SCI access and what it takes to be considered.', 'Keep your record clean. The investigation looks at money, alcohol and honesty.'], ask: 'Security manager, your supervisor', src: ['itcp', 'cj'] },
 { p: 1, m: '2026-12', id: 'csch', t: 'Find out which C school and when', s: 'A school with a cert or a specialty code attached is worth the most.',
   why: 'A C school is free training on paid time. Some award a specialty code or a cert that employers search for by name.',
   how: ['Ask your LPO which school the command has in mind and the likely dates.', 'Ask whether it awards an NEC or a cert.', 'Ask how much obligated service it adds. Some schools require you to extend your contract, so know the price before you say yes.', 'Plan Security+ around it so the two do not collide.'], ask: 'LPO' },
 { p: 1, m: '2026-12', id: 'chk', t: 'Finish the check-in sheet', s: 'Some offices only take walk-ins on set days, so check the hours first.',
   why: 'First impressions on a ship last for years. Finishing early marks you as someone who can be trusted with more.',
   how: ['Carry the sheet every day.', 'Knock out stops between tasks instead of saving them up.'] },
 { p: 1, m: '2027-01', d: '2027-01-15', id: 'sav', t: 'From mid-January: a fixed amount out of every paycheck', s: 'Moved the same day you are paid. The Money tab shows what you can afford.',
   why: 'You will not out-discipline your own spending. Money that leaves on payday never gets the chance to be spent. Pay yourself first, like a bill.',
   how: ['Open the separate savings account first (Money tab).', 'Schedule the transfer for the 1st and the 15th.', 'Raise it every time your pay goes up.'] },
 { p: 1, m: '2027-01', id: 'idp', t: 'Fix your development plan', s: 'Check the rank line and drop any advancement exam row for E-4.',
   why: 'Senior leadership reads it. A wrong rank or an exam that does not exist makes the rest look careless.',
   how: ['Check the rank line.', 'E-4 comes at 30 months with no exam, so no exam row.', 'Add warfare qual, C school and Security+ with dates.'], ask: 'Your supervisor' },
 { p: 1, m: '2027-01', id: 'pqs', t: 'Finish your first two quals', s: '1 to 2 signatures a day.',
   why: 'Quals are the ship’s license system. Until they are signed you cannot do the job unsupervised, and unqualified sailors get the worst of the schedule.',
   how: ['Ask a qualified shipmate to show you, then explain it back.', 'Get 1 to 2 signatures every working day.', 'Keep the pages in the binder. Do not photograph them.'] },
 { p: 1, m: '2027-02', id: 'cool', t: 'Request the Navy COOL voucher for Security+', s: 'Week 9 of the study plan. It pays the exam fee.',
   why: 'The exam costs a few hundred dollars and Navy COOL pays it. Paying yourself is throwing a benefit away.',
   how: ['Start on the Navy COOL site and find Security+ under the IT rating.', 'Your command has to approve it, so start 4 to 6 weeks before the test date.', 'Book the exam only after the voucher arrives.'], ask: 'Command career counselor or ESO' },
 { p: 1, m: '2027-02', id: 'cfs', t: 'Meet the Command Financial Specialist', s: 'Free. Bring your LES and your bills.',
   why: 'A trained second set of eyes on your money, for free. Like a spotter on a heavy set.',
   how: ['Bring your LES and your bills list.', 'Ask them to check the order on the Money tab.', 'Ask about TSP funds and the Roth choice.'] },
 { p: 1, m: '2027-03', id: 'ncc', t: 'Apply to the Naval Community College', s: 'A free associate degree. No Tuition Assistance needed. Check the application window.',
   why: 'Tuition Assistance makes you wait years. The Naval Community College is open to all active duty enlisted, and its cybersecurity track through a partner school includes CompTIA certs you want anyway.',
   how: ['Find the next application window on the USNCC site.', 'Pick the cybersecurity track.', 'Get your command’s endorsement signed.'], ask: 'Navy College office, your chain of command' },
 { p: 1, m: '2027-03', id: 'secp', t: 'Pass Security+ (SY0-701)', s: 'Book when Dion practice tests hit 85%. SY0-701 retires 11 Jun 2027.',
   why: 'Security+ is the license for DoD IT work. Many defense IT roles cannot be filled, by sailors or by contractors, without a qualifying cert like it.',
   how: ['One Sec+ Quest mission a night.', 'Dion practice tests from week 10. Book at 85% or better.', 'Sit it before SY0-701 retires on 11 Jun 2027.'] },

 { p: 2, m: '2027-04', sm: 18, id: 'e3', auto: 1, t: 'Advance to E-3 at 18 months', s: 'Automatic with your CO’s recommendation. Base pay goes from $2,698 to about $2,837 a month at 2026 rates.',
   why: 'It happens on its own, which is the point: the only way to lose it is to get in trouble.',
   how: ['Stay out of trouble.', 'The day it posts, raise your savings transfer by the amount of the raise.'] },
 { p: 2, m: '2027-06', id: 'pfa1', t: 'Pass the Cycle 1 PFA with room to spare', s: 'Minimums for men 20 to 24: 37 push-ups, a 1:10 plank, 1.5 miles in 13:30.',
   why: 'A failed PFA can block advancement and follows you on evals. Passing well costs nothing extra if you already lift and run.',
   how: ['Run 1.5 miles once a week and time it.', 'Push-ups and a plank at the end of two gym sessions a week.', 'Aim well above the minimum. 47 push-ups reaches the Good band.'], ask: 'Command Fitness Leader, for the exact date and current tables' },
 { p: 2, m: '2027-06', id: 'efund', t: 'Cash cushion: $3,000 saved', s: 'A surprise never goes on the card again.',
   why: 'Savings are a shock absorber. Without them every pothole, a broken phone or an emergency flight home, hits the frame directly.',
   how: ['Keep it in the separate savings account.', 'Only touch it for real emergencies, then refill it first.'] },
 { p: 2, m: '2027-06', id: 'cred', t: 'Six months of on-time, paid-in-full statements', s: 'A lender reads this in 2029. The record starts now.',
   why: 'A credit score is your financial eval. Lenders read the last few years of it before they hand you a mortgage.',
   how: ['Autopay the full statement balance.', 'Keep the balance small compared with the limit.', 'Check your free credit reports once a year.'] },
 { p: 2, m: '2027-07', d: '2027-07-15', id: 'eval1', t: 'First periodic eval', s: 'E-3 and below are usually evaluated each July. Hand your LPO a list of what you did.',
   why: 'An eval is your Navy resume, and nobody remembers your year for you.',
   how: ['Keep a running list in your notes: quals, certs, collateral duties, hours.', 'Give it to your LPO two weeks before.', 'Ask what would move you up a mark next cycle.'], ask: 'LPO, for the real due date' },
 { p: 2, m: '2027-08', id: 'py', t: 'Learn scripting basics: Python or PowerShell', s: '30 minutes, 3 nights a week, after Security+ is passed.',
   why: 'Scripting is a power tool. The person who can automate a two-hour task is the one who gets the interesting work, in the Navy and outside it.',
   how: ['Pick one language and one beginner course.', 'Automate one real, unclassified task.', 'Use AI to help write it, then make sure you can read every line.'] },
 { p: 2, m: '2027-09', id: 'ta', t: 'Get your Tuition Assistance start date in writing', s: 'Navy TA has a minimum time in service, listed as 2 or 3 years depending on the source.',
   why: 'TA pays for college classes while you serve. You cannot plan a degree around a date you are guessing.',
   how: ['Ask the Navy College office for your exact eligibility date.', 'Ask about free CLEP and DSST exams in the meantime.', 'Ask how TA fits with the Naval Community College.'], ask: 'Navy College office' },
 { p: 2, m: '2027-10', sm: 24, id: 'tsp', t: 'Raise TSP to 5% when matching starts', s: 'Blended Retirement matching begins after 2 years of service. Confirm on your LES.',
   why: 'The match is the only place the Navy adds money on top of yours. Skipping it is turning down part of your pay.',
   how: ['Check your contribution percent in myPay. New members start at 5% automatically, so you may already be there.', 'If it is lower, set it to at least 5%.', 'Check which fund the money goes into at tsp.gov.'], src: ['brs', 'brs2'] },
 { p: 2, m: '2027-11', id: 'lab', t: 'Build a home lab', s: 'Two virtual machines or a free cloud tier is enough.',
   why: 'A cert proves you can pass a test. A lab proves you can do the work, and interviewers ask about what you have built.',
   how: ['Set up a small network, break it, fix it.', 'Write down what you did, with screenshots.', 'Never copy anything from Navy systems into it.'] },
 { p: 2, m: '2027-12', id: 'war', t: 'Earn your warfare qual', s: 'ESWS, EAWS or EIWS. One section a week.',
   why: 'The pin shows you know the whole ship, not only your shop. It counts on evals and it is expected of anyone the command takes seriously.',
   how: ['Ask which pin your command wants first, then get the PQS.', 'Finish one section a week.', 'Find a qualified shipmate who will walk you through boards.'] },
 { p: 2, m: '2027-12', id: 'cysa', t: 'Pass a second cert', s: 'CySA+ or Network+. Use another COOL voucher.',
   why: 'One cert gets you through the filter. A stack shows a direction. CySA+ also renews Security+ under CompTIA’s rules, so you do not have to retake it.',
   how: ['Pick from real job posts, not from a forum.', 'Request the voucher 6 weeks out.', 'Same method: a nightly hour and practice tests to 85%.'] },
 { p: 2, m: '2027-12', id: 'med', t: 'Get every injury and health issue seen and written down', s: 'If it is not in your record, the VA cannot count it later.',
   why: 'Your service treatment record is the proof the VA uses after you leave. Toughing it out off the record helps nobody.',
   how: ['Go to medical when something hurts.', 'Ask for a copy of your records once a year.', 'Keep your own dated list of visits.'] },
 { p: 2, m: '2028-04', sm: 30, id: 'e4', auto: 1, t: 'Advance to IT3 (E-4) at 30 months', s: 'Automatic with your CO’s recommendation. No exam.',
   why: 'Petty officer is the first leadership rank. On a resume it shows you were trusted with people, not only tasks.',
   how: ['Keep your CO’s recommendation.', 'Raise the savings transfer the day the raise posts.'] },
 { p: 2, m: '2028-05', id: 'az', t: 'Pass an Azure cert', s: 'AZ-900, then AZ-104.',
   why: 'Government and big companies are both moving to cloud. Cloud skills pay in cleared work and are the way into companies like Microsoft.',
   how: ['AZ-900 first. It is the easy one.', 'Build something small in a free account.', 'AZ-104 once the basics feel boring.'] },
 { p: 2, m: '2028-06', id: 'ccna', t: 'Pass CCNA or the next cert on your list', s: 'Pick what cleared job posts in your target city ask for.',
   why: 'Employers hire to a checklist. Read 20 real job posts and study what they list most.',
   how: ['Search cleared job boards for your target role.', 'Count which certs come up most.', 'Study that one.'] },
 { p: 2, m: '2028-06', id: 'proj', t: 'Build 2 projects you can show', s: 'A lab or cloud setup on your own account, written up.',
   why: 'Big tech hires on proof of skill. A write-up you can link beats a paragraph on a resume.',
   how: ['Pick problems you actually had.', 'Write what you built, why, and what broke.', 'Keep anything Navy-related out of it.'] },

 { p: 3, m: '2028-10', sm: 36, sd: -1, id: 'gib', auto: 1, fix: 1, src: ['gib'], t: '36 months served: full GI Bill earned', s: '100% of the Post-9/11 GI Bill: tuition, a housing allowance and book money for 36 months of school.',
   why: 'It is worth more than most signing bonuses. It can pay for the degree after you are out, while you work.',
   how: ['Nothing to do. It comes with time served and an honorable discharge.', 'Decide later between full-time school and online classes beside a job.'] },
 { p: 3, m: '2028-10', e: -365, id: 'sbapp', t: 'SkillBridge window opens', s: 'The Navy lets you apply once you are within 365 days of separation.',
   why: 'SkillBridge is a paid tryout. You work at a civilian company while the Navy still pays you, and many of those companies hire the people they train.',
   src: ['sb'], how: ['List cleared IT employers that run SkillBridge programs.', 'Apply in the SkillBridge portal on MyNavy Education.', 'Brief your chain of command early. Your CO has the final say.'], ask: 'Command career counselor' },
 { p: 3, m: '2028-10', id: 'tap', t: 'Start TAP', s: 'Transition counseling has to begin at least a year out.',
   why: 'TAP is the checklist the Navy owes you. Starting late is how people miss the SkillBridge and VA deadlines.',
   how: ['Book initial counseling with the transition office.', 'Tell your chain of command your plans, professionally.', 'Get the list of required steps and dates.'], ask: 'Command career counselor' },
 { p: 3, m: '2028-10', id: 'res', t: 'Write the resume and list 20 target employers', s: 'Search cleared job boards for Secret plus Security+ roles.',
   why: 'A job hunt is a pipeline. Twenty targets give you two or three real conversations. One target gives you a prayer.',
   how: ['Turn Navy tasks into numbers: users supported, systems, uptime.', 'Put clearance and certs at the top.', 'Note what each employer pays and where.'] },
 { p: 3, m: '2028-12', id: 'save', t: 'Cash goal: closing costs plus 6 months of reserves', s: 'Set the number with the CFS once you have a city.',
   why: 'Zero down does not mean zero cash. Lenders want reserves for a multi-unit, and the first repair always arrives early.',
   how: ['Ask a VA lender what reserves they require.', 'Add closing costs for your target price.', 'Track it as its own number.'] },
 { p: 3, m: '2029-01', id: 'city', t: 'Pick the city', s: 'It needs cleared IT jobs and 2 to 4 unit homes you can afford. Both, or it fails.',
   why: 'The job pays for the house and the house only works where the rent covers the payment. One without the other breaks the plan.',
   how: ['Start where the cleared jobs are: Maryland, Virginia, Colorado and DC paid most in the 2025 survey.', 'Check real duplex and triplex listings and rents there.', 'Shortlist three, pick one.'] },
 { p: 3, m: '2029-03', id: 'ref', t: 'Collect references and proof', s: 'Once you leave, signatures get hard to find.',
   why: 'Paper you collect now saves weeks later. Employers, lenders and the VA all ask for it.',
   how: ['Ask two supervisors for a written reference.', 'Save copies of evals, quals, certs and training records.', 'Get personal emails and phone numbers.'] },
 { p: 3, m: '2029-04', e: -180, id: 'sb', t: 'Start SkillBridge', s: 'E-5 and below can get up to 180 days, so {SB} at the earliest. Your CO decides and may approve less.',
   why: 'Six months of civilian experience and a foot in the door, on Navy pay.',
   how: ['Have the acceptance letter from the company.', 'Finish the command paperwork early.', 'Treat it as a six-month interview.'] },
 { p: 3, m: '2029-04', e: -180, id: 'bdd', src: ['bdd'], t: 'File the VA disability claim', s: 'The window is 180 to 90 days before separation: {SB} to {BDD}.',
   why: 'Filing inside the window is meant to get you a decision soon after you leave instead of months later. Receiving VA disability pay also removes the VA loan funding fee.',
   how: ['Request your full service treatment records first.', 'File on VA.gov as close to {SB} as you can. Ask about the overseas intake process.', 'Go to every exam they schedule.'], ask: 'A Veterans Service Officer. They help for free.' },
 { p: 3, m: '2029-06', id: 'offer', t: 'Sign a cleared job offer before you separate', s: 'The employer reinstates your clearance. No gap is the goal.',
   why: 'Your clearance is a running clock once you leave. An employer who sponsors it stops the clock.',
   how: ['Interview during SkillBridge and terminal leave.', 'Ask each employer how they handle clearance crossover.', 'Get the offer in writing with a start date.'] },
 { p: 3, m: '2029-07', id: 'preapp', t: 'Get VA loan pre-approval', s: 'Get your Certificate of Eligibility. Compare 3 lenders.',
   why: 'A pre-approval tells you the real price range. Lenders differ, and one percent on a mortgage is a lot of money.',
   how: ['Request the Certificate of Eligibility.', 'Get quotes from three lenders in the same week.', 'Ask each about reserves and rental income rules for 2 to 4 units.'] },
 { p: 3, m: '2029-10', e: 0, id: 'eaos', auto: 1, t: 'Separate: EAOS {SEP}', s: 'Check the exact date on your LES or contract. The 24-month clearance clock starts if you have no cleared job.',
   why: 'This is the day the plan was built for.',
   how: ['Leave with your DD-214, medical records and a job.'] },

 { p: 4, m: '2029-10', id: 'dd', t: 'Lock down your DD-214 and benefits', s: 'Several copies, stored in two places.',
   why: 'The DD-214 is the key to every veteran benefit. Replacing it takes weeks.',
   how: ['Check every line before you sign it.', 'Enroll in VA health care.', 'Apply for the GI Bill when you are ready to use it.'] },
 { p: 4, m: '2030-03', id: 'buy', t: 'Buy a 2 to 4 unit home with the VA loan', s: 'Move in within 60 days. Live in one unit, rent the rest.',
   why: 'A house hack is renting out the spare seats in your car. You were driving there anyway. Now the passengers pay for the gas.',
   how: ['Run the numbers on the real listing: payment, taxes, insurance, repairs, empty months.', 'Get an inspection.', 'Buy only if it works with one unit empty.'] },
 { p: 4, m: '2030-09', id: 'deg', t: 'Start the degree on the GI Bill, if it pays', s: 'Online, part time, beside the job.',
   why: 'In the 2025 pay survey, cleared workers with a bachelor’s averaged about $19,000 a year more than those with some college. The GI Bill makes the degree free.',
   how: ['Pick a public or low-cost school that takes your Navy and community college credits.', 'Ask your employer about tuition help too.', 'Check the housing allowance rules for online-only students.'] },
 { p: 4, m: '2031-03', id: 'yr1', t: 'One year lived in. Decide the next move', s: 'Keep it and rent your unit, or stay.',
   why: 'After you have met the occupancy rule the property can become a full rental, which frees you to move for a better job.',
   how: ['Talk to the lender before you move out.', 'Decide based on the numbers, not on being bored.'] },

 { p: 5, m: '2031-10', em: 24, id: 'win', auto: 1, t: 'Clearance window would have closed', s: 'Only matters if you left cleared work. Stay sponsored and this never applies.',
   why: 'A reminder that the clearance is rented, not owned.',
   how: ['Stay in a cleared role, or accept that it lapses.'] },
 { p: 5, m: '2031-12', id: 'lvl', t: 'Move up a level', s: 'A TS/SCI role, a senior title, or a second property.',
   why: 'The first job and the first house prove the method. The second ones are where the gap opens up.',
   how: ['Ask what the next level requires and get it in writing.', 'Change employers if the raise is not coming.', 'Do not buy a second property until the first has a full year of clean numbers.'] },
 { p: 5, m: '2032-12', fix: 1, id: 'chk32', t: '2032 check', s: 'Count it honestly: income, savings, equity, debt.',
   why: 'A goal you never measure is a wish.',
   how: ['Add up what you own and subtract what you owe.', 'Compare it with December 2026.', 'Set the next five years.'] }
];

// Money setup checklist.
var FIN = [
 ['This week', [
  ['f_auto', 'Set the card to autopay the full statement balance', 'In the card app.', 'A late payment stays on your credit report for years. Autopay makes it impossible to forget.'],
  ['f_hys', 'Open a separate high-yield savings account', 'Not the account your debit card spends from. Compare rates and pick one that is FDIC or NCUA insured with no fees.', 'Money you can see in your spending account gets spent. A second account is a wall between you and it.'],
  ['f_xfer', 'Schedule an automatic transfer for every payday', 'The 1st and the 15th. Start it the payday after the card reaches zero.', 'Automatic beats motivated. You only have to decide once.'],
  ['f_les', 'Read your LES in myPay', 'Find three things: your TSP contribution percent, whether it is Roth or traditional, and your SGLI deduction.', 'The LES is your pay receipt. You cannot manage numbers you have never read.'],
  ['f_mil', 'Ask your card company about military benefits', 'Call the number on the card and ask what they offer active duty.', 'Many card companies give active duty fee waivers or rate relief, but only if you ask.']]],
 ['This month', [
  ['f_cfs', 'Book the Command Financial Specialist', 'Free. Bring your LES. Ask them to check this whole list.', 'It is their job, it costs nothing, and they have seen every mistake.'],
  ['f_tsp', 'Log in to tsp.gov and look at your account', 'Check which fund you are in. Most new members start in an age-based Lifecycle fund.', 'This is your retirement money. Know where it is.'],
  ['f_cr', 'Pull your free credit reports', 'annualcreditreport.com is the official site. Check for accounts that are not yours.', 'Errors and fraud are easier to fix now than in the middle of a mortgage application.'],
  ['f_bud', 'Write your fixed bills into the paycheck planner', 'Phone, rent, subscriptions. Cancel what you do not use.', 'Small monthly charges are the leaks nobody notices.']]],
 ['By mid 2027', [
  ['f_1k', '$1,000 saved', 'Starter cushion.', 'Enough to stop a small problem from becoming card debt.'],
  ['f_3k', '$3,000 saved', 'A surprise never goes on the card again.', 'Covers a flight home, a phone and a bad month together.'],
  ['f_roth', 'Ask the CFS about a Roth IRA', 'A retirement account you open yourself.', 'With a Roth you pay tax now and none later. People usually look at it when their tax rate is low, as it usually is at junior enlisted pay.']]],
 ['By separation', [
  ['f_tsp5', 'TSP at 5% once matching starts', 'Blended Retirement matching starts at 2 years of service: {Y2M}.', 'Below 5% you leave match money behind.'],
  ['f_house', 'House fund: closing costs plus 6 months of reserves', 'Set the number with the CFS once you pick a city.', 'Zero down is not zero cash.'],
  ['f_six', '6 months of living costs in cash', 'Before you take a contracting job.', 'Contracts get cut. This is what keeps you from panic decisions.']]]
];

// Where each dollar goes, in order.
var ORDER = [
 ['The card, to zero.', 'Card interest costs more than any savings account pays. Plug the hole in the bucket before you pour.'],
 ['Savings account, to $3,000.', 'Kept apart from your spending account. This is the shock absorber.'],
 ['TSP, up to the 5% match, from {Y2M}.', 'It is the only place the Navy adds money on top of yours.'],
 ['House fund.', 'Same savings account, tracked as its own number. Zero down still needs closing costs and reserves.'],
 ['Roth IRA with what is left.', 'After you talk to the CFS. Long-term money you do not touch.']
];

// 2026 monthly basic pay, from the 2026 enlisted pay table. Later years add the annual raise.
var PAY = [
 ['E-2', '9 months in', '$2,697.90'],
 ['E-3', '18 months in, about {E3}', '$2,836.80'],
 ['E-3, over 2 years', '{Y2}', '$3,015.00'],
 ['E-4', '30 months in, about {E4}', 'Higher again']
];

// Cleared IT pay, ClearanceJobs 2026 report (2025 pay, self-reported, average total compensation).
var JOBS = {
 stage: [['First 2 years', '$82,753'], ['2 or more years', '$92,723'], ['5 or more years', '$115,602'], ['10 or more years', '$147,300'], ['Management', '$168,028']],
 kind: [['IT support', '$104,040'], ['Hardware', '$130,028'], ['Database', '$137,559'], ['Security', '$142,823'], ['Data science', '$143,365'], ['Software', '$155,223']],
 level: [['Secret', '$107,439'], ['Top Secret', '$126,839'], ['TS/SCI', '$139,261'], ['Intelligence agency', '$165,063']],
 edu: [['High school', '$98,426'], ['Some college', '$106,504'], ['Bachelor’s', '$125,916'], ['Master’s', '$144,677']]
};

var SRC = {
 adv: ['MyNavy HR: apprentice advancements', 'https://www.mynavyhr.navy.mil/Career-Management/Community-Management/Enlisted-Career-Admin/Advancement/Apprentice-Advancements/'],
 pay: ['2026 junior enlisted pay table', 'https://www.fedtools.com/blog/e-1-e-2-e-3-pay-2026-junior-enlisted'],
 cj: ['ClearanceJobs 2026 compensation report', 'https://about.clearancejobs.com/hubfs/pdfs/2026_ClearanceJobs_CompensationReport.pdf'],
 clr: ['ClearedJobs: clearance after the military', 'https://blog.clearedjobs.net/does-security-clearance-expire-leaving-military/'],
 gib: ['VA: Post-9/11 GI Bill rates', 'https://www.va.gov/education/benefit-rates/post-9-11-gi-bill-rates/'],
 bdd: ['VA: pre-discharge claim', 'https://www.va.gov/disability/how-to-file-claim/when-to-file/pre-discharge-claim/'],
 sb: ['MyNavy HR: SkillBridge', 'https://www.mynavyhr.navy.mil/Career-Management/Transition/SkillBridge/index.html'],
 val: ['Military.com VA loan guide', 'https://www.military.com/va-loans/learn/va-home-loans-guide'],
 fee: ['NerdWallet funding fee table', 'https://www.nerdwallet.com/article/va-loan-funding-fee-explained'],
 edu: ['MyNavy HR: education programs', 'https://www.mynavyhr.navy.mil/career-management/Education/'],
 ta: ['MyNavy HR: Tuition Assistance', 'https://www.mynavyhr.navy.mil/Career-Management/Education/Tuition-Assistance/'],
 d8140: ['DoD 8140 qualification guidance', 'https://www.cyberworkforce.mil/DoD-8140/Supplemental-Guidance/'],
 prt: ['Navy PRT guide', 'https://www.mynavyhr.navy.mil/Portals/55/Support/Culture%20Resilience/Physical/Guide-5A%20Physical%20Readiness%20Test.pdf'],
 wef: ['WEF Future of Jobs Report 2025', 'https://www.weforum.org/publications/the-future-of-jobs-report-2025/in-full/chapter-2-skills-outlook/'],
 payd: ['Military pay date rule', 'https://www.milpaytools.com/pay/dates'],
 opm: ['OPM federal holidays', 'https://www.opm.gov/Operating_Status_Schedules/fedhol'],
 itcp: ['MyNavy HR: IT enlisted career path', 'https://www.mynavyhr.navy.mil/Portals/55/Career/ECM/Crypto_IT/IT%20FY-27%20ECP%20FINAL.pdf'],
 brs: ['Military OneSource: Blended Retirement System', 'https://militaryonesource.mil/resources/millife-guides/blended-retirement-system'],
 brs2: ['Blended Retirement fact sheet', 'https://myarmybenefits.us.army.mil/Benefit-Library/Federal-Benefits/Blended-Retirement-System'],
 sbaf: ['Air Force: 2026 SkillBridge policy', 'https://www.af.mil/News/Article-Display/Article/4450498/daf-updates-skillbridge-policy-balancing-operational-readiness-transition-assis/']
};

// Briefs. h is trusted static HTML (list items). s lists source keys.
var BR = [
 { g: 'Start here', items: [
  { t: 'The whole plan in one minute', h: '<li><b>Stabilize, to Mar 2027:</b> card to zero, routine locked, Security+ passed.</li><li><b>Stack, to late 2028:</b> E-3 then E-4 on time, two or three more certs, warfare pin, savings every payday, school started.</li><li><b>Position, the last year:</b> SkillBridge, VA claim, job offer and loan pre-approval, all before {SEP}.</li><li><b>Launch, the first year out:</b> cleared IT job, then a 2 to 4 unit home on the VA loan.</li><li><b>Compound, after that:</b> higher role, degree on the GI Bill, second asset.</li>' },
  { t: 'Why this plan, in plain terms', h: '<li><b>The Navy is a paid apprenticeship.</b> Like a trade school that pays you, houses you and feeds you. The diploma is the clearance plus certs plus 4 years of experience. Leaving without them is dropping out the week before graduation.</li><li><b>The clearance is a backstage pass.</b> It does not make you good at the job. It gets you into rooms most people cannot enter, where there is less competition and more pay.</li><li><b>Certs are a driver’s license.</b> Nobody thinks the license makes you a great driver, but you cannot get hired to drive without one.</li><li><b>Card debt is a hole in the bucket.</b> You can pour in savings all day. Plug the hole first.</li><li><b>Savings are a shock absorber.</b> Without them every pothole hits the frame directly.</li><li><b>A house hack is renting out the spare seats in your car.</b> You were driving there anyway. Now the passengers pay for the gas.</li><li><b>The daily checklist is compound interest for skills.</b> One hour a night looks like nothing this week and like a different person in 3 years.</li>' },
  { t: 'The three ways this fails', h: '<li><b>No cert stack.</b> You leave with a clearance and nothing to pair it with. Fix: one cert a year, starting with Security+.</li><li><b>A gap after separation.</b> No job lined up, the clearance clock runs, savings drain. Fix: SkillBridge and a signed offer before you leave.</li><li><b>No cash.</b> Zero down still needs closing costs and reserves, and a contract job needs a cushion. Fix: a fixed transfer every payday, starting the month the card is clear.</li><li>A fourth, quieter one: <b>getting in trouble.</b> One alcohol incident or unpaid debt can cost the clearance the whole plan stands on.</li>' },
  { t: 'Five conversations to have this month', h: '<li><b>Security manager:</b> what is my clearance eligibility and when was it granted? Is my Top Secret investigation open, finished or not started?</li><li><b>Your supervisor:</b> which C school, when, and does it add obligated service? Which pin first? Which billets need SCI access?</li><li><b>Command career counselor:</b> what is my exact EAOS? How do I request a Navy COOL voucher?</li><li><b>Command Financial Specialist:</b> check my budget, my TSP fund and the order of my money.</li><li><b>Navy College office:</b> when can I use Tuition Assistance? When is the next Naval Community College window? How do I book a CLEP exam?</li><li>Write each answer in a Calendar note the same day.</li>' },
  { t: 'Where the hours go', h: '<li>A work day: about 9.5 hours for the ship and the commute, 7.5 for sleep, 1 for the gym, 1 for Security+, half an hour of reading and 1.5 to shower and eat.</li><li>That leaves <b>1 to 3 free hours</b>, depending on when you get off. That is the real budget for everything else.</li><li>Duty days have no time ashore. The ship has a gym and Sec+ Quest has an Aboard mode, so the checklist still works.</li><li>Plans with other people fit on non-duty Fridays and on the green weekends in the Calendar. Put them there first so they do not get cut, and so they do not cut the gym.</li><li>What breaks the plan is rarely one big thing. It is leaving the ship late with no plan and letting the evening drift. Decide the order before you walk off.</li>' },
  { t: 'Words you will keep hearing', h: '<li><b>EAOS:</b> the day your active duty contract ends.</li><li><b>LES:</b> your pay statement, in myPay.</li><li><b>LPO:</b> leading petty officer, your first-line supervisor.</li><li><b>PQS:</b> the signature book for a qualification.</li><li><b>NEC:</b> a code for a specialty skill, usually earned at a C school.</li><li><b>Navy COOL:</b> the program that pays for certification exams.</li><li><b>TA:</b> Tuition Assistance, college money while you serve.</li><li><b>TSP and BRS:</b> the retirement account, and the retirement system that feeds it.</li><li><b>CFS:</b> Command Financial Specialist, the free money counselor.</li><li><b>SSBI or Tier 5:</b> the background investigation behind a Top Secret clearance.</li><li><b>SCI:</b> extra access on top of Top Secret, granted for a specific job.</li><li><b>TAP:</b> the required transition program before you separate.</li><li><b>SkillBridge:</b> a civilian internship during your last months, on Navy pay.</li><li><b>BDD:</b> filing your VA disability claim before you leave.</li><li><b>COE:</b> Certificate of Eligibility, the paper that proves you can use a VA loan.</li><li><b>DD-214:</b> your discharge paper, the key to veteran benefits.</li><li><b>IRR:</b> Individual Ready Reserve, the inactive years left on your 8-year obligation.</li>' }
 ] },
 { g: 'Navy', items: [
  { t: 'Your contract', h: '<li>Your contract started {ST}. You separate about <b>{SEP}</b>. The exact date is on your LES, in the ETS box, and in your service record. If it differs, change it in Settings and every date in this app moves with it.</li><li>Plan on serving all of it. Early outs are rare. The useful move is making the Navy pay for everything on the Plan tab before then.</li><li>Anything that adds obligated service, such as some schools, moves that date. Ask before you sign.</li><li>The contract carries an 8-year total obligation. The years after active duty are normally spent in the Individual Ready Reserve: no drills and no pay, but you can be recalled. Check your contract.</li><li>SkillBridge can put you in a civilian job for the last months, if your CO approves.</li><li>You earn 2.5 days of leave a month. Saved leave can become terminal leave at the end, which moves your last working day earlier.</li>' },
  { t: 'Advancement and pay', h: '<li>E-1 to E-4 is by time in service: E-2 at 9 months, <b>E-3 at 18 months</b>, <b>E-4 at 30 months</b>. No exam and no quota.</li><li>For you that is about {E3} and {E4}. You need your CO’s recommendation, so stay out of trouble.</li><li>2026 monthly basic pay: E-2 $2,697.90, E-3 $2,836.80, E-3 over 2 years $3,015.00. Each January adds the annual raise.</li><li>E-5 is competitive: a Navy-wide exam plus your eval marks. The warfare pin and certs help the evals.</li><li><b>Rule:</b> when pay goes up, raise the savings transfer the same day, not the spending.</li>', s: ['adv', 'pay'] },
  { t: 'Evals', h: '<li>An eval is the yearly report card that goes in your permanent record. E-3 and below are usually due in July, E-4 in June. Confirm the dates with your LPO.</li><li>It grades traits and ends with a promotion recommendation. The top ones are Early Promote and Must Promote.</li><li>You write the first draft of your own story. Keep a running list of what you did, with numbers.</li><li>What moves an eval: quals finished early, certs, a warfare pin, a collateral duty, and never being a problem.</li>' },
  { t: 'PFA', h: '<li>Two cycles a year since 2026: 1 Jan to 30 Jun and 1 Jul to 31 Dec. Your command picks the dates and gives at least 10 weeks of notice.</li><li>Three events: push-ups in 2 minutes, a forearm plank, and a 1.5 mile run or an approved alternative.</li><li>Minimums for men 20 to 24: <b>37 push-ups, a 1:10 plank, 13:30 on the run</b>. 47 push-ups reaches the Good band.</li><li>There is also a body composition check. Confirm the current tables with your Command Fitness Leader.</li><li>A failure can block advancement, so train to pass comfortably, not barely.</li>', s: ['prt'] },
  { t: 'Quals, the pin and C school', h: '<li><b>Your first quals:</b> do these first. They decide your daily life aboard.</li><li><b>Warfare pin (ESWS, EAWS or EIWS):</b> expected at most sea commands. EIWS is the information warfare pin, the one for the IT community. Start once the first quals are done.</li><li><b>C school:</b> advanced training for your rating. Ask which one, when, whether it awards a specialty code or a cert, and whether it adds obligated service.</li><li>Each of these is a line on a resume later. “Qualified watchstander on a shipboard network” means something to a hiring manager.</li>' },
  { t: 'Staying out of trouble', h: '<li>The plan stands on your clearance and your CO’s recommendation. Three things take them away: <b>alcohol incidents, money problems and lying.</b></li><li>An incident out in town becomes a Navy problem within hours.</li><li>If you are in a bad spot, tell your chain of command before they find out. Self-reporting is treated very differently from getting caught.</li><li>Do not vent about the Navy at work. The people you would be venting to sign your quals and write your eval.</li>' },
  { t: 'Information rules', h: '<li>Never put controlled or classified information into a public AI tool, a personal email or a group chat.</li><li>Do not photograph qual pages, screens or spaces aboard.</li><li>Keep ship movements and schedules off social media.</li><li>This app holds nothing from Navy systems. Keep it that way.</li>' }
 ] },
 { g: 'Money', items: [
  { t: 'Money rules', h: '<li>Payday order: bills, spending money, then everything left goes to the card until it reads zero.</li><li>After that, the same amount goes to savings the day you are paid.</li><li>The card is paid in full every month or it is not used.</li><li>Every raise goes to the transfer, not to spending.</li><li>Unpaid debt is one of the main things that costs people a clearance.</li><li>Free help: the Command Financial Specialist.</li>' },
  { t: 'TSP and the Blended Retirement System', h: '<li>The TSP is the military’s retirement account, like a civilian 401(k).</li><li>Under Blended Retirement the government adds 1% of your basic pay automatically, and matches up to 4% more once you pass 2 years of service. Confirm both on your LES.</li><li>New members are enrolled at 5% of basic pay automatically, so you may already be contributing. Check before you change anything.</li><li>From about {Y2M}, 5% from you earns the full match.</li><li><b>Traditional or Roth:</b> traditional lowers your tax now and is taxed when you take it out. Roth is taxed now and comes out tax-free. Ask the CFS which fits you.</li><li><b>Funds:</b> G is government bonds, F is other bonds, C follows the 500 largest US companies, S is smaller US companies, I is international. L funds mix them by your age.</li><li>The money goes with you when you leave. You can keep it there or roll it into another retirement account.</li>', s: ['brs', 'brs2'] },
  { t: 'Credit', h: '<li>A credit score is your financial eval. Lenders use it to decide if you get a mortgage and at what rate.</li><li>What moves it most: paying on time, every time, and using only a small part of your limit.</li><li>What does not help: carrying a balance. Paying in full builds credit just as well and costs nothing.</li><li>Check your reports once a year at annualcreditreport.com.</li>' },
  { t: 'Traps aimed at young sailors', h: '<li><b>Car loans near base</b> with very high interest. If you need a car, get pre-approved at your own bank first.</li><li><b>Payday loans and “military loans.”</b> Ask the Navy-Marine Corps Relief Society instead.</li><li><b>Courses and signals</b> that promise trading or dropshipping income. The seller is the one making money.</li><li><b>Buy now, pay later</b> on small purchases. It hides how much you spend.</li><li>If a deal needs you to decide today, the answer is no.</li>' },
  { t: 'Taxes and paperwork', h: '<li>Free tax help exists: the base tax center in season, and MilTax through Military OneSource. Ask how your home state treats pay while you are stationed overseas.</li><li>Keep your SGLI beneficiary and emergency contact page current. Check them once a year.</li><li>Keep copies of orders, evals, certs and medical records in one folder, on paper and digital.</li>' }
 ] },
 { g: 'Career', items: [
  { t: 'Where the money is', h: '<li>Cleared work pays more as the level rises. Self-reported 2025 averages: about $107,000 at Secret, $127,000 at Top Secret, $139,000 with TS/SCI, and $165,000 at intelligence agencies.</li><li>Cleared IT by experience: about <b>$83,000 in the first 2 years</b>, $93,000 after 2, $116,000 after 5, $147,000 after 10.</li><li>By type of IT work: support $104,000, security $143,000, software $155,000.</li><li>Certs: about $134,000 with at least one, against $118,000 without.</li><li>You leave with 4 years of experience, so the $83,000 to $93,000 range is the honest starting picture, before location.</li><li>Maryland, Virginia, Colorado and DC paid the most.</li>', s: ['cj'] },
  { t: 'Three doors after the Navy', h: '<li><b>Cleared contractor:</b> your clearance is the edge. Fastest route to high pay. Contracts can be lost at rebid, so keep 6 months of cash.</li><li><b>Government civilian:</b> a pension and veterans’ preference in hiring. Usually steadier and lower paid than contracting for the same work, and slow to hire.</li><li><b>Big tech such as Microsoft:</b> pays most at the top, but hires on skills, projects and often a degree. Your clearance only counts on their government cloud teams.</li><li><b>Smart order:</b> contractor or civilian first, big tech later. Cloud certs and projects serve all three.</li>' },
  { t: 'Security+ exam facts', h: '<li>Exam code SY0-701. Up to 90 questions in 90 minutes. Passing is 750 on a scale of 100 to 900.</li><li>Five domains: general security concepts 12%, threats and vulnerabilities 22%, security architecture 18%, security operations 28%, program management and oversight 20%.</li><li>The hands-on questions usually come first and eat time. Flag them, do the multiple choice, then come back.</li><li>Book when Dion practice tests are at 85% or better. SY0-701 retires on 11 Jun 2027, so do not let it slide past spring.</li><li>The cert lasts 3 years. A higher CompTIA cert such as CySA+ renews it.</li>' },
  { t: 'The cert ladder', h: '<li><b>Security+</b> (Mar 2027): the baseline for DoD IT roles.</li><li><b>CySA+ or Network+</b> (late 2027): analyst skills or networking depth. CySA+ also renews Security+.</li><li><b>AZ-900, then AZ-104</b> (2028): cloud.</li><li><b>CCNA</b> (2028): if the jobs you want are network-heavy.</li><li><b>Later:</b> CISSP needs about 5 years of experience, so it is a goal for after you are out.</li><li>CompTIA certs last 3 years and are renewed with continuing education or a higher cert. Check CompTIA’s current rules.</li><li>DoD requires people in cyber and IT work roles, contractors included, to hold a qualifying cert, training or degree. That rule is why Security+ opens doors.</li>', s: ['d8140'] },
  { t: 'A degree: when and how', h: '<li><b>Now:</b> the Naval Community College is open to all active duty enlisted, costs nothing and does not use Tuition Assistance. It has a cybersecurity track.</li><li><b>Free credits:</b> CLEP and DSST exams are free for active duty on the first try. Each one passed is a class you never sit through.</li><li><b>In a year or two:</b> Tuition Assistance, once you meet the time-in-service minimum.</li><li><b>After:</b> the GI Bill pays for the rest.</li><li>In the 2025 survey, cleared workers with a bachelor’s averaged about $126,000 against $107,000 with some college. It is an average, not a promise, but the degree is free for you.</li>', s: ['edu', 'ta', 'cj'] },
  { t: 'Turning Navy work into a resume', h: '<li>Lead with clearance level, certs and years of experience.</li><li>Use numbers: how many users, how many systems, how many tickets, what uptime.</li><li>Translate jargon. A division name means nothing outside, so say what it did: “enterprise IT support for a ship’s crew.”</li><li>Never put classified details, system names or network specifics on a resume or a job site.</li><li>Keep a running list from now. It is far easier than remembering in 2028.</li>' }
 ] },
 { g: 'Getting out', items: [
  { t: 'The last 12 months, in order', h: '<li><b>{YRM}, a year out:</b> start TAP. Apply for SkillBridge. Resume and target list.</li><li><b>About 9 months out:</b> pick the city. Collect references and records.</li><li><b>{SB}:</b> earliest SkillBridge start. VA claim window opens.</li><li><b>Before {BDD}:</b> VA claim filed.</li><li><b>The last 3 months:</b> signed offer, loan pre-approval, final medical and dental.</li><li><b>{SEP}:</b> out, with DD-214, records and a start date.</li>' },
  { t: 'SkillBridge', h: '<li>Work at a civilian company during your last months while the Navy still pays you.</li><li>Navy rules: E-5 and below can start up to 180 days before separation. You can apply once you are within 365 days, in the SkillBridge portal on MyNavy Education.</li><li>It is not an entitlement. Your CO has final say, looks at mission needs, and may approve fewer days than the maximum.</li><li>The Air Force limits junior enlisted to 120 days under its 2026 policy. The Navy rule could change too, so read it again in 2028.</li><li>Pick a cleared IT employer that hires the people it trains. That closes the gap after separation.</li>', s: ['sb', 'sbaf'] },
  { t: 'Clearance after you leave', h: '<li>Your rating requires the Top Secret-level investigation, so confirm what you actually hold before you plan around “only Secret.”</li><li>When you separate your access ends, but your eligibility stays on record.</li><li>A cleared employer can reinstate it within <b>24 months</b>, in days to weeks. After that it takes a new investigation.</li><li>You cannot keep it alive yourself. An employer has to sponsor it.</li><li>What kills a clearance: unpaid debt, drugs, alcohol incidents, lying on forms.</li>', s: ['clr', 'itcp'] },
  { t: 'VA disability claim', h: '<li>If service caused or worsened a health problem, you can file a claim <b>180 to 90 days before separation</b>. For you: {SB} to {BDD}.</li><li>Filing in that window is meant to get you a decision soon after you leave.</li><li>You need your service treatment records, so every issue has to be in them. Go to medical while you are in.</li><li>A rating of 10% or more pays a monthly tax-free amount. Receiving that pay also removes the VA loan funding fee.</li><li>A Veterans Service Officer helps you file for free. Do not pay anyone for this.</li>', s: ['bdd'] },
  { t: 'GI Bill', h: '<li>36 months of active duty earns 100% of the Post-9/11 GI Bill. You pass that on {GI}.</li><li>It covers 36 months of school: full in-state tuition at public schools, or up to $30,908 a year at private ones in 2026 to 2027.</li><li>It also pays a monthly housing allowance while you study and up to $1,000 a year for books.</li><li>The housing allowance is based on the school’s location. Online-only students get a lower flat rate, $1,261 a month in 2026 to 2027.</li><li>You do not get the housing allowance while still on active duty, so it is worth more after you are out.</li>', s: ['gib'] },
  { t: 'VA home loan', h: '<li><b>$0 down, no mortgage insurance.</b> There is a one-time funding fee: 2.15% on first use with nothing down. It can be rolled into the loan.</li><li>Example: on a $400,000 loan the fee is $8,600. Receiving VA disability pay removes it.</li><li>The property must be in the US and you must move in, usually within 60 days.</li><li>2 to 4 units are allowed if you live in one. That is the house hack.</li><li>You are already eligible on active duty. The blocker is being stationed overseas with nobody to occupy the home.</li>', s: ['val', 'fee'] },
  { t: 'House hack, step by step', h: '<li>Land the job first. Lenders want stable income, and the city follows the job.</li><li>Buy a duplex, triplex or fourplex with the VA loan. Live in one unit.</li><li>Rent from the other units pays down your mortgage. Lenders often want cash reserves and may only count the rent if you have landlord experience, so ask early.</li><li>Live there about a year, then you can move and rent your unit too.</li><li>Risks: repairs, empty months, bad tenants, and buying where the rent does not cover the payment. Run the numbers on the real listing, not a guess.</li>' },
  { t: 'Working overseas later', h: '<li>A VA loan cannot buy property outside the US, and a house hack needs you living in the US home first.</li><li>Your legal status in a host country usually ends with your orders. Staying means a job that sponsors you, such as a contractor role on a US base.</li><li>Order that works: US job and house first, a year lived in, then look at overseas or remote cleared roles.</li><li>Most cleared work is on-site. Fully remote cleared jobs exist but are fewer.</li>' }
 ] },
 { g: 'The future', items: [
  { t: 'If AI gets very strong', h: '<li><b>Nobody knows how this goes.</b> Anyone who says they are sure is selling something. So plan for three futures instead of betting on one.</li><li><b>Future 1, AI is a strong tool:</b> the people who use it well replace the people who do not. Most likely near term.</li><li><b>Future 2, AI takes over a lot of office work:</b> entry-level and routine jobs shrink first. Work that needs trust, physical access or accountability lasts longer.</li><li><b>Future 3, most jobs change beyond recognition:</b> what protects you then is owning assets, having savings and being able to learn fast. Not any one skill.</li><li><b>Why your path holds up in all three:</b> cleared work sits on closed networks, where new tech arrives slowly and a trusted human has to be accountable. Security work grows when there are more systems to attack. A house and savings do not care what your job title is.</li><li>A large employer survey from 2025 expected AI and big data, then networks and cybersecurity, to be the fastest-growing skills through 2030. That is a forecast, not a promise.</li>', s: ['wef'] },
  { t: 'What to study so AI helps you', h: '<li><b>Do not switch to studying AI instead.</b> Building AI models is a research field that mostly hires advanced degrees in math or computer science. Using and securing AI is open to you now.</li><li><b>Stack it on top:</b> security first, then cloud, then scripting. That order matches the Plan tab.</li><li><b>Learn to script.</b> Python and PowerShell. Use AI to help you write it, then make sure you can read every line.</li><li><b>Use AI the way a senior uses a junior:</b> hand it the first draft, then check it.</li><li><b>Skills that age slowest:</b> clear writing, explaining tech to non-tech people, staying calm when things break, and being the person who is trusted with access.</li><li><b>Hedge with ownership:</b> savings, TSP and the house. If work pays less in the future, owned assets matter more.</li>' },
  { t: 'The yearly check', h: '<li>Each December, answer five questions.</li><li>Is my record clean and my clearance safe?</li><li>Did I add a cert or a qual this year?</li><li>Is the card at zero and did savings grow every month?</li><li>Are my certs still current?</li><li>Did anything change in the world that should change the plan?</li><li>If the ground moves, the plan moves. The habits stay.</li>' }
 ] }
];

// Books. tl: the ideas in short, in plain words. act: one thing to do with it.
var BOOKS = [
 { id: 'b_simple', t: 'The Simple Path to Wealth', a: 'JL Collins', why: 'How to invest your pay without overthinking it.',
   tl: ['Spend less than you earn and stay out of debt. Everything else depends on that.', 'Put the difference into broad, low-cost index funds instead of picking stocks.', 'The market drops sometimes. The people who lose are the ones who sell when it does.', 'Savings buy freedom: the ability to say no to a bad job or a bad boss.'],
   act: 'Once the card is at zero, automate one investment and stop checking it daily.' },
 { id: 'b_set', t: 'Set for Life', a: 'Scott Trench', why: 'The house-hack playbook, written for people starting at zero.',
   tl: ['The first goal is a year of living costs saved, by cutting the big three: housing, transport and food.', 'House hacking removes your biggest bill and turns it into income.', 'Raise income with skills that pay more, not with overtime.', 'Track your net worth and your time, not only your paycheck.'],
   act: 'Write your savings rate for last month. Beat it next month.' },
 { id: 'b_psych', t: 'The Psychology of Money', a: 'Morgan Housel', why: 'Why behavior beats being smart with money.',
   tl: ['Doing well with money has more to do with how you behave than what you know.', 'Compounding needs time, so the main job is to stay in the game and not get wiped out.', 'Leave room for error. Plans that need everything to go right fail.', 'Wealth is what you do not see: the money that was not spent.'],
   act: 'Name the one purchase you make to impress people. Stop it for 90 days.' },
 { id: 'b_offers', t: '$100M Offers', a: 'Alex Hormozi', why: 'How to build something people pay for. Read before you start a side business.',
   tl: ['People pay for a result, so sell the outcome and not the product.', 'An offer gets stronger when the result is bigger, more certain, faster and takes less effort.', 'Pick a narrow group with a painful problem instead of selling to everyone.', 'Guarantees and bonuses lower the buyer’s risk.'],
   act: 'Before starting anything, write your offer in one sentence: who, what result, how fast.' },
 { id: 'b_atomic', t: 'Atomic Habits', a: 'James Clear', why: 'Systems for showing up daily. Fits the checklist on the Today tab.',
   tl: ['Small daily improvements compound into large changes.', 'Build systems, because goals alone do not change what you do each day.', 'Make the habit obvious, attractive, easy and satisfying.', 'Attach a new habit to one you already have. Missing once is fine. Missing twice starts a new habit.'],
   act: 'Tie Security+ to something fixed: straight after the shower, same seat, phone on do not disturb.' },
 { id: 'b_next', t: 'The Millionaire Next Door', a: 'Thomas Stanley and William Danko', why: 'What people who build wealth on normal pay actually do.',
   tl: ['Most wealthy people live well below what they could afford.', 'A big income is not wealth. What you keep is.', 'They plan and budget. It is not luck.', 'Looking rich and being rich usually pull in opposite directions.'],
   act: 'List what you spent last month to look a certain way. Decide what stays.' },
 { id: 'b_good', t: 'So Good They Can’t Ignore You', a: 'Cal Newport', why: 'Why rare skills beat passion. It is your whole plan in a book.',
   tl: ['Do not wait to find a passion. Get good at something valuable and the options follow.', 'Rare and valuable skills are career capital. You trade them for pay and freedom.', 'Deliberate practice, the uncomfortable kind, is how the capital is built.', 'Control over your work is earned with capital, not asked for.'],
   act: 'Pick the one skill that would make you hard to replace in your shop. Practice it on purpose this month.' },
 { id: 'b_babylon', t: 'The Richest Man in Babylon', a: 'George Clason', why: 'Short, old, and the source of “pay yourself first.”',
   tl: ['Keep at least a tenth of everything you earn before you spend any of it.', 'Control spending so wants do not eat the tenth.', 'Put savings to work, and only where the principal is safe.', 'Get advice from people who do the thing for a living.'],
   act: 'Check that your payday transfer runs before any spending does.' }
];

// Japanese national holidays in 2027. Shown only when the Japan layer is switched on in Settings.
var JP = [['2027-01-01', 'New Year’s Day (Japan)'], ['2027-01-11', 'Coming of Age Day'], ['2027-02-11', 'National Foundation Day'], ['2027-02-23', 'Emperor’s Birthday'], ['2027-03-22', 'Vernal Equinox Day (observed)'], ['2027-04-29', 'Showa Day, Golden Week starts'], ['2027-05-03', 'Constitution Memorial Day'], ['2027-05-04', 'Greenery Day'], ['2027-05-05', 'Children’s Day'], ['2027-07-19', 'Marine Day'], ['2027-08-11', 'Mountain Day'], ['2027-09-20', 'Respect for the Aged Day'], ['2027-09-23', 'Autumnal Equinox Day'], ['2027-10-11', 'Sports Day'], ['2027-11-03', 'Culture Day'], ['2027-11-23', 'Labor Thanksgiving Day']];

// Other fixed dates: [date, color, title, note, layer]. Rows with layer 'jp' show only with the Japan layer on.
var DATES = [
 ['2026-12-24', 'date', 'Christmas Eve', 'Couples’ night in Japan. Book dinner early.', 'jp'],
 ['2027-02-14', 'date', 'Valentine’s Day', 'In Japan the gift usually comes to you.', 'jp'],
 ['2027-03-14', 'date', 'White Day', 'Your turn: return the Valentine’s gift.', 'jp'],
 ['2027-02-07', 'sec', 'Sec+ week 9', 'Request the Navy COOL voucher.'],
 ['2027-02-14', 'sec', 'Sec+ week 10', 'Full review. Weak spots drill nightly.'],
 ['2027-02-21', 'sec', 'Sec+ week 11', 'Dion practice exams. Aim for 85% or better.'],
 ['2027-02-28', 'sec', 'Sec+ week 12', 'Final review and book the exam.'],
 ['2027-06-11', 'sec', 'SY0-701 retires', 'Last day to sit the English SY0-701.']
];

return { PH: PH, MS: MS, FIN: FIN, ORDER: ORDER, PAY: PAY, JOBS: JOBS, SRC: SRC, BR: BR, BOOKS: BOOKS, JP: JP, DATES: DATES };
})();
