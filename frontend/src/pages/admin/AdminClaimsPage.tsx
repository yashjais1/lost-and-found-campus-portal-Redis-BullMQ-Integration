import { ChangeEvent, useEffect, useState } from 'react';
import { InfoRow } from '../../components/InfoRow';
import { PageIntro } from '../../components/PageIntro';
import { StatusBadge } from '../../components/StatusBadge';
import { claimApi, getErrorMessage, slotApi } from '../../lib/api';
import { formatDateTime } from '../../lib/format';
import type { Claim, PickupSlot } from '../../types';

export function AdminClaimsPage() {
  const [claims, setClaims] = useState<Claim[]>([]);
  const [slots, setSlots] = useState<PickupSlot[]>([]);
  const [selectedSlotsByClaimId, setSelectedSlotsByClaimId] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [actionId, setActionId] = useState('');

  async function loadClaims() {
    setLoading(true);
    setError('');

    try {
      const [claimData, slotData] = await Promise.all([
        claimApi.list(),
        slotApi.list(),
      ]);

      setClaims(claimData);
      setSlots(slotData);
    } catch (requestError) {
      setError(getErrorMessage(requestError));
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void loadClaims();
  }, []);

  function getAssignableSlots(claim: Claim) {
    const now = Date.now();
    return slots.filter((slot) =>
      slot.campusId === claim.itemReport.campusId
      && slot.status === 'AVAILABLE'
      && new Date(slot.startTime).getTime() > now
    );
  }

  function getSelectedSlotId(claim: Claim) {
    return selectedSlotsByClaimId[claim.id] || getAssignableSlots(claim)[0]?.id || '';
  }

  function handleSlotChange(claimId: string, event: ChangeEvent<HTMLSelectElement>) {
    const nextSlotId = event.target.value;
    setSelectedSlotsByClaimId((current) => ({
      ...current,
      [claimId]: nextSlotId,
    }));
  }

  async function handleReview(claimId: string, action: 'approve' | 'reject') {
    const confirmed = window.confirm(`Do you want to ${action} this claim?`);
    if (!confirmed) {
      return;
    }

    setActionId(claimId);
    setError('');

    try {
      if (action === 'approve') {
        await claimApi.approve(claimId, 'Reviewed by admin.');
      } else {
        await claimApi.reject(claimId, 'Reviewed by admin.');
      }

      await loadClaims();
    } catch (requestError) {
      setError(getErrorMessage(requestError));
    } finally {
      setActionId('');
    }
  }

  async function handleAssignSlot(claim: Claim) {
    const slotId = getSelectedSlotId(claim);
    if (!slotId) {
      setError('No available slot found for this claim.');
      return;
    }

    setActionId(claim.id);
    setError('');

    try {
      await claimApi.assignSlot(claim.id, slotId);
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
        eyebrow="Claim Review"
        title="Verify claim details and assign pickup schedules"
        description="Claims can only be approved from stored match candidates. Once approved, assign an available slot to move the request into pickup readiness."
      />
      {loading ? <div className="state-panel"><p>Loading claims...</p></div> : null}
      {error ? <p className="error-text">{error}</p> : null}
      {!loading && claims.length === 0 ? (
        <div className="state-panel">
          <p className="empty-state-note">No claims are currently waiting for review.</p>
        </div>
      ) : null}

      <div className="list-grid">
        {claims.map((claim) => {
          const assignableSlots = getAssignableSlots(claim);
          const selectedSlotId = getSelectedSlotId(claim);
          const assignedSlot = claim.pickupSlot;

          return (
            <div key={claim.id} className="card claim-review-card">
              <div className="card-title-row">
                <div>
                  <p className="eyebrow-note">Claim request</p>
                  <h2>{claim.itemReport.title}</h2>
                  <p className="card-subtitle">Lost report: {claim.lostReport.title}</p>
                </div>
                <StatusBadge status={claim.status} />
              </div>

              <div className="claim-review-sections">
                <div className="detail-card">
                  <h3>User Verification</h3>
                  <div className="info-grid">
                    <InfoRow label="User" value={claim.user.name} />
                    <InfoRow label="User ID" value={claim.user.id} />
                    <InfoRow label="Email" value={claim.user.email} />
                    <InfoRow label="Claim Submitted" value={formatDateTime(claim.createdAt)} />
                  </div>
                </div>

                <div className="detail-card">
                  <h3>Item Context</h3>
                  <div className="info-grid">
                    <InfoRow label="Item Brand" value={claim.itemReport.brand || 'Unknown'} />
                    <InfoRow label="Item Color" value={claim.itemReport.color || 'Unknown'} />
                    <InfoRow label="Item Location" value={claim.itemReport.location?.name || 'Not set'} />
                    <InfoRow label="Assigned Slot" value={assignedSlot ? formatDateTime(assignedSlot.startTime) : 'Not assigned'} />
                  </div>
                </div>
              </div>

              <div className="info-row">
                <span className="info-label">Verification Answer</span>
                <span className="info-value">{claim.verificationAnswer}</span>
              </div>

              <div className="info-row">
                <span className="info-label">Review Notes</span>
                <span className="info-value">{claim.reviewNotes || 'No notes recorded yet.'}</span>
              </div>

              {claim.status === 'SUBMITTED' ? (
                <div className="card-actions">
                  <button
                    type="button"
                    disabled={actionId === claim.id}
                    onClick={() => handleReview(claim.id, 'approve')}
                  >
                    Approve
                  </button>
                  <button
                    className="button-danger"
                    type="button"
                    disabled={actionId === claim.id}
                    onClick={() => handleReview(claim.id, 'reject')}
                  >
                    Reject
                  </button>
                </div>
              ) : null}

              {claim.status === 'APPROVED' ? (
                <div className="claim-slot-panel">
                  <div className="card-head">
                    <div>
                      <h3>Assign Pickup Slot</h3>
                      <p className="card-subtitle">Choose a future slot in the same campus before pickup.</p>
                    </div>
                  </div>
                  <label>
                    Assign Pickup Slot
                    <select className="select-field" value={selectedSlotId} onChange={(event) => handleSlotChange(claim.id, event)}>
                      {!assignableSlots.length ? <option value="">No available slots</option> : null}
                      {assignableSlots.map((slot) => (
                        <option key={slot.id} value={slot.id}>
                          {formatDateTime(slot.startTime)} | {slot.campus?.name || 'Campus pickup desk'}
                        </option>
                      ))}
                    </select>
                  </label>
                  {!assignableSlots.length ? <p>No available slots for this claim.</p> : null}
                  <div className="form-actions">
                    <button
                      type="button"
                      disabled={actionId === claim.id || !assignableSlots.length}
                      onClick={() => handleAssignSlot(claim)}
                    >
                      {actionId === claim.id ? 'Assigning...' : 'Assign Slot'}
                    </button>
                  </div>
                </div>
              ) : null}
            </div>
          );
        })}
      </div>
    </div>
  );
}
