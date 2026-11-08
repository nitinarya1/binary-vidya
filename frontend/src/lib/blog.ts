// Blog posts for /blog. Newest first.
//
// `body` is a small subset of Markdown, rendered by components/BlogBody.tsx:
//   ## heading, ### subheading, - bullet, 1. numbered, > note, ``` code fence ```,
//   and inline **bold**, `code` and [link text](/path).
// Blank lines separate blocks.
//
// House style: write like a senior engineer talking to a junior over chai. Concrete
// advice, real commands, honest trade-offs. No "in today's fast-paced world", no hype.

export interface BlogPost {
  slug: string;
  title: string;
  /** Under ~155 characters; used as the meta description. */
  description: string;
  /** ISO date. */
  date: string;
  updated?: string;
  tag: string;
  keywords: string[];
  body: string;
}

export const BLOG_AUTHOR = {
  name: 'Binary Vidya mentor team',
  bio: 'Written by the engineers who teach our weekend classes and review internship code. Binary Vidya was founded by NITians: by engineers, for engineers.',
};

export const BLOG_POSTS: BlogPost[] = [
  {
    slug: 'first-software-internship-second-third-year',
    title: 'How to get your first software internship in 2nd or 3rd year',
    description:
      'No referral, no big college brand? Here is the plan we give students: one solid project, a one-page resume, and 15 targeted applications a week.',
    date: '2026-11-09',
    tag: 'Internships',
    keywords: ['software internship for 2nd year students', 'how to get internship in 3rd year', 'internship without referral', 'first tech internship India'],
    body: `
Most students we talk to on counselling calls have the same worry: "Everyone wants experience, but how do I get experience without an internship?" It feels circular. It isn't, once you see what a small startup is actually checking when it reads your application.

A five-person team hiring an intern is not hoping for a genius. They want someone who won't need hand-holding for every small task. Your whole application has one job: make that easy to believe.

## Step 1: Build one project that looks like work

Not five tutorial projects. One project that looks like something a company would ship. Here is what makes the difference:

- **A real user.** Build it for your college fest, a relative's shop, your hostel mess. "Used by 40 students to book badminton courts" beats "Netflix clone" every single time.
- **A live link.** Deploy it. Vercel, Render and Netlify all have free tiers. A recruiter will click a link; they will not clone your repo.
- **A README that explains decisions.** Two lines on why you chose PostgreSQL over MongoDB tell an interviewer more than the whole codebase.
- **Commit history that looks human.** Forty small commits over three weeks reads very differently from one commit called "final".

## Step 2: A one-page resume, projects first

If you have no work experience, don't open with a "Career objective". Lead with the project. For each one, write what it does, the stack, and one number.

\`\`\`
Court Booking App  |  React, Node.js, PostgreSQL   [live] [github]
- Replaced the hostel's WhatsApp booking group; 40+ weekly users
- Cut double bookings to zero with a slot-locking API
\`\`\`

Skills go below that, and only list what you can answer questions on. If you list Docker, expect a Docker question.

## Step 3: Apply where your application gets read

Big-company internship portals get thousands of applications for a few seats. Your odds go up a lot with:

- **Early-stage startups** on Wellfound (AngelList), YC's Work at a Startup and LinkedIn's "1 to 50 employees" filter.
- **Direct messages to engineers**, not HR. Keep it under 80 words: who you are, the one project, one line on why their product.
- **Open-source issues** marked "good first issue" in tools you already use. A merged pull request is a reference.

Aim for about 15 targeted applications a week. Track them in a sheet: company, date, who you messaged, follow-up date. Following up once after 5 days is normal, not pushy.

## Step 4: Prepare for the two questions you will definitely get

"Walk me through your project" and "What would you do differently?" Practise both out loud. Talk about one bug that took you a whole evening and how you finally found it. Interviewers remember stories, not stack lists.

> If you want a mentor to look at your project and resume before you start applying, the [free counselling call](/get-counselling) is exactly for that.

## What about paid "internship programs"?

Be careful. A training internship, where you build projects under supervision, is useful when it is honest about being training. Ask any provider three things: who reviews my code, what will I build, and can an employer verify the certificate online? If they can't answer clearly, keep your money.
`,
  },
  {
    slug: 'dsa-or-development-first',
    title: 'DSA or development first? What we tell students on counselling calls',
    description:
      'The honest answer depends on your year and the companies you are aiming for. A simple way to split your time between DSA and projects.',
    date: '2026-11-09',
    tag: 'Career',
    keywords: ['DSA or development first', 'should I learn DSA or web development', 'DSA vs development for placements', 'how to balance DSA and projects'],
    body: `
This is the most common question on our counselling calls, and the internet gives you two loud, opposite answers. "Only DSA matters for placements." "DSA is useless, build projects." Both are half true.

Here is how we actually answer it, depending on who is asking.

## It depends on which interview you are walking into

Large product companies and most campus drives screen with an online coding test first. If you can't clear that round, nobody ever looks at your projects. So for them, DSA is the gate.

Startups and service companies hiring off-campus usually start with your resume and a conversation about what you built. There, a good project gets you the interview, and basic problem solving gets you through it.

Most students will apply to both kinds of company. So the real question isn't which one. It's how much of each, and when.

## The split we suggest

- **1st year:** Learn one language properly (C++, Java or Python). Do easy problems to get comfortable with loops, arrays and strings. Build something small and silly for fun.
- **2nd year:** Roughly 60% development, 40% DSA. This is the year to build the project that gets you an internship.
- **3rd year, first half:** Flip it, 40% development and 60% DSA. Internship tests and campus drives are coming.
- **Final year:** Mostly DSA revision and mock interviews, plus keeping one project polished and deployed.

## How to do DSA without burning out

Don't solve 800 random problems. Go pattern by pattern: two pointers, sliding window, binary search on the answer, BFS and DFS, basic DP. Around 150 well-chosen problems, each one understood well enough that you could explain it, beats 500 you copied from the editorial.

A rule we give every batch: if you are stuck for more than 40 minutes, read the hint, not the full solution. Then close it and write the code yourself the next day.

## How to do development without tutorial hell

Pick one stack and stay with it for six months. For most students that's JavaScript, React and Node.js, because you can build and deploy a full app on your own and the jobs are everywhere.

Watch one course, then stop watching and start building. The moment you get stuck on your own project is the moment you start actually learning.

> Not sure where you stand right now? The [free skill test](/skill-test) takes 15 minutes and has an Aptitude & DSA track as well as a Frontend track.

## The short version

DSA gets you through the door at companies that test first. Projects get you the door at companies that read resumes first, and they give you something to talk about in every interview. Do both. Just don't try to do both at full intensity in the same month.
`,
  },
  {
    slug: 'frontend-developer-roadmap-2027',
    title: 'Frontend developer roadmap for 2027: what to learn, and in what order',
    description:
      'A practical frontend roadmap from people who review junior code every week. What to learn, what to skip for now, and a project at each stage.',
    date: '2026-11-09',
    tag: 'Roadmaps',
    keywords: ['frontend developer roadmap 2027', 'how to become a frontend developer', 'react roadmap for beginners', 'web development roadmap India'],
    body: `
Most roadmaps you'll find are giant charts with 120 boxes. They're accurate, and almost useless when you're starting out, because they don't tell you what to ignore.

This is the order we teach in, with a small project at each stage so you know when to move on.

## Stage 1: HTML and CSS, properly (3 to 4 weeks)

- Semantic HTML: \`header\`, \`nav\`, \`main\`, \`button\` vs \`div\`. It matters for accessibility and SEO.
- The box model, Flexbox and Grid. Get Flexbox until you stop guessing.
- Responsive design with media queries. Design for a 360px phone first.

**Project:** Rebuild the landing page of a site you use every day, from a screenshot, without looking at its code.

## Stage 2: JavaScript, the parts that matter (5 to 6 weeks)

- Variables, functions, arrays and objects. Then \`map\`, \`filter\` and \`reduce\` until they feel natural.
- The DOM: selecting elements, events, updating the page.
- Async code: promises, \`async\`/\`await\`, and \`fetch\`. This is where most beginners get stuck, so give it time.

\`\`\`js
async function loadRepos(user) {
  const res = await fetch(\`https://api.github.com/users/\${user}/repos\`);
  if (!res.ok) throw new Error('GitHub said ' + res.status);
  return res.json();
}
\`\`\`

**Project:** A GitHub profile viewer. Type a username, show their repos, handle "user not found" nicely.

## Stage 3: Git and the terminal (1 week, then forever)

Learn \`git add\`, \`commit\`, \`push\`, \`pull\`, branches and pull requests. Use them for every project from now on. Interviewers do look at your commit history.

## Stage 4: React (6 to 8 weeks)

- Components, props and state. \`useState\` and \`useEffect\`, and when you don't need \`useEffect\`.
- Lists, forms and lifting state up.
- Fetching data, with loading and error states.
- Routing.

**Project:** Something with a real backend API, auth and at least three pages. See our [list of React project ideas](/blog/react-project-ideas-for-resume) for options that aren't a todo app.

## Stage 5: The things that make you employable (4 to 6 weeks)

- **TypeScript.** Most new frontend codebases use it. Start with typing props and API responses.
- **Next.js.** Server rendering, routing, and why SEO teams care.
- **Testing basics.** One or two tests with Vitest or Jest, so you can talk about it.
- **Deployment.** Put everything on Vercel or Netlify with a custom domain.

## What to skip for now

Redux (until you have a real reason), micro-frontends, every new CSS framework, and debating which state library is best. None of these will get you your first job. A deployed, working app will.

> We teach this exact path in our [weekend training and internship](/training-and-internship): four weeks of live classes, then two months of projects with code reviews.

## How long will it take?

If you put in 10 to 12 hours a week, roughly six months to be ready for frontend internship interviews. Faster if you build more and watch less.
`,
  },
  {
    slug: 'react-project-ideas-for-resume',
    title: '7 React project ideas that are better than another todo app',
    description:
      'Project ideas that show recruiters you can handle real problems: auth, payments, real-time updates, caching and messy data.',
    date: '2026-11-09',
    tag: 'Projects',
    keywords: ['react project ideas for resume', 'react projects for beginners', 'full stack project ideas for students', 'projects to get internship'],
    body: `
A recruiter skimming your resume has seen a hundred weather apps and todo lists. They're fine for learning, but they don't separate you from anyone else.

A good resume project has one interesting problem in it, something you had to think through. Here are seven, each with the problem that makes it worth building.

## 1. Hostel or society complaint tracker

Students raise complaints (water, Wi-Fi, mess food), wardens update the status, and everyone can see how long things take.

**The interesting part:** roles and permissions. A student can't mark their own complaint as resolved. You'll learn auth properly.

## 2. Expense splitter for trips

Like Splitwise, for your friend group. Add expenses, and the app works out who owes whom with the fewest transfers.

**The interesting part:** the settle-up algorithm. It's a nice small graph problem, and you can talk about it in an interview.

## 3. Live quiz for classrooms

The host shows a question, everyone answers on their phone, and a leaderboard updates live.

**The interesting part:** real-time updates with WebSockets (Socket.IO is fine). Handling someone who disconnects mid-quiz.

## 4. College event ticketing with payments

List events, sell tickets, generate a QR code, and scan it at the door.

**The interesting part:** payments in test mode (Razorpay and Stripe both have one), plus making sure one QR code can't be used twice.

## 5. Job tracker with a Chrome extension

Save a job listing from any site with one click, then track it through applied, interview and offer.

**The interesting part:** a browser extension talking to your own API. Most applicants have never built one.

## 6. Library or notes search with filters

Upload PDFs of notes, search inside them, filter by subject and semester.

**The interesting part:** full-text search and pagination. Try it with 5,000 records and see what breaks.

## 7. Dashboard on a public dataset

Pick something like Indian railway delays, air quality or IPL scores. Clean the data and build charts with filters.

**The interesting part:** messy real data. Writing down what you cleaned and why is a great talking point.

## How to make any of these resume-ready

- Deploy it and put the live link at the top of the README.
- Add a short "Decisions" section to the README: why this database, what you would change.
- Seed it with demo data so a recruiter isn't looking at an empty screen.
- Add a demo login (\`demo@example.com\`) so nobody has to sign up.

> Building one of these during our internship gets you mentor reviews on every pull request. See the [training and internship program](/training-and-internship).
`,
  },
  {
    slug: 'how-to-verify-internship-certificate',
    title: 'How to tell if an internship certificate is real: a checklist',
    description:
      'Fake internship certificates are easy to make. Here is how recruiters and students can check one in under two minutes.',
    date: '2026-11-09',
    tag: 'Certificates',
    keywords: ['how to verify internship certificate', 'fake internship certificate', 'check certificate authenticity online', 'internship certificate verification India'],
    body: `
Anyone with Canva can make an internship certificate in ten minutes. Recruiters know this, which is why a certificate on its own carries less weight every year. A certificate that can be checked still carries weight.

Whether you're a recruiter screening resumes or a student choosing where to spend your money, here's what to check.

## The two-minute check

1. **Is there a unique certificate ID?** Not just a name and a date. A real system gives every certificate its own ID.
2. **Can you look up that ID on the issuer's own website?** Type the domain in yourself. Don't trust a link printed on the certificate, since that can be faked too.
3. **Does the lookup show the same details?** Name, program, dates. If anything differs, ask.
4. **Is there a QR code, and where does it go?** Scan it and check that the domain in your browser belongs to the issuer, not to a lookalike.
5. **Does the company actually exist?** Look for a registered legal name, an address, and a LinkedIn page with real employees.

## Red flags

- The certificate gives a duration but no dates.
- "Verification" is just an email address you have to write to.
- The issuer has no website, or the website has no way to look up certificates.
- Dozens of skills are listed for a two-week program.
- The signature belongs to someone you can't find anywhere.

## For students: questions to ask before you pay

If you're paying for a training or internship program, the certificate is the least important thing you get. Ask:

- **What will I build?** You want named projects, not "real-time industry exposure".
- **Who reviews my work?** Working engineers, or nobody?
- **Can an employer verify my certificate online, by ID?**

If the answers are vague, keep looking.

## How verification works at Binary Vidya

Every certificate we issue has an ID starting with **BV-** and a QR code. Anyone can enter the ID at [binaryvidya.com/verify-certificate](/verify-certificate) and see the holder's name, the program and the issue date, without logging in. If a certificate claims to be ours and doesn't show up there, it isn't ours, and we'd like to hear about it at support@binaryvidya.com.

> Adding a certificate to LinkedIn? Put the certificate ID in the "Credential ID" field and the verification page in "Credential URL", so anyone viewing your profile can check it in one click.
`,
  },
  {
    slug: 'off-campus-placement-plan-final-year',
    title: 'Off-campus placements: a 12-week plan for final-year students',
    description:
      'Campus drives didn’t work out? A week-by-week plan covering resume, DSA revision, projects and applications for off-campus software jobs.',
    date: '2026-11-09',
    tag: 'Placements',
    keywords: ['off campus placement preparation', 'how to get job off campus', 'final year placement plan', 'fresher software job India'],
    body: `
If campus placements didn't go your way, you're not behind for good. A lot of engineers we know got their first job off campus. It takes a plan and some patience, because the process is slower and nobody schedules your interviews for you.

Here's a 12-week plan, assuming about 3 to 4 hours a day alongside your final-year work.

## Weeks 1 and 2: Fix the basics

- Rewrite your resume to one page, projects first. Every bullet should say what you did and include a number.
- Clean up GitHub: pin your two best repos and give each one a proper README with a live link.
- Update LinkedIn: a clear headline ("Final-year CSE | React, Node.js | Looking for SDE roles"), a real photo, and your projects in the Featured section.
- Make a tracking sheet with columns for company, role, link, date applied, contact and status.

## Weeks 3 to 6: DSA revision, pattern by pattern

Two patterns a week, about 15 problems each:

- Week 3: arrays and hashing, two pointers
- Week 4: sliding window, binary search
- Week 5: linked lists, stacks and queues, trees
- Week 6: graphs (BFS and DFS), basic DP

Start applying in week 3. Don't wait until you feel ready. You won't.

## Weeks 7 and 8: Make one project interview-proof

Take your best project and be able to answer, without notes:

- Why did you choose this stack?
- What happens when two users do the same thing at the same time?
- What would break with 10,000 users, and how would you fix it?
- What would you build next?

If you can't answer something, go and add it, or at least understand it well enough to explain.

## Weeks 9 and 10: Mock interviews

Do at least four mock interviews with someone who isn't a friend being nice to you. Record yourself if you can. Most people find they ramble on "tell me about yourself", so fix that first. Ninety seconds: who you are, what you built, what you want next.

> Our [Placement Prep Pack](/placement-prep) includes two mock interviews with working engineers and a resume review, if you want structured feedback.

## Weeks 11 and 12: Volume and follow-up

By now you should be sending 20 to 30 targeted applications a week:

- Company career pages directly, not only job boards.
- LinkedIn posts from engineers saying "we're hiring". Reply with a short note and your project link.
- Referrals: message alumni from your college. Be specific about the role, and attach your resume so they don't have to ask.

Follow up once after a week. Then move on.

## Keep going after week 12

Off-campus hiring comes in waves, often after appraisal cycles and at the start of quarters. Keep applying, keep one DSA problem a day going, and keep improving the project. Most people who stop do so a few weeks before something would have come through.
`,
  },
];

export function getPost(slug: string) {
  return BLOG_POSTS.find((p) => p.slug === slug);
}

export function readingMinutes(body: string) {
  return Math.max(1, Math.round(body.trim().split(/\s+/).length / 220));
}

export function formatDate(iso: string) {
  return new Date(iso + 'T00:00:00+05:30').toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
    timeZone: 'Asia/Kolkata',
  });
}
