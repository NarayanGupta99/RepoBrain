import { useId, useState } from 'react';
import { Github, CodeXml, Database, Sparkles, Search, ChevronDown, Workflow, X } from 'lucide-react';
import { Dialog, DialogTitle } from '../components/Dialog';
import '../styles/pipeline.css';

const steps = [
  [
    'GitHub',
    'GitHub extraction',
    'DevPilot reads the default branch and filters the file tree for supported source files.',
    '#d4af37',
    Github,
  ],
  [
    'Chunking',
    'Code chunking',
    'Code is split into smaller sections. Each chunk keeps its repository ID, language and file path.',
    '#ce8946',
    CodeXml,
  ],
  [
    'Embeddings',
    'Vector embeddings',
    'Cloudflare Qwen3 represents the meaning of each code chunk as a 1,024-dimensional vector.',
    '#bdb76b',
  ],
  [
    'PGVector',
    'PGVector indexing',
    'PostgreSQL stores the vectors and source metadata in batches, ready for similarity search.',
    '#d8bb66',
    Database,
  ],
  [
    'Retrieval',
    'Retrieval',
    'Your question is embedded and compared with this repository’s vectors to retrieve up to eight relevant chunks.',
    '#e39c59',
    Search,
  ],
  [
    'AI response',
    'AI response',
    'Gemini uses the retrieved code to stream an answer. Sources below the reply link back to GitHub.',
    '#f3cd57',
    Sparkles,
  ],
];

function StageArt({ index }) {
  const id = useId().replaceAll(':', '');
  const Icon = steps[index][4];
  return (
    <svg className="stage-art" aria-hidden="true" viewBox="0 0 92 80">
      <defs>
        <linearGradient id={id} x1="0" x2="0.3" y1="0" y2="1">
          <stop stopColor="currentColor" stopOpacity=".8" />
          <stop offset="1" stopColor="currentColor" stopOpacity=".12" />
        </linearGradient>
      </defs>
      {[12, 6, 0].map((y, i) => (
        <g transform={'translate(0 ' + y + ')'} key={i}>
          <path
            d="M8 43v4q0 2 4 4l29 14q5 2 10 0l29-14q4-2 4-4v-4"
            fill="#241d11"
            stroke="currentColor"
            strokeOpacity={0.23 + i * 0.17}
          />
          <path d="M12 39 41 25q5-2 10 0l29 14q8 4 0 8L51 61q-5 2-10 0L12 47q-8-4 0-8Z" fill="#292314" />
          <path
            d="M12 39 41 25q5-2 10 0l29 14q8 4 0 8L51 61q-5 2-10 0L12 47q-8-4 0-8Z"
            fill={'url(#' + id + ')'}
            stroke="currentColor"
            opacity={0.3 + i * 0.32}
          />
        </g>
      ))}
      <g className="stage-float">
        {Icon ? (
          <Icon
            x="29"
            y="9"
            width="34"
            height="34"
            fill={index === 5 ? '#fdfbd4' : '#392d16'}
            stroke="#fdfbd4"
            strokeWidth="1.65"
          />
        ) : (
          Array.from({ length: 25 }, (_, i) => (
            <circle
              key={i}
              cx={30 + (i % 5) * 8}
              cy={10 + Math.floor(i / 5) * 8}
              r={1.2 + (i % 3) * 0.65}
              fill="#fdfbd4"
            />
          ))
        )}
      </g>
    </svg>
  );
}

function Steps({ active, select, phase }) {
  return (
    <div className="stages">
      {steps.map(([short, name, , color], i) => {
        const live = (i === 4 && phase === 'retrieving') || (i === 5 && phase === 'generating');
        return (
          <button
            key={name}
            style={{ '--glow': color, '--n': i }}
            onClick={() => select(i)}
            className={'stage' + (live ? ' live' : '')}
            aria-pressed={active === i}
            aria-label={name}
          >
            <StageArt index={i} />
            <span>{short}</span>
          </button>
        );
      })}
    </div>
  );
}

function Explanation({ step, onClose }) {
  return (
    <div className="explain" style={{ '--glow': steps[step][3] }}>
      <b>{'0' + (step + 1)}</b>
      <div>
        <strong>{steps[step][1]}</strong>
        <p>{steps[step][2]}</p>
      </div>
      {onClose && (
        <button className="icon-btn" onClick={onClose} aria-label="Hide explanation">
          <X size={16} />
        </button>
      )}
    </div>
  );
}

export function Pipeline() {
  const [active, setActive] = useState(null);
  return (
    <section className="pipeline" aria-label="RAG pipeline">
      <header>
        <Workflow size={17} /> RAG pipeline
        <button
          className="subtle"
          aria-expanded={active !== null}
          onClick={() => setActive(active === null ? 0 : null)}
        >
          {active === null ? 'How it works' : 'Hide details'} <ChevronDown size={15} />
        </button>
      </header>
      <Steps active={active} select={(i) => setActive(active === i ? null : i)} />
      {active !== null && <Explanation step={active} onClose={() => setActive(null)} />}
    </section>
  );
}

export function PipelineDialog({ close, phase, repo }) {
  const [step, setStep] = useState(phase === 'generating' ? 5 : phase === 'retrieving' ? 4 : 0);
  return (
    <Dialog label="RAG pipeline" close={close} className="pipeline-dialog">
      <DialogTitle close={close}>RAG pipeline</DialogTitle>
      {repo && (
        <div className="pipeline-summary">
          {repo.fullName} · {repo.filesProcessed} files processed · {repo.chunkCount} chunks
          {phase !== 'idle' && (phase === 'generating' ? ' · Generating' : ' · Retrieving')}
        </div>
      )}
      <div className="pipeline">
        <Steps active={step} select={setStep} phase={phase} />
        <Explanation step={step} />
      </div>
      <footer>
        <button className="btn" disabled={!step} onClick={() => setStep(step - 1)}>
          Previous
        </button>
        <button className="btn primary" onClick={() => (step === 5 ? close() : setStep(step + 1))}>
          {step === 5 ? 'Done' : 'Next stage'}
        </button>
      </footer>
    </Dialog>
  );
}
