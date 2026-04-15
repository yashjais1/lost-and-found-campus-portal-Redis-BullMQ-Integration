export type Role = 'USER' | 'ADMIN' | 'SUPER_ADMIN';
export type LostStatus = 'LOST' | 'FOUND' | 'CLOSED';
export type ClaimStatus = 'SUBMITTED' | 'APPROVED' | 'REJECTED' | 'SLOT_SELECTED' | 'COMPLETED';
export type ItemStatus = 'AVAILABLE' | 'CLAIMED' | 'HANDED_OVER' | 'DISPOSED';
export type SlotStatus = 'AVAILABLE' | 'FULL' | 'CANCELLED';

export type EntityRef = {
  id: string;
  name: string;
};

export type User = {
  id: string;
  email: string;
  name: string;
  role: Role;
  campusId?: string | null;
};

export type UserSummary = {
  id: string;
  name: string;
  email: string;
  role?: Role;
  campusId?: string | null;
};

export type Campus = EntityRef & {
  createdAt?: string;
  updatedAt?: string;
};

export type Category = EntityRef & {
  campusId: string;
};

export type Location = EntityRef & {
  campusId: string;
};

export type ItemReport = {
  id: string;
  title: string;
  description: string;
  color?: string | null;
  brand?: string | null;
  status: ItemStatus;
  dateFound: string;
  campusId: string;
  categoryId: string;
  locationId: string;
  reporterId: string;
  campus?: Campus;
  category?: Category;
  location?: Location;
};

export type LostReport = {
  id: string;
  title: string;
  description: string;
  color?: string | null;
  brand?: string | null;
  status: LostStatus;
  dateLost: string;
  campusId: string;
  categoryId: string;
  locationId: string;
  userId: string;
  campus?: Campus;
  category?: Category;
  location?: Location;
  matchCandidates?: MatchCandidate[];
};

export type MatchCandidate = {
  id: string;
  score: number;
  status: 'PENDING' | 'APPROVED' | 'REJECTED';
  lostReportId: string;
  itemReportId: string;
  createdAt?: string;
  updatedAt?: string;
  itemReport: ItemReport;
};

export type PickupSlot = {
  id: string;
  startTime: string;
  endTime: string;
  capacity: number;
  bookedCount: number;
  status: SlotStatus;
  campusId: string;
  adminId: string;
  campus?: Campus;
};

export type Claim = {
  id: string;
  status: ClaimStatus;
  verificationAnswer: string;
  reviewNotes?: string | null;
  reviewedAt?: string | null;
  approvedAt?: string | null;
  slotAssignedAt?: string | null;
  completedAt?: string | null;
  userId: string;
  lostReportId: string;
  itemReportId: string;
  matchCandidateId?: string | null;
  pickupSlotId?: string | null;
  reviewedById?: string | null;
  slotAssignedById?: string | null;
  createdAt: string;
  updatedAt: string;
  user: UserSummary;
  itemReport: ItemReport;
  lostReport: LostReport;
  pickupSlot?: PickupSlot | null;
  reviewedBy?: UserSummary | null;
  slotAssignedBy?: UserSummary | null;
};

export type HandoverRecord = {
  id: string;
  claimRequestId: string;
  itemReportId: string;
  adminId: string;
  userId: string;
  notes?: string | null;
  signatureUrl?: string | null;
  createdAt: string;
};

export type ApiEnvelope<T> = {
  success: boolean;
  message: string;
  data: T;
  errors?: unknown;
};

export type AuthSession = {
  token: string;
  user: User;
};
