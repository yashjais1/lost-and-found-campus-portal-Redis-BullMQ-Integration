import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { PageIntro } from '../components/PageIntro';
import { StatusBadge } from '../components/StatusBadge';
import { InfoRow } from '../components/InfoRow';
import { claimApi, getErrorMessage, lostReportApi, matchingApi } from '../lib/api';
import { formatDateTime } from '../lib/format';
import type { Claim, LostReport, MatchCandidate } from '../types';

export function DashboardPage() {
  const [reports, setReports] = useState<LostReport[]>([]);
  const [claims, setClaims] = useState<Claim[]>([]);
  const [matchesByReportId, setMatchesByReportId] = useState<Record<string, MatchCandidate[]>>({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    async function loadDashboard() {
      setLoading(true);
      setError('');

      try {
        const [reportData, claimData] = await Promise.all([
          lostReportApi.list(),
          claimApi.list(),
        ]);

        setReports(reportData);
        setClaims(claimData);

        const openReports = reportData.filter((report) => report.status === 'LOST');
        const matchEntries = await Promise.all(
          openReports.map(async (report) => {
            try {
              const matches = await matchingApi.list(report.id);
              return [report.id, matches] as const;
            } catch {
              return [report.id, [] as MatchCandidate[]] as const;
            }
          })
        );

        const nextMatches: Record<string, MatchCandidate[]> = {};
        for (const [reportId, matches] of matchEntries) {
          nextMatches[reportId] = matches;
        }

        setMatchesByReportId(nextMatches);
      } catch (requestError) {
        setError(getErrorMessage(requestError));
      } finally {
        setLoading(false);
      }
    }

    void loadDashboard();
  }, []);

  const claimByLostReportId: Record<string, Claim> = {};
  for (const claim of claims) {
    claimByLostReportId[claim.lostReportId] = claim;
  }

  const matchedItems = reports.flatMap((report) =>
    (matchesByReportId[report.id] || []).map((match) => ({
      report,
      match,
    }))
  );

  if (loading) {
    return <div className="page"><div className="state-panel"><p>Loading your dashboard...</p></div></div>;
  }

  return (
    <div className="page">
      <PageIntro
        eyebrow="Student Workspace"
        title="Track reports, review matches, and follow claim progress"
        description="This dashboard shows the reports you submitted, the strongest found-item candidates stored by the matching worker, and any claim already under review."
        actions={<Link className="button-link" to="/report">Report Lost Item</Link>}
      />

      {error ? <p className="error-text">{error}</p> : null}

      <section className="section">
        <div className="section-header">
          <div>
            <h2 className="section-title">Your Lost Reports</h2>
            <p className="section-copy">Open reports stay active in matching until a claim is resolved or the item is recovered.</p>
          </div>
        </div>
        {reports.length === 0 ? <div className="state-panel"><p className="empty-state-note">No lost reports yet.</p></div> : null}
        <div className="list-grid">
          {reports.map((report) => {
            const claim = claimByLostReportId[report.id];

            return (
              <div key={report.id} className="card">
                <div className="card-title-row">
                  <div>
                    <h3>{report.title}</h3>
                    <p className="card-subtitle">Reported and stored in the lost-item queue</p>
                  </div>
                  <StatusBadge status={report.status} />
                </div>
                <div className="info-grid">
                  <InfoRow label="Category" value={report.category?.name || 'Not set'} />
                  <InfoRow label="Location" value={report.location?.name || 'Not set'} />
                  <InfoRow label="Reported Time" value={formatDateTime(report.dateLost)} />
                </div>
                {claim ? (
                  <div className="summary-strip">
                    <span className="summary-pill">Claim status: {claim.status.replace('_', ' ')}</span>
                  </div>
                ) : null}
                <div className="card-actions">
                  <Link className="button-secondary" to={`/matches/${report.id}`}>View Matches</Link>
                  {claim ? <Link className="button-ghost" to={`/claim-status/${claim.id}`}>View Claim</Link> : null}
                </div>
              </div>
            );
          })}
        </div>
      </section>

      <section className="section">
        <div className="section-header">
          <div>
            <h2 className="section-title">Matched Items</h2>
            <p className="section-copy">These cards show the stored top candidates returned by the background matching service for each open report.</p>
          </div>
        </div>
        {matchedItems.length === 0 ? <div className="state-panel"><p className="empty-state-note">No matches yet.</p></div> : null}
        <div className="list-grid">
          {matchedItems.map(({ report, match }) => {
            const claim = claimByLostReportId[report.id];

            return (
              <div key={match.id} className="card">
                <div className="card-title-row">
                  <div>
                    <p className="eyebrow-note">Matched to {report.title}</p>
                    <h3>{match.itemReport.title}</h3>
                  </div>
                  <span className="score-chip">{match.score.toFixed(0)}</span>
                </div>
                <div className="info-grid">
                  <InfoRow label="Color" value={match.itemReport.color || 'Unknown'} />
                  <InfoRow label="Found At" value={match.itemReport.location?.name || 'Not set'} />
                  <InfoRow label="Found Time" value={formatDateTime(match.itemReport.dateFound)} />
                </div>
                <div className="card-actions">
                  {claim ? (
                    <Link className="button-secondary" to={`/claim-status/${claim.id}`}>View Claim</Link>
                  ) : (
                    <Link className="button-link" to={`/claim/${match.itemReport.id}?lostReportId=${report.id}`}>Claim</Link>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}
