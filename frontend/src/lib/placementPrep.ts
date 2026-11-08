// The Placement Prep Pack is a fixed product, not a Course document.
// Change the price or what's included here; the page and the payment route both read from this.
export const PLACEMENT_PREP_PACK = {
  slug: 'placement-prep-pack',
  title: 'Placement Prep Pack',
  price: 1499,
  originalPrice: 3999,
  category: 'Placement Preparation',
  includes: [
    {
      title: '2 mock interviews',
      text: 'One technical and one HR round with a working engineer, each 45 minutes, with written feedback after.',
    },
    {
      title: 'Resume review',
      text: 'A mentor marks up your resume line by line and you get one re-review after you fix it.',
    },
    {
      title: 'LinkedIn profile review',
      text: 'Headline, about section, projects and skills, checked against what recruiters search for.',
    },
    {
      title: 'Interview question sheet',
      text: '150 DSA, JavaScript, SQL, OOP and HR questions asked in fresher interviews, with model answers.',
    },
    {
      title: 'Placement-ready certificate',
      text: 'Issued once you finish both mock interviews, with a verification link like our other certificates.',
    },
  ],
  steps: [
    'Pay and you get a confirmation email straight away.',
    'Our placement team calls you within 1 working day to book your interview slots.',
    'Send us your resume and LinkedIn link. Reviews come back within 3 working days.',
    'Finish both mock interviews within 30 days of paying.',
  ],
} as const;
