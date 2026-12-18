import { useLayoutEffect } from 'react';
import { ArrowUp, GitBranch, Square } from 'lucide-react';

export function ChatInput({ repo, field, value, onChange, onSend, onStop, streaming, disabled, empty }) {
  useLayoutEffect(() => {
    const el = field.current;
    function fit() {
      el.style.overflowY = 'hidden';
      el.style.height = 'auto';
      el.style.height = el.scrollHeight + 1 + 'px';
      if (el.scrollHeight > el.clientHeight) el.style.overflowY = 'auto';
    }
    fit();
    window.addEventListener('resize', fit);
    return () => window.removeEventListener('resize', fit);
  }, [value, field, empty]);

  function submit(event) {
    event.preventDefault();
    if (!disabled && !streaming && value.trim()) onSend(value.trim());
  }

  return (
    <form className="dp-composer" onSubmit={submit}>
      <div className="dp-composer-box">
        <textarea
          ref={field}
          rows={1}
          value={value}
          disabled={disabled}
          aria-label="Ask about this repository"
          placeholder={empty ? 'Ask about this codebase…' : 'Ask a follow-up…'}
          onChange={(e) => onChange(e.target.value)}
          onKeyDown={(e) => {
            if (e.nativeEvent.isComposing || e.keyCode === 229) return;
            if (e.key === 'Enter' && !e.shiftKey) submit(e);
            if (e.key === 'Escape' && streaming) onStop();
          }}
        />
        <div className="dp-composer-actions">
          {empty && (
            <div className="dp-branch" title={repo.defaultBranch}>
              <GitBranch size={14} />
              <span>{repo.defaultBranch || repo.name}</span>
            </div>
          )}
          {empty && (
            <span className="dp-send-help">
              {streaming ? 'Esc to stop' : 'Enter to send · Shift + Enter for a new line'}
            </span>
          )}
          {streaming ? (
            <button
              key="stop"
              type="button"
              title="Stop response"
              aria-label="Stop response"
              className="dp-send dp-stop"
              onClick={onStop}
            >
              <Square size={13} fill="currentColor" />
            </button>
          ) : (
            <button
              key="send"
              type="submit"
              title="Send question"
              aria-label="Send question"
              className="dp-send"
              disabled={disabled || !value.trim()}
            >
              <ArrowUp size={20} strokeWidth={2.4} />
            </button>
          )}
        </div>
      </div>
    </form>
  );
}
