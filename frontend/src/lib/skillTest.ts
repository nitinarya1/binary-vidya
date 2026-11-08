// Free skill test: tracks, questions and the score-based offer.
// SERVER ONLY for the answers: pages get questions through /api/skill-test, which strips `answer`.

export type SkillQuestion = { q: string; options: string[]; answer: number };
export type SkillTrack = { id: string; label: string; blurb: string; recommend: string; questions: SkillQuestion[] };

export const TEST_MINUTES = 15;
export const OFFER_HOURS = 48;

// Score-based discount. Checked from the top; the first band the score reaches wins.
export const OFFER_BANDS = [
  { minPercent: 80, discount: 30, label: 'Excellent' },
  { minPercent: 50, discount: 20, label: 'Good' },
  { minPercent: 0, discount: 10, label: 'Getting started' },
] as const;

// Highest discount in rupees, so a 30% coupon can't take a large amount off the biggest program.
export const OFFER_MAX_DISCOUNT = 3000;

export function offerFor(percent: number) {
  return OFFER_BANDS.find((b) => percent >= b.minPercent) || OFFER_BANDS[OFFER_BANDS.length - 1];
}

export const SKILL_TRACKS: SkillTrack[] = [
  {
    id: 'frontend',
    label: 'Frontend (HTML, CSS, JavaScript, React)',
    blurb: 'For students building websites and web apps.',
    recommend: '/training-and-internship',
    questions: [
      { q: 'Which HTML element is the right one for the main navigation links of a page?', options: ['<div>', '<nav>', '<section>', '<menu>'], answer: 1 },
      { q: 'What does `display: flex` do to an element?', options: ['Hides it', 'Makes its children lay out in a row or column', 'Makes it float left', 'Makes it full width'], answer: 1 },
      { q: 'Which CSS selector has the highest specificity?', options: ['.card', 'div', '#header', 'div p'], answer: 2 },
      { q: 'What is printed?\n\nconsole.log(typeof null);', options: ['"null"', '"undefined"', '"object"', '"number"'], answer: 2 },
      { q: 'What is the difference between `let` and `const`?', options: ['const cannot be reassigned', 'let is function-scoped', 'const is hoisted, let is not', 'There is no difference'], answer: 0 },
      { q: 'What does `[1, 2, 3].map(x => x * 2)` return?', options: ['[1, 2, 3]', '6', '[2, 4, 6]', 'undefined'], answer: 2 },
      { q: 'What is printed?\n\nconsole.log(0.1 + 0.2 === 0.3);', options: ['true', 'false', 'TypeError', 'undefined'], answer: 1 },
      { q: 'Which value is truthy in JavaScript?', options: ['0', '""', '[]', 'null'], answer: 2 },
      { q: 'What does `await` do inside an async function?', options: ['Stops the whole browser', 'Waits for a Promise to settle before continuing', 'Runs code in a new thread', 'Retries a failed request'], answer: 1 },
      { q: 'In React, what should you use to keep a value that changes and re-renders the component?', options: ['A normal variable', 'useState', 'useRef', 'props'], answer: 1 },
      { q: 'Why does React need a `key` prop on list items?', options: ['For CSS styling', 'To identify items between renders', 'To sort the list', 'It is only for accessibility'], answer: 1 },
      { q: 'When does `useEffect(() => {...}, [])` run?', options: ['On every render', 'Once after the first render', 'Never', 'Before the first render'], answer: 1 },
      { q: 'Which HTTP method is normally used to create a new resource?', options: ['GET', 'POST', 'DELETE', 'HEAD'], answer: 1 },
      { q: 'What does `box-sizing: border-box` change?', options: ['Width includes padding and border', 'Adds a border to every box', 'Removes margins', 'Makes boxes square'], answer: 0 },
      { q: 'Which is the best way to make an image accessible?', options: ['Add a title attribute', 'Add meaningful alt text', 'Make it larger', 'Use a background image'], answer: 1 },
    ],
  },
  {
    id: 'backend',
    label: 'Backend (Node.js, APIs, Databases)',
    blurb: 'For students building servers, APIs and databases.',
    recommend: '/training-and-internship',
    questions: [
      { q: 'What does REST stand for?', options: ['Remote Execution of Server Tasks', 'Representational State Transfer', 'Reliable Endpoint Service Technology', 'Request State Transfer'], answer: 1 },
      { q: 'Which HTTP status code means "Not Found"?', options: ['200', '301', '404', '500'], answer: 2 },
      { q: 'Which status code fits best when a user is not logged in?', options: ['401', '403', '404', '422'], answer: 0 },
      { q: 'Node.js runs JavaScript on…', options: ['Many threads by default', 'A single main thread with an event loop', 'The GPU', 'The browser only'], answer: 1 },
      { q: 'In Express, what is middleware?', options: ['A database', 'A function that runs between the request and the response', 'A front-end library', 'A type of route parameter'], answer: 1 },
      { q: 'Which SQL clause filters rows after GROUP BY?', options: ['WHERE', 'HAVING', 'ORDER BY', 'LIMIT'], answer: 1 },
      { q: 'What does a database index mainly improve?', options: ['Write speed', 'Read/query speed', 'Disk space', 'Security'], answer: 1 },
      { q: 'Which join returns only rows that match in both tables?', options: ['LEFT JOIN', 'RIGHT JOIN', 'INNER JOIN', 'FULL OUTER JOIN'], answer: 2 },
      { q: 'How should passwords be stored?', options: ['As plain text', 'Base64 encoded', 'Hashed with a slow algorithm like bcrypt', 'Encrypted with a key in the code'], answer: 2 },
      { q: 'What is a JWT mainly used for?', options: ['Storing images', 'Carrying signed identity claims between client and server', 'Compressing JSON', 'Database migrations'], answer: 1 },
      { q: 'MongoDB stores data as…', options: ['Tables and rows', 'Documents (JSON-like)', 'Key-value pairs only', 'Graphs'], answer: 1 },
      { q: 'What does an environment variable like DATABASE_URL help with?', options: ['Keeping secrets and config out of the code', 'Making the app faster', 'Styling the app', 'Writing tests'], answer: 0 },
      { q: 'What does "idempotent" mean for an API call?', options: ['It is very fast', 'Calling it many times has the same effect as calling it once', 'It needs no login', 'It returns JSON'], answer: 1 },
      { q: 'Which attack is prevented by using parameterised queries?', options: ['XSS', 'SQL injection', 'CSRF', 'DDoS'], answer: 1 },
      { q: 'What is CORS about?', options: ['Which websites may call your API from a browser', 'Compressing responses', 'Caching pages', 'Database replication'], answer: 0 },
    ],
  },
  {
    id: 'python',
    label: 'Python & Data',
    blurb: 'For students into Python, data analysis or AI.',
    recommend: '/courses',
    questions: [
      { q: 'What is printed?\n\nprint(len("hello"))', options: ['4', '5', '6', 'Error'], answer: 1 },
      { q: 'Which data type is immutable?', options: ['list', 'dict', 'set', 'tuple'], answer: 3 },
      { q: 'What is printed?\n\nprint(7 // 2)', options: ['3.5', '3', '4', '1'], answer: 1 },
      { q: 'What does `[x*x for x in range(3)]` give?', options: ['[1, 4, 9]', '[0, 1, 4]', '[0, 1, 2]', '[0, 2, 4]'], answer: 1 },
      { q: 'How do you get the value for key "a" from a dict safely, with a default?', options: ['d["a"]', 'd.get("a", 0)', 'd.find("a")', 'd.value("a")'], answer: 1 },
      { q: 'What keyword defines a function?', options: ['func', 'function', 'def', 'lambda only'], answer: 2 },
      { q: 'What does `self` refer to inside a class method?', options: ['The class itself', 'The current object', 'The parent class', 'The module'], answer: 1 },
      { q: 'Which library is mainly used for data frames?', options: ['NumPy', 'pandas', 'requests', 'Flask'], answer: 1 },
      { q: 'In pandas, what does `df.head()` show by default?', options: ['The column names only', 'The first 5 rows', 'The last 5 rows', 'Summary statistics'], answer: 1 },
      { q: 'What is printed?\n\nprint(bool([]))', options: ['True', 'False', 'None', 'Error'], answer: 1 },
      { q: 'How do you handle an error in Python?', options: ['try / except', 'catch / throw', 'if / error', 'on error resume'], answer: 0 },
      { q: 'What does `with open("f.txt") as f:` make sure of?', options: ['The file is created', 'The file is closed afterwards', 'The file is read-only', 'The file is deleted'], answer: 1 },
      { q: 'Which of these is a supervised learning task?', options: ['Clustering customers', 'Predicting house prices from labelled data', 'Reducing dimensions', 'Finding anomalies without labels'], answer: 1 },
      { q: 'What is overfitting?', options: ['The model is too simple', 'The model learns the training data too closely and fails on new data', 'The data is too large', 'Training takes too long'], answer: 1 },
      { q: 'What does `pip install` do?', options: ['Runs a script', 'Installs a Python package', 'Creates a virtual environment', 'Updates Python'], answer: 1 },
    ],
  },
  {
    id: 'dsa',
    label: 'Aptitude & DSA',
    blurb: 'For placement rounds: logic, data structures and algorithms.',
    recommend: '/placement-prep',
    questions: [
      { q: 'What is the time complexity of binary search on a sorted array?', options: ['O(n)', 'O(log n)', 'O(n log n)', 'O(1)'], answer: 1 },
      { q: 'Which data structure works Last In, First Out?', options: ['Queue', 'Stack', 'Heap', 'Linked list'], answer: 1 },
      { q: 'Which data structure is best for checking "have I seen this value?" in O(1) on average?', options: ['Array', 'Hash set', 'Linked list', 'Binary tree'], answer: 1 },
      { q: 'What is the worst-case time complexity of quicksort?', options: ['O(n log n)', 'O(n)', 'O(n²)', 'O(log n)'], answer: 2 },
      { q: 'Breadth-first search uses which structure?', options: ['Stack', 'Queue', 'Heap', 'Hash map'], answer: 1 },
      { q: 'How many edges does a tree with 10 nodes have?', options: ['10', '9', '11', 'Depends on the tree'], answer: 1 },
      { q: 'Which traversal of a binary search tree gives sorted order?', options: ['Pre-order', 'In-order', 'Post-order', 'Level-order'], answer: 1 },
      { q: 'Finding the shortest path in a graph with non-negative weights usually uses…', options: ["Dijkstra's algorithm", 'DFS', 'Bubble sort', "Kruskal's algorithm"], answer: 0 },
      { q: 'What does dynamic programming rely on?', options: ['Random guesses', 'Overlapping subproblems and storing their results', 'Sorting first', 'Recursion without memory'], answer: 1 },
      { q: 'A train 120 m long passes a pole in 6 seconds. What is its speed?', options: ['20 m/s', '72 m/s', '12 m/s', '24 m/s'], answer: 0 },
      { q: 'If 5 workers finish a job in 12 days, how long will 6 workers take?', options: ['10 days', '14.4 days', '11 days', '9 days'], answer: 0 },
      { q: 'What comes next? 2, 6, 12, 20, 30, …', options: ['40', '42', '36', '44'], answer: 1 },
      { q: 'A price rises by 20% and then falls by 20%. The final price is…', options: ['The same', '4% lower', '4% higher', '2% lower'], answer: 1 },
      { q: 'The average of 5 numbers is 20. One number is removed and the average becomes 18. What was removed?', options: ['28', '20', '22', '30'], answer: 0 },
      { q: 'In how many ways can 3 people sit in a row?', options: ['3', '6', '9', '27'], answer: 1 },
    ],
  },
];

export function publicTracks() {
  return SKILL_TRACKS.map((t) => ({ id: t.id, label: t.label, blurb: t.blurb, count: t.questions.length }));
}

export function publicQuestions(trackId: string) {
  const track = SKILL_TRACKS.find((t) => t.id === trackId);
  if (!track) return null;
  return {
    id: track.id,
    label: track.label,
    minutes: TEST_MINUTES,
    questions: track.questions.map((q) => ({ q: q.q, options: q.options })),
  };
}
