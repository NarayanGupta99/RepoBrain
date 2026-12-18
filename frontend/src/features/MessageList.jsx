import { ArrowDown, Blocks, BookOpen, Route } from 'lucide-react';
import { useLayoutEffect, useRef, useState } from 'react';
import { MessageBubble } from './MessageBubble';

const ideas = [
  [
    Blocks,
    'Map the architecture',
    'Explain the main modules in this repository and how they work together. Cite the key files.',
  ],
  [
    Route,
    'Trace the entry point',
    'Where does the application start? Trace the execution flow from the entry point.',
  ],
  [
    BookOpen,
    'Get started locally',
    'How do I run this project locally? Use the setup files and list the prerequisites.',
  ],
];

export function Welcome() {
  return (
    <div className="dp-welcome">
      <svg viewBox="0 0 100 100" className="dp-orb" aria-hidden="true">
        <defs>
          <linearGradient id="petal" x1="0" x2=".45" y1="0" y2="1">
            <stop stopColor="#fdfbd4" />
            <stop offset=".52" stopColor="#d4af37" />
            <stop offset="1" stopColor="#ce8946" />
          </linearGradient>
        </defs>
        {Array.from({ length: 9 }, (_, i) => (
          <path
            key={i}
            transform={'rotate(' + 40 * i + ' 50 50)'}
            fill="url(#petal)"
            d="M43 35C13 14 55-15 55 15C55 23 48 29 43 35Z"
          />
        ))}
      </svg>
      <h2>
        Ask about <span>your codebase</span>
      </h2>
    </div>
  );
}

export function Starters({ onEdit }) {
  return (
    <div className="dp-ideas">
      {ideas.map(([Icon, label, prompt]) => (
        <button type="button" key={label} onClick={() => onEdit(prompt)} title={prompt}>
          <Icon size={19} />
          <span>{label}</span>
        </button>
      ))}
    </div>
  );
}

export function MessageList({ messages, repo, onEdit }) {
  const viewport = useRef(null);
  const count = messages.length;
  const pinned = useRef(true);
  const [showJump, setShowJump] = useState(false);

  function jumpToLatest() {
    const el = viewport.current;
    pinned.current = true;
    el.scrollTop = el.scrollHeight;
    setShowJump(false);
  }

  useLayoutEffect(() => {
    const el = viewport.current;
    const resize = new ResizeObserver(() => {
      if (pinned.current && count) el.scrollTop = el.scrollHeight;
    });
    resize.observe(el);
    return () => resize.disconnect();
  }, [count]);

  // Pin new prompts, but never steal scroll position while a reader reviews a reply.
  useLayoutEffect(() => {
    if (count) jumpToLatest();
    else viewport.current.scrollTop = 0;
  }, [count]);

  useLayoutEffect(() => {
    if (count && pinned.current) viewport.current.scrollTop = viewport.current.scrollHeight;
  }, [messages, count]);

  function checkScroll() {
    if (!count) return;
    const el = viewport.current;
    pinned.current = el.scrollHeight - el.scrollTop - el.clientHeight < 64;
    setShowJump(!pinned.current);
  }

  return (
    <div className="dp-transcript">
      <div
        className="dp-scroll"
        ref={viewport}
        onScroll={checkScroll}
        tabIndex={0}
        role="region"
        aria-label="Conversation"
      >
        {count > 0 && (
          <div className="dp-messages">
            {messages.map((message) => (
              <MessageBubble key={message.id} message={message} repo={repo} onEdit={onEdit} />
            ))}
          </div>
        )}
      </div>
      {showJump && (
        <button type="button" className="btn dp-jump" onClick={jumpToLatest}>
          <ArrowDown size={14} /> Latest
        </button>
      )}
    </div>
  );
}
