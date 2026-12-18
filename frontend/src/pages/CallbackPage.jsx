import { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { FullScreenLoader } from '../components/Loader';

/**
 * Landing page for the GitHub OAuth success redirect
 * (backend `app.frontend-url` + "/auth/callback").
 */
export default function CallbackPage() {
  const { user, loading } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    if (loading) return;
    if (user) {
      navigate('/app', { replace: true });
    } else {
      navigate('/login?error=oauth_failed', { replace: true });
    }
  }, [loading, user, navigate]);

  return <FullScreenLoader label="Completing sign-in…" />;
}
