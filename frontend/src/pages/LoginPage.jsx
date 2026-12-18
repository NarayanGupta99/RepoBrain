import { useEffect, useId } from 'react';
import { Navigate, useSearchParams } from 'react-router-dom';
import { AlertTriangle, ArrowRight, Github, RefreshCw } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { ThemeButton } from '../context/Theme';
import { Brand } from '../components/Logo';
import { FullScreenLoader } from '../components/Loader';
import '../styles/login.css';

// Perspective grid projected onto two undulating hills.
function landscapePoint(i, j) {
  const v = j / 42;
  const t = i / 96;
  const x = 720 + (t - 0.5) * (1510 + 420 * v);
  const ridge = Math.abs(t - 0.5) * 2;
  const waves =
    Math.sin(t * 15 + v * 4) + 0.35 * Math.cos(t * 35 - v * 6) + 0.8 * Math.cos(t * 8 + v * 7);
  const y =
    225 + 235 * v * v - ridge * (136 + waves * 61) * (1 - 0.64 * v) + Math.sin(t * 18 + v * 6) * 15;
  return [x.toFixed(1), y.toFixed(1)].join(',');
}
const mesh = Array.from({ length: 43 }, (_, j) =>
  Array.from({ length: 97 }, (_, i) => landscapePoint(i, j)),
);
const ridges = mesh.map((row) => 'M' + row.join(' '));
const columns = mesh[0].map((_, i) => 'M' + mesh.map((row) => row[i]).join(' ')).join('');

function Horizon() {
  const id = useId().replaceAll(':', '');
  return (
    <div className="sky" aria-hidden="true">
      <div className="stars" />
      <div className="orbital">
        {[0, 1, 2].map((i) => (
          <div className={'orbit orbit-' + i} key={i}>
            <i />
            <i />
          </div>
        ))}
      </div>
      <svg viewBox="0 0 1440 410" preserveAspectRatio="none" className="terrain">
        <defs>
          <linearGradient id={id + '-rock'} x2="0" y2="1">
            <stop stopColor="var(--peak)" />
            <stop offset="1" stopColor="var(--floor)" />
          </linearGradient>
          <linearGradient id={id + '-line'}>
            <stop stopColor="#bdb76b" />
            <stop offset=".3" stopColor="#ce8946" />
            <stop offset=".5" stopColor="#fdfbd4" />
            <stop offset=".8" stopColor="#d4af37" />
            <stop offset="1" stopColor="#bdb76b" />
          </linearGradient>
        </defs>
        <path d={ridges[0] + ' V520 H-40 Z'} fill={'url(#' + id + '-rock)'} />
        <g stroke={'url(#' + id + '-line)'} fill="none" strokeWidth=".85">
          {ridges.map((row, j) => (
            <path d={row} key={j} opacity={0.68 - j * 0.012} />
          ))}
          <path d={columns} opacity=".32" />
          <path d={ridges[0]} strokeWidth="2" className="ridge" />
        </g>
      </svg>
    </div>
  );
}

export default function LoginPage() {
  const { user, loading, login, offline, checkSession } = useAuth();
  const [params] = useSearchParams();
  useEffect(() => {
    document.title = 'Sign in · DevPilot';
  }, []);
  if (loading) return <FullScreenLoader />;
  if (user) return <Navigate to="/app" replace />;

  return (
    <main className="login">
      <Horizon />
      <header>
        <Brand />
        <ThemeButton />
      </header>
      <div className="sign-in">
        <h1>
          Chat with your
          <br />
          <span>codebase.</span>
        </h1>
        <p>
          Connect your GitHub repositories and get answers
          <br className="wide-break" /> grounded in your code, with links to the source.
        </p>
        {(offline || params.get('error') === 'oauth_failed') && (
          <div role="alert" className="login-error">
            <AlertTriangle size={16} />
            {offline
              ? 'DevPilot can’t reach the server. Check that Spring Boot is running.'
              : 'GitHub sign-in failed. Please try again.'}
          </div>
        )}
        {offline ? (
          <button className="github-login" onClick={() => checkSession()}>
            <RefreshCw size={18} />
            Retry connection
          </button>
        ) : (
          <button className="github-login" onClick={login}>
            <Github size={21} fill="currentColor" />
            Continue with GitHub
            <ArrowRight size={17} />
          </button>
        )}
      </div>
    </main>
  );
}
