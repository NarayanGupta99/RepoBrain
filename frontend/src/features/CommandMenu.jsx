import { useState } from 'react';
import { useTheme } from '../context/Theme';
import { Dialog, DialogTitle } from '../components/Dialog';
import {
  ArrowDown,
  ArrowUp,
  Boxes,
  CornerDownLeft,
  Keyboard,
  PanelLeft,
  Pin,
  RefreshCw,
  Search,
  SunMoon,
  Workflow,
  BookMarked,
} from 'lucide-react';

export const modifier = /Mac|iPhone|iPad/.test(navigator.platform) ? '⌘' : 'Ctrl';
export function Shortcuts({ close }) {
  const keys = [
    ['Command palette', modifier + ' K'],
    ['Toggle sidebar', modifier + ' B'],
    ['Search repositories', '/'],
    ['Keyboard shortcuts', '?'],
    ['Focus mode in chat', modifier + ' Shift F'],
    ['New line in chat', 'Shift Enter'],
    ['Send message', 'Enter'],
    ['Close a dialog', 'Esc'],
  ];
  return (
    <Dialog label="Keyboard shortcuts" close={close}>
      <DialogTitle close={close}>Keyboard shortcuts</DialogTitle>
      {keys.map(([label, key]) => (
        <div className="key-row" key={label}>
          <span>{label}</span>
          {key.split(' ').map((k) => (
            <kbd key={k}>{k}</kbd>
          ))}
        </div>
      ))}
    </Dialog>
  );
}

export function CommandMenu({ close, go, repos, refresh, toggleNav, open, busy }) {
  const { toggleTheme, light } = useTheme();
  const [query, setQuery] = useState('');
  const [selected, select] = useState(0);
  const commands = [
    ['All repositories', Boxes, () => go()],
    ['Pinned repositories', Pin, () => go('pinned')],
    ['Explore RAG pipeline', Workflow, () => open('pipeline')],
    ['Switch to ' + (light ? 'dark' : 'light') + ' theme', SunMoon, toggleTheme],
    ['Toggle sidebar', PanelLeft, toggleNav, modifier + ' B'],
    ['Keyboard shortcuts', Keyboard, () => open('keys'), '?'],
    ...(!busy ? [['Sync from GitHub', RefreshCw, refresh]] : []),
    ...repos.map((r) => [r.fullName, BookMarked, () => go(r.id)]),
  ].filter(([label]) => label.toLowerCase().includes(query.trim().toLowerCase()));

  function run(item) {
    if (!item) return;
    close();
    item[2]();
  }

  function keydown(e) {
    if (e.nativeEvent.isComposing) return;
    if (e.key === 'Enter') {
      // Do not pass Enter to the first control in the newly opened dialog.
      e.preventDefault();
      run(commands[selected]);
    }
    if (commands.length && ['ArrowUp', 'ArrowDown'].includes(e.key)) {
      e.preventDefault();
      const index = (selected + (e.key === 'ArrowUp' ? -1 : 1) + commands.length) % commands.length;
      select(index);
      document.getElementById('cmd-' + index)?.scrollIntoView({ block: 'nearest' });
    }
  }

  return (
    <Dialog className="palette" label="Command palette" close={close}>
      <div className="command-search">
        <Search size={19} />
        <input
          data-focus=""
          autoComplete="off"
          role="combobox"
          aria-expanded="true"
          aria-controls="commands"
          aria-activedescendant={commands.length ? 'cmd-' + selected : undefined}
          aria-label="Search commands and repositories"
          placeholder="Search commands or repositories…"
          value={query}
          onChange={(e) => {
            setQuery(e.target.value);
            select(0);
            document.getElementById('commands').scrollTop = 0;
          }}
          onKeyDown={keydown}
        />
        <button onClick={close}>
          <kbd>Esc</kbd>
        </button>
      </div>
      <div id="commands" role="listbox" aria-label="Commands">
        {commands.map(([label, Icon, , shortcut], i) => (
          <button
            key={label}
            className="command"
            role="option"
            aria-selected={i === selected}
            tabIndex={-1}
            id={'cmd-' + i}
            onMouseMove={() => select(i)}
            onClick={() => run(commands[i])}
          >
            <Icon size={17} />
            <span>{label}</span>
            {shortcut && <kbd>{shortcut}</kbd>}
          </button>
        ))}
        {!commands.length && <p>No matching commands or repositories.</p>}
      </div>
      <div className="command-help">
        <ArrowUp />
        <ArrowDown /> Navigate <CornerDownLeft /> Select
      </div>
    </Dialog>
  );
}
