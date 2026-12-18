import { ChevronDown, ExternalLink, FileCode2, Files } from 'lucide-react';
import { getSources } from '../utils/citations';

export function CitationsList({ citations, repo }) {
  const sources = getSources(citations, repo);
  if (!sources.length) return null;

  return (
    <details
      className="dp-sources"
      onToggle={(event) => {
        const details = event.currentTarget;
        if (details.open) details.scrollIntoView({ block: 'nearest' });
      }}
    >
      <summary>
        <Files size={15} /> {sources.length} {sources.length === 1 ? 'source' : 'sources'}
        <ChevronDown size={14} />
      </summary>
      <ul>
        {sources.map(({ key, path, lines, href, label }) => {
          const content = (
            <>
              <FileCode2 size={15} />
              <span>
                {path}
                <strong>{lines}</strong>
              </span>
              {href && <ExternalLink size={13} />}
            </>
          );
          return (
            <li key={key}>
              {href ? (
                <a href={href} title={label} target="_blank" rel="noopener noreferrer">
                  {content}
                </a>
              ) : (
                <span>{content}</span>
              )}
            </li>
          );
        })}
      </ul>
    </details>
  );
}
