import { useEffect, useState } from 'react';
import { PageIntro } from '../../components/PageIntro';
import { claimApi, getErrorMessage, itemApi, slotApi } from '../../lib/api';
import type { Claim, ItemReport, PickupSlot } from '../../types';

export function AdminDashboardPage() {
  const [claims, setClaims] = useState<Claim[]>([]);
  const [items, setItems] = useState<ItemReport[]>([]);
  const [slots, setSlots] = useState<PickupSlot[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    async function loadAdminData() {
      setLoading(true);
      setError('');

      try {
        const [claimData, itemData, slotData] = await Promise.all([
          claimApi.list(),
          itemApi.list(),
          slotApi.list(),
        ]);

        setClaims(claimData);
        setItems(itemData);
        setSlots(slotData);
      } catch (requestError) {
        setError(getErrorMessage(requestError));
      } finally {
        setLoading(false);
      }
    }

    void loadAdminData();
  }, []);

  if (loading) {
    return <div className="page"><div className="state-panel"><p>Loading operations overview...</p></div></div>;
  }

  const pendingClaims = claims.filter((claim) => claim.status === 'SUBMITTED').length;
  const approvedClaims = claims.filter((claim) => claim.status === 'APPROVED').length;
  const readyForHandover = claims.filter((claim) => claim.status === 'SLOT_SELECTED').length;

  return (
    <div className="page">
      <PageIntro
        eyebrow="Operations Center"
        title="Campus custody and claim workflow overview"
        description="Use this workspace to monitor current intake volume, review claim backlogs, and confirm which pickups are ready for desk handover."
      />
      {error ? <p className="error-text">{error}</p> : null}

      <div className="metric-grid">
        <div className="metric-card">
          <p className="metric-label">Items in custody</p>
          <p className="metric-value">{items.length}</p>
          <p className="metric-note">All recorded found-item intake entries.</p>
        </div>
        <div className="metric-card">
          <p className="metric-label">Pending claims</p>
          <p className="metric-value">{pendingClaims}</p>
          <p className="metric-note">Claims waiting for identity and ownership review.</p>
        </div>
        <div className="metric-card">
          <p className="metric-label">Approved claims</p>
          <p className="metric-value">{approvedClaims}</p>
          <p className="metric-note">Approved requests awaiting slot assignment.</p>
        </div>
        <div className="metric-card">
          <p className="metric-label">Ready for handover</p>
          <p className="metric-value">{readyForHandover}</p>
          <p className="metric-note">Claims with pickup schedules already assigned.</p>
        </div>
        <div className="metric-card">
          <p className="metric-label">Active slot records</p>
          <p className="metric-value">{slots.length}</p>
          <p className="metric-note">Reusable scheduling capacity for approved claims.</p>
        </div>
      </div>

      <section className="section">
        <div className="card">
          <div className="card-head">
            <div>
              <h2>Operational Summary</h2>
              <p className="card-subtitle">Suggested demo sequence for the admin side of the workflow.</p>
            </div>
          </div>
          <p className="operations-note">1. Intake a found item. 2. Review incoming claims. 3. Approve the correct claim. 4. Assign an available pickup slot. 5. Complete handover after the student arrives.</p>
        </div>
      </section>
    </div>
  );
}
