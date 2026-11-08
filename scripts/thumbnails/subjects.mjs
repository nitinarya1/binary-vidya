// Content for each course / program thumbnail. Each one shows a real piece of the
// subject (code, terminal output, a hand-drawn diagram or a worked table) instead of
// stock 3D laptops and robots, so the thumbnails look like a teacher made them.
//
// theme: 'paper' (cream graph paper) or 'board' (dark chalkboard)
// title: lines of the big title; wrap a word in *stars* to mark it with a highlighter
// note:  handwritten line above the title
// stack: tools, shown as plain mono text
// card:  { kind: 'code' | 'terminal' | 'sketch' | 'table', ... }
// scribble: handwritten annotation next to the card

const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

// Tiny syntax colouring in one pass, so inserted markup is never re-matched.
export function highlight(code, lang) {
  const kw = {
    py: 'def|return|import|from|for|in|if|else|with|as|class|None|True|False|print',
    cpp: 'int|while|return|if|else|for|vector|auto|const|void|bool',
    js: 'const|let|return|await|async|function|export|default|import|from|if|else|new',
    dart: 'class|extends|return|final|const|Widget|build|override|void|new|var|int',
    c: 'int|void|while|for|return|if|else|uint8_t|volatile|define|include',
    sql: 'SELECT|FROM|WHERE|GROUP|BY|ORDER|DESC|ASC|AS|JOIN|ON|SUM|COUNT|AVG|LIMIT|ROUND',
  }[lang];
  const comment = lang === 'py' ? '#.*' : lang === 'sql' ? '--.*' : '//.*';
  const token = new RegExp(`(${comment})|("(?:[^"\\\\]|\\\\.)*"|'(?:[^'\\\\]|\\\\.)*')|\\b(${kw})\\b|\\b(\\d+(?:\\.\\d+)?)\\b`, 'g');
  return code
    .split('\n')
    .map((line) => {
      let out = '';
      let last = 0;
      for (const m of line.matchAll(token)) {
        out += esc(line.slice(last, m.index));
        const cls = m[1] ? 'c' : m[2] ? 's' : m[3] ? 'k' : 'n';
        out += `<span class="${cls}">${esc(m[0])}</span>`;
        last = m.index + m[0].length;
      }
      out += esc(line.slice(last));
      return out || '&nbsp;';
    })
    .join('\n');
}

export const subjects = [
  {
    slug: 'course-generative-ai-llm',
    target: 'course/6ac03c70ef0af2d2906f7619',
    theme: 'board',
    note: 'build it, not just prompt it',
    title: ['*Generative AI*', '& LLMs'],
    stack: 'Python · OpenAI / Claude APIs · LangChain · RAG',
    card: {
      kind: 'code',
      file: 'ask_docs.py',
      lang: 'py',
      code: `def answer(question):
    # 1. find the 4 closest chunks
    hits = db.search(embed(question), k=4)
    context = "\\n".join(h.text for h in hits)

    # 2. let the model answer from them
    reply = llm.chat(
        system="Answer only from the context.",
        user=f"{context}\\n\\nQ: {question}",
    )
    return reply.text`,
    },
    scribble: { text: 'this is RAG ↑', at: 'below' },
  },
  {
    slug: 'course-dsa',
    target: 'course/6ab81673953ffa25060a8d24',
    theme: 'paper',
    note: 'from brute force to optimal',
    title: ['Data Structures', '& *Algorithms*'],
    stack: 'C++ · Java · Python · LeetCode patterns',
    card: {
      kind: 'code',
      file: 'binary_search.cpp',
      lang: 'cpp',
      code: `int search(vector<int>& a, int x) {
    int lo = 0, hi = a.size() - 1;
    while (lo <= hi) {
        int mid = lo + (hi - lo) / 2;
        if (a[mid] == x) return mid;
        if (a[mid] < x) lo = mid + 1;
        else hi = mid - 1;
    }
    return -1;
}`,
    },
    scribble: { text: 'O(log n)  — halve it every step', at: 'below' },
  },
  {
    slug: 'internship-ui-ux',
    target: 'program/6ac2419cc28f189978c64ecf',
    theme: 'paper',
    note: 'internship · real client briefs',
    title: ['*UI/UX* Design', 'Internship'],
    stack: 'Figma · user research · wireframes · prototyping',
    card: { kind: 'sketch', sketch: 'wireframe' },
    scribble: { text: 'start on paper, then Figma', at: 'below' },
  },
  {
    slug: 'internship-finance',
    target: 'program/6ac240398955e16756b2ac57',
    theme: 'paper',
    note: 'internship · read a real balance sheet',
    title: ['*Finance*', 'Internship'],
    stack: 'Excel · financial statements · valuation · ratios',
    card: {
      kind: 'table',
      file: 'P&L — FY25 (₹ crore)',
      rows: [
        ['Revenue', '1,240'],
        ['Cost of goods', '(712)'],
        ['Gross profit', '528'],
        ['Operating costs', '(301)'],
        ['EBITDA', '227'],
        ['EBITDA margin', '18.3%'],
      ],
      mark: 5,
    },
    scribble: { text: '227 ÷ 1,240 = 18.3%', at: 'below' },
  },
  {
    slug: 'internship-embedded',
    target: 'program/6abf76b2b11aa05c27853491',
    theme: 'board',
    note: 'internship · code that touches hardware',
    title: ['*Embedded*', 'Systems'],
    stack: 'C · Arduino · STM32 · sensors · RTOS basics',
    card: {
      kind: 'code',
      file: 'blink.c',
      lang: 'c',
      code: `#define LED_PIN 5   // PB5 = pin 13

int main(void) {
    DDRB |= (1 << LED_PIN);    // output

    while (1) {
        PORTB ^= (1 << LED_PIN);   // toggle
        _delay_ms(500);
    }
}`,
    },
    scribble: { text: 'no digitalWrite() — just registers', at: 'below' },
  },
  {
    slug: 'internship-dsa',
    target: 'program/6ab7ed562f8e4cb9e19c4b59',
    theme: 'paper',
    note: 'internship · problem solving every day',
    title: ['*DSA* &', 'Competitive', 'Programming'],
    stack: 'Arrays · trees · graphs · DP · contests',
    card: { kind: 'sketch', sketch: 'tree' },
    scribble: { text: 'BFS: 8 → 3, 10 → 1, 6, 14', at: 'below' },
  },
  {
    slug: 'internship-generative-ai',
    target: 'program/6ab7ecc857099c0d58ae52a9',
    theme: 'board',
    note: 'internship · LLM apps, RAG & agents',
    title: ['*Generative AI*', 'Internship'],
    stack: 'Python · embeddings · vector DBs · agents',
    card: { kind: 'sketch', sketch: 'rag' },
    scribble: { text: 'you build all of this', at: 'below' },
  },
  {
    slug: 'internship-cloud-devops',
    target: 'program/6ab7ec8157099c0d58ae52a8',
    theme: 'board',
    note: 'internship · ship it to the cloud',
    title: ['*Cloud* &', 'DevOps'],
    stack: 'AWS · Docker · Kubernetes · GitHub Actions',
    card: {
      kind: 'terminal',
      file: 'ubuntu@ip-172-31-8-14: ~/app',
      lines: [
        ['$ ', 'docker build -t shop-api:1.4 .'],
        ['', ' => exporting layers            2.1s'],
        ['$ ', 'kubectl apply -f deploy.yaml'],
        ['', 'deployment.apps/shop-api configured'],
        ['$ ', 'kubectl get pods'],
        ['', 'NAME                 READY  STATUS'],
        ['', 'shop-api-7c9f-k2x4p  1/1    Running'],
        ['', 'shop-api-7c9f-m8q1z  1/1    Running'],
      ],
    },
    scribble: { text: 'live in 40 seconds', at: 'below' },
  },
  {
    slug: 'internship-ai-ml',
    target: 'program/6ab7ec5a57099c0d58ae52a7',
    theme: 'paper',
    note: 'internship · the maths, then the models',
    title: ['*AI / ML*', 'Internship'],
    stack: 'Python · scikit-learn · PyTorch · LLMs',
    card: { kind: 'sketch', sketch: 'regression' },
    scribble: { text: 'minimise the loss, that is it', at: 'below' },
  },
  {
    slug: 'internship-full-stack',
    target: 'program/6ab7ebf334718c93e66bb565',
    theme: 'paper',
    note: 'internship · front end to database',
    title: ['*Full Stack*', 'Development'],
    stack: 'MongoDB · Express · React · Node · Next.js',
    card: {
      kind: 'code',
      file: 'app/api/orders/route.js',
      lang: 'js',
      code: `export async function GET(req) {
  const user = await getUser(req);
  if (!user) return new Response(null, { status: 401 });

  const orders = await Order.find({ user: user.id })
    .sort({ createdAt: -1 })
    .limit(20);

  return Response.json(orders);
}`,
    },
    scribble: { text: 'auth → query → JSON', at: 'below' },
  },
  {
    slug: 'internship-app-dev',
    target: 'program/6ab7ebc857099c0d58ae52a6',
    theme: 'board',
    note: 'internship · publish to the Play Store',
    title: ['*App*', 'Development'],
    stack: 'Flutter · Dart · Kotlin · Firebase',
    card: {
      kind: 'code',
      file: 'lib/counter.dart',
      lang: 'dart',
      code: `class Counter extends StatefulWidget {
  @override
  State<Counter> createState() => _CounterState();
}

class _CounterState extends State<Counter> {
  int taps = 0;

  @override
  Widget build(BuildContext context) {
    return ElevatedButton(
      onPressed: () => setState(() => taps++),
      child: Text('Tapped $taps times'),
    );
  }
}`,
    },
    scribble: { text: 'one codebase, Android + iOS', at: 'below' },
  },
  {
    slug: 'internship-cybersecurity',
    target: 'program/6ab7eb8857099c0d58ae52a5',
    theme: 'board',
    note: 'internship · on our own lab machines',
    title: ['*Cyber*', 'Security'],
    stack: 'Linux · Nmap · Burp Suite · Wireshark · SOC',
    card: {
      kind: 'terminal',
      file: 'kali@lab: ~',
      lines: [
        ['$ ', 'nmap -sV 10.0.2.15'],
        ['', 'PORT     STATE  SERVICE  VERSION'],
        ['', '22/tcp   open   ssh      OpenSSH 7.2'],
        ['', '80/tcp   open   http     Apache 2.4.18'],
        ['', '3306/tcp open   mysql    MySQL 5.7'],
        ['', ''],
        ['', 'Nmap done: 1 IP address (1 host up)'],
      ],
      mark: 4,
    },
    scribble: { text: 'why is MySQL open to everyone?', at: 'below' },
  },
  {
    slug: 'internship-data-science',
    target: 'program/6ab7eb5cec41818c3c3d35d6',
    theme: 'paper',
    note: 'internship · messy data, real answers',
    title: ['*Data Science*', 'Internship'],
    stack: 'Python · pandas · statistics · ML',
    card: {
      kind: 'code',
      file: 'churn.ipynb',
      lang: 'py',
      code: `df = pd.read_csv("customers.csv")
df["churned"].mean()
# 0.27

df.groupby("plan")["churned"].mean()
# plan
# basic      0.41
# standard   0.22
# premium    0.09`,
    },
    scribble: { text: 'basic plan users leave 4× more', at: 'below' },
  },
  {
    slug: 'internship-data-analyst',
    target: 'program/6ab7eb29d4f297701aa60983',
    theme: 'paper',
    note: 'internship · Excel → SQL → dashboards',
    title: ['*Data Analyst*', 'Internship'],
    stack: 'Excel · SQL · Python · Power BI',
    card: {
      kind: 'sql',
      file: 'sales.sql',
      lang: 'sql',
      code: `SELECT city, SUM(amount) AS revenue
FROM orders
WHERE year = 2025
GROUP BY city
ORDER BY revenue DESC
LIMIT 3;`,
      result: [
        ['city', 'revenue'],
        ['Bengaluru', '₹48.2 L'],
        ['Pune', '₹31.7 L'],
        ['Delhi', '₹29.9 L'],
      ],
    },
    scribble: { text: 'answer in one query', at: 'below' },
  },
];
