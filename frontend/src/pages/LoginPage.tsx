import { FormEvent, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { getErrorMessage } from '../lib/api';
import { PageIntro } from '../components/PageIntro';

export function LoginPage() {
  const [email, setEmail] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const { user, loginWithMagicLink } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    if (user) {
      navigate(user.role === 'USER' ? '/dashboard' : '/admin', { replace: true });
    }
  }, [navigate, user]);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setLoading(true);
    setError('');

    try {
      const session = await loginWithMagicLink(email);
      navigate(session.user.role === 'USER' ? '/dashboard' : '/admin');
    } catch (requestError) {
      setError(getErrorMessage(requestError));
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="page auth-page">
      <div className="auth-panel">
        <PageIntro
          eyebrow="Campus Pro"
          title="Sign in to campus recovery operations"
          description="Enter the email linked to your student or admin profile. The demo environment signs you in directly through the existing magic-link flow."
          compact
        />
        <form className="form-card" onSubmit={handleSubmit}>
          <div className="form-grid">
            <label>
              Email Address
              <input
                type="email"
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                placeholder="student@campus.local"
                required
              />
            </label>
          </div>
          <div className="form-actions">
            <button type="submit" disabled={loading}>
              {loading ? 'Signing in...' : 'Login'}
            </button>
          </div>
          {error ? <p className="error-text">{error}</p> : null}
        </form>
      </div>
    </div>
  );
}
