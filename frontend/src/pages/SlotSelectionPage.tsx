import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { InfoRow } from '../components/InfoRow';
import { PageIntro } from '../components/PageIntro';
import { StatusBadge } from '../components/StatusBadge';
import { claimApi, getErrorMessage } from '../lib/api';
import { formatDateTime } from '../lib/format';
import type { Claim } from '../types';

export function SlotSelectionPage() {
  const { claimId } = useParams();
  const [claim, setClaim] = useState<Claim | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!claimId) {
      setLoading(false);
      setError('Claim ID is required.');
      return;
    }

    const currentClaimId = claimId;

    async function loadSlots() {
      setLoading(true);
      setError('');

      try {
        const claimData = await claimApi.getById(currentClaimId);
        setClaim(claimData);
      } catch (requestError) {
        setError(getErrorMessage(requestError));
      } finally {
        setLoading(false);
      }
    }

    void loadSlots();
  }, [claimId]);

  if (loading) {
    return <div className="page"><div className="state-panel"><p>Loading pickup details...</p></div></div>;
  }

  return (
    <div className="page narrow-page">
      <PageIntro
        eyebrow="Pickup Information"
        title="Review the assigned collection slot"
        description="Users no longer choose slots directly. This page reflects the schedule assigned by the admin team after claim approval."
      />

      {claim ? (
        <div className="status-spotlight">
          <div className="card-title-row">
            <div>
              <p className="eyebrow-note">Assigned item</p>
              <h2 className="status-spotlight-title">{claim.itemReport.title}</h2>
            </div>
            <StatusBadge status={claim.status} />
          </div>
          <div className="info-grid info-grid-two">
            <InfoRow label="Start" value={claim.pickupSlot ? formatDateTime(claim.pickupSlot.startTime) : 'Not assigned'} />
            <InfoRow label="End" value={claim.pickupSlot ? formatDateTime(claim.pickupSlot.endTime) : 'Not assigned'} />
            <InfoRow label="Location" value={claim.pickupSlot?.campus?.name || 'Campus pickup desk'} />
            <InfoRow label="Claim Status" value={claim.status.replace('_', ' ')} />
          </div>
        </div>
      ) : null}

      {error ? <p className="error-text">{error}</p> : null}

      <div className="card">
        {claim?.status === 'SUBMITTED' ? <p>Your claim is waiting for admin review.</p> : null}
        {claim?.status === 'APPROVED' ? <p>Your claim is approved. An admin will assign your slot.</p> : null}
        {claim?.status === 'SLOT_SELECTED' ? (
          <>
            <p>Date: {claim.pickupSlot ? formatDateTime(claim.pickupSlot.startTime) : 'Not assigned'}</p>
            <p>End: {claim.pickupSlot ? formatDateTime(claim.pickupSlot.endTime) : 'Not assigned'}</p>
            <p>Location: {claim.pickupSlot?.campus?.name || 'Campus pickup desk'}</p>
          </>
        ) : null}
        {claim?.status === 'REJECTED' ? <p>This claim was rejected and no slot will be assigned.</p> : null}
        {claim?.status === 'COMPLETED' ? <p>This claim has already been completed.</p> : null}
        <div className="card-actions">
          <Link className="button-secondary" to={claim ? `/claim-status/${claim.id}` : '/dashboard'}>Back to Claim Status</Link>
        </div>
      </div>
    </div>
  );
}
