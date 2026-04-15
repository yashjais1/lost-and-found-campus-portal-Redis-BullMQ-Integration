import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { InfoRow } from '../components/InfoRow';
import { PageIntro } from '../components/PageIntro';
import { getErrorMessage, lostReportApi, matchingApi } from '../lib/api';
import { formatDateTime } from '../lib/format';
import type { LostReport, MatchCandidate } from '../types';

export function MatchResultsPage() {
  const { id } = useParams();
  const [report, setReport] = useState<LostReport | null>(null);
  const [matches, setMatches] = useState<MatchCandidate[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!id) {
      setLoading(false);
      setError('Lost report ID is required.');
      return;
    }

    const reportId = id;

    async function loadMatches() {
      setLoading(true);
      setError('');

      try {
        const reportData = await lostReportApi.getById(reportId);
        let matchData = await matchingApi.list(reportId);

        if (matchData.length === 0 && reportData.status === 'LOST') {
          for (let attempt = 0; attempt < 4 && matchData.length === 0; attempt += 1) {
            await new Promise((resolve) => setTimeout(resolve, 750));
            matchData = await matchingApi.list(reportId);
          }
        }

        setReport(reportData);
        setMatches(matchData);
      } catch (requestError) {
        setError(getErrorMessage(requestError));
      } finally {
        setLoading(false);
      }
    }

    void loadMatches();
  }, [id]);

  if (loading) {
    return <div className="page"><div className="state-panel"><p>Loading stored match candidates...</p></div></div>;
  }

  return (
    <div className="page">
      <PageIntro
        eyebrow="Matching Results"
        title="Review the strongest found-item candidates"
        description={report ? `Lost report: ${report.title}. These matches are ranked by category, color, brand, and description similarity from the async matching worker.` : 'These matches are ranked by the async matching worker.'}
      />
      {error ? <p className="error-text">{error}</p> : null}

      <div className="list-grid">
        {matches.map((match) => (
          <div key={match.id} className="card">
            <div className="card-title-row">
              <div>
                <p className="eyebrow-note">Candidate match</p>
                <h2>{match.itemReport.title}</h2>
              </div>
              <span className="score-chip">{match.score.toFixed(0)}</span>
            </div>
            <div className="info-grid">
              <InfoRow label="Category" value={match.itemReport.category?.name || 'Not set'} />
              <InfoRow label="Color" value={match.itemReport.color || 'Unknown'} />
              <InfoRow label="Found Location" value={match.itemReport.location?.name || 'Not set'} />
              <InfoRow label="Found Time" value={formatDateTime(match.itemReport.dateFound)} />
            </div>
            <div className="card-actions">
              <Link className="button-link" to={`/claim/${match.itemReport.id}?lostReportId=${id}`}>Claim</Link>
            </div>
          </div>
        ))}
      </div>

      {!matches.length && !error ? (
        <div className="state-panel">
          <p className="empty-state-note">No stored matches found yet. If this report was just submitted, the background worker may still be processing.</p>
        </div>
      ) : null}
    </div>
  );
}
