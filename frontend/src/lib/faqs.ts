// Questions for /faq, grouped by topic. The same list feeds the page's FAQPage structured
// data, so what Google reads always matches what visitors see.
// Write answers the way a mentor would say them on a call: short, specific, no sales talk.
// Prices and counts must match lib/placementPrep.ts, lib/skillTest.ts and the program pages.

import { HOME_FAQS, type Faq } from './homeFaqs';

export interface FaqGroup {
  id: string;
  title: string;
  items: Faq[];
}

const home = (q: string): Faq => {
  const f = HOME_FAQS.find((x) => x.q === q);
  if (!f) throw new Error(`Missing home FAQ: ${q}`);
  return f;
};

export const FAQ_GROUPS: FaqGroup[] = [
  {
    id: 'about',
    title: 'About Binary Vidya',
    items: [
      home('What is Binary Vidya?'),
      {
        q: 'Who started Binary Vidya?',
        a: 'Binary Vidya was started by NITians: engineers who studied at National Institutes of Technology and went on to write software for a living. We built the kind of program we wish we had in second year. That is also why we say "by engineers, for engineers": every class is taught, and every project reviewed, by people who ship code at work.',
      },
      home('Is Binary Vidya legit?'),
      {
        q: 'Where are you based?',
        a: 'Our office is in Bellandur, Bengaluru. Classes are online, so students join from all over India. You can reach the team at support@binaryvidya.com.',
      },
      {
        q: 'Who are the mentors?',
        a: 'Working software engineers. They take the live weekend classes and review your internship projects. You learn from people who deal with real codebases, deadlines and code reviews in their day jobs.',
      },
    ],
  },
  {
    id: 'program',
    title: 'Training and internship',
    items: [
      home('Are the classes online or offline?'),
      home('How long is the program?'),
      home('Who can join?'),
      {
        q: 'What do I actually build during the internship?',
        a: 'Two projects: a minor project and then a larger major project. You work from a written brief, push your code to GitHub and get review comments from a mentor. By the end you have a real commit history and two deployed apps to talk about in interviews.',
      },
      {
        q: 'I missed a weekend class. What now?',
        a: 'Every class is recorded and you can rewatch it from your dashboard. Catch up before the next session and bring your doubts to the mentor.',
      },
      {
        q: 'How many hours a week should I plan for?',
        a: 'Roughly 6 hours on the weekend for live classes, plus 4 to 6 hours during the week for practice and assignments. During the internship months, plan for about 8 to 10 hours a week of project work.',
      },
    ],
  },
  {
    id: 'fees',
    title: 'Fees and payment',
    items: [
      home('How much does the Binary Vidya training and internship cost?'),
      {
        q: 'Can I pay in instalments?',
        a: 'At ₹2,400 most students pay in one go. If that is hard for you right now, write to support@binaryvidya.com before you enrol and we will see what we can work out.',
      },
      {
        q: 'Do you offer discounts?',
        a: 'Take the free 15-minute skill test. Depending on your score you get a 10%, 20% or 30% off code. Students who join through a campus ambassador also get 10% off. Only one coupon applies per order.',
      },
      {
        q: 'What is your refund policy?',
        a: 'Write to support@binaryvidya.com with your order ID and the reason. Refund and cancellation requests are handled case by case, as set out in our terms of use.',
      },
    ],
  },
  {
    id: 'certificates',
    title: 'Certificates',
    items: [
      home('What certificates will I get?'),
      home('How do I verify a Binary Vidya certificate?'),
      home('Can I add the certificate to LinkedIn?'),
      {
        q: 'Will a certificate get me a job?',
        a: 'On its own, no certificate will. What gets interviews is the work behind it: projects you can explain, code a recruiter can open, and a mentor who can vouch for you. The certificate is proof that the work happened, and the verification link lets anyone check it in seconds.',
      },
    ],
  },
  {
    id: 'other',
    title: 'Other programs',
    items: [
      {
        q: 'What is the Placement Prep Pack?',
        a: 'Two mock interviews with working engineers, a resume review, a LinkedIn profile review and a sheet of 150 common fresher interview questions with answers. It costs ₹1,499 and is separate from the training program.',
      },
      {
        q: 'What is the free skill test?',
        a: 'A 15-minute multiple-choice test in one of four tracks: frontend, backend, Python and data, or aptitude and DSA. You see your score straight away, a suggestion on what to study next, and a discount code based on how you did.',
      },
      {
        q: 'How does the campus ambassador program work?',
        a: 'You get a personal code. Students at your college get 10% off with it, and you earn 10% of what each of them pays, sent to your UPI every month.',
      },
      home('Not sure which program to pick?'),
    ],
  },
];

export const ALL_FAQS: Faq[] = FAQ_GROUPS.flatMap((g) => g.items);
