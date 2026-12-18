import { memo, useEffect, useRef, useState } from 'react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import rehypeHighlight from 'rehype-highlight';
import { AlertCircle, Check, Copy, Pencil, Square } from 'lucide-react';
import { Logo } from '../components/Logo';
import { useToast } from '../components/Toast';
import { formatDateTime } from '../utils/format';
import { CitationsList } from './CitationsList';

function CopyButton({ label, getText }) {
  const toast = useToast();
  const [copied, setCopied] = useState(false);
  const timer = useRef(null);
  useEffect(() => () => clearTimeout(timer.current), []);

  async function copy() {
    try {
      await navigator.clipboard.writeText(getText());
      clearTimeout(timer.current);
      setCopied(true);
      timer.current = setTimeout(() => setCopied(false), 1800);
    } catch {
      toast.error('Clipboard unavailable. Select the text and copy it manually.');
    }
  }

  return (
    <button className="dp-copy" type="button" onClick={copy} aria-label={label} title={label}>
      {copied ? <Check size={14} /> : <Copy size={14} />}
      <span aria-live="polite">{copied ? 'Copied' : 'Copy'}</span>
    </button>
  );
}

function CodeBlock({ node, children }) {
  const pre = useRef(null);
  const language = node?.children?.[0]?.properties?.className
    ?.find((name) => name.startsWith('language-'))
    ?.slice(9);
  return (
    <div className="dp-code">
      <div className="dp-code-header">
        <span>{language || 'Code'}</span>
        <CopyButton label="Copy code" getText={() => pre.current.textContent.replace(/\n$/, '')} />
      </div>
      <pre ref={pre} tabIndex={0}>
        {children}
      </pre>
    </div>
  );
}

// Never fetch third-party images or render model-supplied HTML.
function MarkdownLink({ href, children }) {
  if (!/^https?:\/\//i.test(href)) return <span>{children}</span>;
  return (
    <a href={href} target="_blank" rel="noopener noreferrer">
      {children}
    </a>
  );
}

const markdownComponents = {
  pre: CodeBlock,
  a: MarkdownLink,
  img: ({ src, alt }) => <MarkdownLink href={src}>{alt || 'Image'}</MarkdownLink>,
  table: ({ children }) => (
    <div className="dp-table">
      <table>{children}</table>
    </div>
  ),
};

const gfm = [remarkGfm];
const highlight = [rehypeHighlight];
const Answer = memo(function Answer({ content }) {
  return (
    <div className="dp-markdown">
      <ReactMarkdown
        skipHtml
        remarkPlugins={gfm}
        rehypePlugins={highlight}
        components={markdownComponents}
      >
        {content}
      </ReactMarkdown>
    </div>
  );
});

export const MessageBubble = memo(function MessageBubble({ message, repo, onEdit }) {
  const { role, content, createdAt, citations, streaming, interruption, question, stopped } = message;
  if (role === 'USER') {
    return (
      <article className="dp-user" aria-label="You">
        <p>{content}</p>
        <div>
          {createdAt && <time dateTime={createdAt}>{formatDateTime(createdAt)}</time>}
          <CopyButton label="Copy question" getText={() => content} />
        </div>
      </article>
    );
  }
  return (
    <article className="dp-assistant" aria-label="DevPilot">
      <header>
        <Logo size={23} /> DevPilot
        {createdAt && <time dateTime={createdAt}>{formatDateTime(createdAt)}</time>}
      </header>
      {content && <Answer content={content} />}
      {streaming && (
        <div className="dp-thinking" role="status">
          <i />
          <i />
          <i />
          {content ? (
            <span className="sr-only">Writing response</span>
          ) : message.retrieved ? (
            'Writing response'
          ) : (
            'Finding relevant code'
          )}
        </div>
      )}
      {interruption && (
        <div className="dp-interruption" role="status">
          {stopped ? <Square size={13} /> : <AlertCircle size={16} />}
          <span>{interruption}</span>
          <button type="button" onClick={() => onEdit(question)}>
            <Pencil size={13} /> Edit question
          </button>
        </div>
      )}
      {!streaming && !content && !interruption && <p>No response text was returned.</p>}
      {!streaming && <CitationsList citations={citations} repo={repo} />}
      {!streaming && content && <CopyButton label="Copy response" getText={() => content} />}
    </article>
  );
});
