import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { InfoRow } from '../components/InfoRow';
import { PageIntro } from '../components/PageIntro';
import { StatusBadge } from '../components/StatusBadge';
import { claimApi, getErrorMessage } from '../lib/api';
import { formatDateTime } from '../lib/format';
import type { Claim } from '../types';

export function ClaimStatusPage() {
  const { id } = useParams();
  const [claim, setClaim] = useState<Claim | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!id) {
      setLoading(false);
      setError('Claim ID is required.');
      return;
    }

    const claimId = id;

    async function loadClaim() {
      setLoading(true);
      setError('');

      try {
        const claimData = await claimApi.getById(claimId);
        setClaim(claimData);
      } catch (requestError) {
        setError(getErrorMessage(requestError));
      } finally {
        setLoading(false);
      }
    }

    void loadClaim();
  }, [id]);

  if (loading) {
    return <div className="page"><div className="state-panel"><p>Loading claim details...</p></div></div>;
  }

  return (
    <div className="page narrow-page">
      <PageIntro
        eyebrow="Claim Tracking"
        title="Follow the review and pickup workflow"
        description="This screen shows the current review state, slot assignment, and the pickup instructions tied to your claim."
      />
      {error ? <p className="error-text">{error}</p> : null}

      {claim ? (
        <div className="stack-layout">
          <section className="status-spotlight">
            <div className="card-title-row">
              <div>
                <p className="eyebrow-note">Current status</p>
                <h2 className="status-spotlight-title">{claim.itemReport.title}</h2>
              </div>
              <StatusBadge status={claim.status} />
            </div>
            <div className="info-grid info-grid-two">
              <InfoRow label="Submitted Answer" value={claim.verificationAnswer} />
              <InfoRow label="Review Notes" value={claim.reviewNotes || 'No notes yet'} />
              <InfoRow label="Slot Date" value={claim.pickupSlot ? formatDateTime(claim.pickupSlot.startTime) : 'Awaiting assignment'} />
              <InfoRow label="Pickup Location" value={claim.pickupSlot?.campus?.name || 'Pending admin assignment'} />
            </div>
          </section>

          <section className="card detail-card">
            <div className="card-head">
              <div>
                <h3>Pickup Instructions</h3>
                <p className="card-subtitle">Use the claim state below to understand the next step.</p>
              </div>
            </div>
            {claim.status === 'SUBMITTED' ? <p>Wait for an admin to review your claim details.</p> : null}
            {claim.status === 'APPROVED' ? (
              <p>Your claim is approved. The admin team will assign a pickup slot next.</p>
            ) : null}
            {claim.status === 'SLOT_SELECTED' ? (
              <p>Attend the assigned pickup slot and bring proof of ownership for final verification.</p>
            ) : null}
            {claim.status === 'COMPLETED' ? (
              <p>The item has been handed over and this claim is complete.</p>
            ) : null}
            {claim.status === 'REJECTED' ? (
              <p>This claim was rejected. Review the notes above for the admin decision.</p>
            ) : null}
            <div className="card-actions">
              <Link className="button-secondary" to={`/slots/${claim.id}`}>View Pickup Info</Link>
            </div>
          </section>
        </div>
      ) : null}
    </div>
  );
}
