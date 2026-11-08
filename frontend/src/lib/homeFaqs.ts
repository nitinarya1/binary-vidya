// Questions shown on the home page. The same list feeds the FAQPage structured data in
// app/page.tsx, so what Google reads always matches what visitors see.
// Phrased the way people search ("Is Binary Vidya legit", "Binary Vidya internship fee").

export interface Faq {
  q: string;
  a: string;
}

export const HOME_FAQS: Faq[] = [
  {
    q: 'What is Binary Vidya?',
    a: 'Binary Vidya is a Bengaluru-based coding institute that runs live weekend training followed by a 2-month industrial internship. Students also get self-paced video courses and certificates that anyone can verify online.',
  },
  {
    q: 'Is Binary Vidya legit?',
    a: 'Yes. Binary Vidya is run by Binary Vidya Technologies Pvt. Ltd. and is ISO 9001:2015 certified. Every certificate it issues has a unique ID and QR code, so a recruiter can confirm it on binaryvidya.com/verify-certificate in a few seconds.',
  },
  {
    q: 'How much does the Binary Vidya training and internship cost?',
    a: 'The training fee is ₹2,400 (listed at ₹7,999). The 2-month internship that follows is included at no extra cost. You pay once, through Razorpay, using UPI, card, net banking or a wallet.',
  },
  {
    q: 'Are the classes online or offline?',
    a: 'Classes are live and online, every Saturday and Sunday, so they fit around college and work. Each session is recorded, and you can rewatch it any time from your dashboard.',
  },
  {
    q: 'How long is the program?',
    a: 'About three months in total: 4 weeks of live training, then a 2-month internship where you build and ship projects with code reviews from mentors.',
  },
  {
    q: 'Who can join?',
    a: 'College students in any year, recent graduates and working professionals. You do not need a computer science degree. If you can use a laptop and are willing to practise, you can keep up.',
  },
  {
    q: 'What certificates will I get?',
    a: 'Four documents: a training completion certificate, a 2-month internship experience letter, a letter of recommendation from your mentor, and a project transcript.',
  },
  {
    q: 'How do I verify a Binary Vidya certificate?',
    a: 'Open binaryvidya.com/verify-certificate and enter the certificate ID printed on the document (it starts with BV-), or scan its QR code. The page shows the holder, the program and the issue date.',
  },
  {
    q: 'Can I add the certificate to LinkedIn?',
    a: 'Yes. Add it under Licenses & certifications, use Binary Vidya as the issuing organisation, and paste your certificate ID and verification link so anyone can check it.',
  },
  {
    q: 'Not sure which program to pick?',
    a: 'Book a free counselling call at binaryvidya.com/get-counselling. A mentor will look at your background and suggest a track. There is no obligation to enrol.',
  },
];
