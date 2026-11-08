import React from 'react';
import Link from 'next/link';

// Renders the small Markdown subset described in lib/blog.ts into React elements.
// No raw HTML is ever injected, so post text can't break the page.

function inline(text: string, keyBase: string): React.ReactNode[] {
  const out: React.ReactNode[] = [];
  const re = /\*\*(.+?)\*\*|`([^`]+)`|\[([^\]]+)\]\(([^)\s]+)\)/g;
  let last = 0;
  let m: RegExpExecArray | null;
  let i = 0;
  while ((m = re.exec(text))) {
    if (m.index > last) out.push(text.slice(last, m.index));
    const key = `${keyBase}-${i++}`;
    if (m[1] !== undefined) out.push(<strong key={key}>{inline(m[1], key)}</strong>);
    else if (m[2] !== undefined) out.push(<code key={key}>{m[2]}</code>);
    else {
      const href = m[4];
      out.push(
        href.startsWith('/') ? (
          <Link key={key} href={href}>
            {m[3]}
          </Link>
        ) : (
          <a key={key} href={href} target="_blank" rel="noopener noreferrer">
            {m[3]}
          </a>
        ),
      );
    }
    last = re.lastIndex;
  }
  if (last < text.length) out.push(text.slice(last));
  return out;
}

export default function BlogBody({ body, noteClassName }: { body: string; noteClassName?: string }) {
  const lines = body.replace(/^\n+|\n+$/g, '').split('\n');
  const blocks: React.ReactNode[] = [];
  let i = 0;
  let k = 0;

  while (i < lines.length) {
    const line = lines[i];
    const key = `b${k++}`;

    if (!line.trim()) {
      i++;
      continue;
    }

    if (line.startsWith('```')) {
      const code: string[] = [];
      i++;
      while (i < lines.length && !lines[i].startsWith('```')) code.push(lines[i++]);
      i++;
      blocks.push(
        <pre key={key}>
          <code>{code.join('\n')}</code>
        </pre>,
      );
      continue;
    }

    if (line.startsWith('## ')) {
      blocks.push(<h2 key={key}>{inline(line.slice(3), key)}</h2>);
      i++;
      continue;
    }

    if (line.startsWith('### ')) {
      blocks.push(<h3 key={key}>{inline(line.slice(4), key)}</h3>);
      i++;
      continue;
    }

    if (line.startsWith('- ') || /^\d+\. /.test(line)) {
      const ordered = !line.startsWith('- ');
      const items: string[] = [];
      while (i < lines.length && (ordered ? /^\d+\. /.test(lines[i]) : lines[i].startsWith('- '))) {
        items.push(lines[i].replace(ordered ? /^\d+\. / : /^- /, ''));
        i++;
      }
      const lis = items.map((t, j) => <li key={j}>{inline(t, `${key}-${j}`)}</li>);
      blocks.push(ordered ? <ol key={key}>{lis}</ol> : <ul key={key}>{lis}</ul>);
      continue;
    }

    if (line.startsWith('> ')) {
      const parts: string[] = [];
      while (i < lines.length && lines[i].startsWith('> ')) parts.push(lines[i++].slice(2));
      blocks.push(
        <aside key={key} className={noteClassName}>
          <p>{inline(parts.join(' '), key)}</p>
        </aside>,
      );
      continue;
    }

    const para: string[] = [];
    while (i < lines.length && lines[i].trim() && !/^(## |### |- |> |```|\d+\. )/.test(lines[i])) para.push(lines[i++]);
    blocks.push(<p key={key}>{inline(para.join(' '), key)}</p>);
  }

  return <>{blocks}</>;
}
