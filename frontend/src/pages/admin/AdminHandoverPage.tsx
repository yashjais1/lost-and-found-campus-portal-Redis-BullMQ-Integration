import { useEffect, useState } from 'react';
import { InfoRow } from '../../components/InfoRow';
import { PageIntro } from '../../components/PageIntro';
import { StatusBadge } from '../../components/StatusBadge';
import { claimApi, getErrorMessage, handoverApi } from '../../lib/api';
import { formatDateTime } from '../../lib/format';
import type { Claim } from '../../types';

export function AdminHandoverPage() {
  const [claims, setClaims] = useState<Claim[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [actionId, setActionId] = useState('');

  async function loadClaims() {
    setLoading(true);
    setError('');

    try {
      const claimData = await claimApi.list();
      setClaims(claimData.filter((claim) => claim.status === 'SLOT_SELECTED'));
    } catch (requestError) {
      setError(getErrorMessage(requestError));
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void loadClaims();
  }, []);

  async function handleHandover(claimId: string) {
    const confirmed = window.confirm('Mark this claim as handed over?');
    if (!confirmed) {
      return;
    }

    setActionId(claimId);
    setError('');

    try {
      await handoverApi.create(claimId, 'Item handed over by admin.');
      await loadClaims();
    } catch (requestError) {
      setError(getErrorMessage(requestError));
    } finally {
      setActionId('');
    }
  }

  return (
    <div className="page">
      <PageIntro
        eyebrow="Desk Handover"
        title="Complete pickup for scheduled claims"
        description="Only claims with assigned slots are ready here. Verify identity at the desk, confirm the item, and then record the handover."
      />
      {loading ? <div className="state-panel"><p>Loading handover queue...</p></div> : null}
      {error ? <p className="error-text">{error}</p> : null}
      {!loading && claims.length === 0 ? (
        <div className="state-panel">
          <p className="empty-state-note">No approved claims are currently waiting for handover.</p>
        </div>
      ) : null}

      <div className="list-grid">
        {claims.map((claim) => (
          <div key={claim.id} className="card">
            <div className="card-title-row">
              <div>
                <p className="eyebrow-note">Ready for desk release</p>
                <h2>{claim.itemReport.title}</h2>
                <p className="card-subtitle">{claim.user.name}</p>
              </div>
              <StatusBadge status={claim.status} />
            </div>
            <div className="info-grid">
              <InfoRow label="User ID" value={claim.user.id} />
              <InfoRow label="Pickup Slot" value={claim.pickupSlot ? formatDateTime(claim.pickupSlot.startTime) : 'Not assigned'} />
              <InfoRow label="Location" value={claim.pickupSlot?.campus?.name || 'Campus pickup desk'} />
              <InfoRow label="Verification Answer" value={claim.verificationAnswer} />
            </div>
            <div className="card-actions">
              <button
                type="button"
                onClick={() => handleHandover(claim.id)}
                disabled={claim.status !== 'SLOT_SELECTED' || actionId === claim.id}
              >
                {actionId === claim.id ? 'Saving...' : 'Mark as Handed Over'}
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
