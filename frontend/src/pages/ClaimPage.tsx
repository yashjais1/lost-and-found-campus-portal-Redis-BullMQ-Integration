import { FormEvent, useEffect, useState } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { InfoRow } from '../components/InfoRow';
import { PageIntro } from '../components/PageIntro';
import { claimApi, getErrorMessage, matchingApi } from '../lib/api';
import { formatDateTime } from '../lib/format';
import type { MatchCandidate } from '../types';

export function ClaimPage() {
  const { itemId } = useParams();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const lostReportId = searchParams.get('lostReportId') || '';

  const [match, setMatch] = useState<MatchCandidate | null>(null);
  const [verificationAnswer, setVerificationAnswer] = useState('');
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!itemId || !lostReportId) {
      setLoading(false);
      setError('Lost report and item information are required.');
      return;
    }

    async function loadMatch() {
      setLoading(true);
      setError('');

      try {
        const matches = await matchingApi.list(lostReportId);
        const currentMatch =
          matches.find((entry) => entry.itemReport.id === itemId) ||
          matches.find((entry) => entry.id === itemId);

        if (!currentMatch) {
          throw new Error('Matching item not found.');
        }

        setMatch(currentMatch);
      } catch (requestError) {
        setError(getErrorMessage(requestError));
      } finally {
        setLoading(false);
      }
    }

    void loadMatch();
  }, [itemId, lostReportId]);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (!match) {
      return;
    }

    setSubmitting(true);
    setError('');

    try {
      const claim = await claimApi.create({
        lostReportId,
        matchCandidateId: match.id,
        verificationAnswer,
      });

      navigate(`/claim-status/${claim.id}`);
    } catch (requestError) {
      setError(getErrorMessage(requestError));
    } finally {
      setSubmitting(false);
    }
  }

  if (loading) {
    return <div className="page"><div className="state-panel"><p>Loading the selected match...</p></div></div>;
  }

  if (!match) {
    return (
      <div className="page">
        <p className="error-text">{error || 'Match not found.'}</p>
        <Link to={lostReportId ? `/matches/${lostReportId}` : '/dashboard'}>Go back</Link>
      </div>
    );
  }

  return (
    <div className="page narrow-page">
      <PageIntro
        eyebrow="Claim Submission"
        title="Confirm that this found item is yours"
        description="Claims can only be submitted from a system-generated match. Provide verification details an admin can check during review."
      />
      <div className="highlight-card">
        <p className="eyebrow-note">Matched found item</p>
        <h2>{match.itemReport.title}</h2>
        <div className="info-grid info-grid-two">
          <InfoRow label="Color" value={match.itemReport.color || 'Unknown'} />
          <InfoRow label="Location" value={match.itemReport.location?.name || 'Not set'} />
          <InfoRow label="Found Time" value={formatDateTime(match.itemReport.dateFound)} />
          <InfoRow label="Match Score" value={match.score.toFixed(0)} />
        </div>
        <div className="info-row">
          <span className="info-label">Description</span>
          <span className="info-value">{match.itemReport.description}</span>
        </div>
      </div>

      <form className="form-card" onSubmit={handleSubmit}>
        <label>
          Verification Answer
          <textarea
            value={verificationAnswer}
            onChange={(event) => setVerificationAnswer(event.target.value)}
            required
          />
          <span className="field-hint">Describe contents, marks, labels, or ownership details the admin can use during review.</span>
        </label>
        <div className="form-actions">
          <button type="submit" disabled={submitting}>
            {submitting ? 'Submitting...' : 'Submit Claim'}
          </button>
          <Link className="button-secondary" to={`/matches/${lostReportId}`}>Back to Matches</Link>
        </div>
        {error ? <p className="error-text">{error}</p> : null}
      </form>
    </div>
  );
}
