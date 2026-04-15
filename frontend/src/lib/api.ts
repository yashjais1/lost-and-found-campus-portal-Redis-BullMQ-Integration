import axios from 'axios';
import { clearStoredSession, getStoredSession } from './storage';
import type {
  ApiEnvelope,
  AuthSession,
  Claim,
  ItemReport,
  LostReport,
  MatchCandidate,
  PickupSlot,
  User,
} from '../types';

const API_BASE_URL = 'http://localhost:3000/api/v1';

export const api = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
});

api.interceptors.request.use((config) => {
  const session = getStoredSession();
  if (session?.token) {
    config.headers.Authorization = `Bearer ${session.token}`;
  }

  return config;
});

api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (axios.isAxiosError(error) && error.response?.status === 401) {
      clearStoredSession();
    }

    return Promise.reject(error);
  }
);

async function unwrap<T>(request: Promise<{ data: ApiEnvelope<T> }>): Promise<T> {
  const response = await request;
  return response.data.data;
}

export function getErrorMessage(error: unknown): string {
  if (axios.isAxiosError<ApiEnvelope<unknown> & { errors?: Array<{ path: string[]; message: string }> }>(error)) {
    const responseData = error.response?.data as any;

    // Zod validation errors: backend sends { message: 'Validation failed', errors: [{path, message}] }
    if (responseData?.errors && Array.isArray(responseData.errors) && responseData.errors.length > 0) {
      const fieldErrors = responseData.errors
        .map((e: any) => {
          // path looks like ['body', 'category'] — we take the last segment as the field name
          const field = Array.isArray(e.path) && e.path.length > 0
            ? e.path[e.path.length - 1]
            : 'field';
          return `• ${field}: ${e.message}`;
        })
        .join('\n');
      return `Validation failed:\n${fieldErrors}`;
    }

    return responseData?.message || error.message || 'Request failed';
  }

  if (error instanceof Error) {
    return error.message;
  }

  return 'Request failed';
}

export const authApi = {
  sendMagicLink(email: string) {
    return unwrap<AuthSession>(api.post('/auth/send-magic-link', { email }));
  },
  me() {
    return unwrap<User>(api.get('/auth/me'));
  },
};

export const metaApi = {
  categories() {
    return unwrap<Array<{ id: string; name: string }>>(api.get('/meta/categories'));
  },
  locations() {
    return unwrap<Array<{ id: string; name: string }>>(api.get('/meta/locations'));
  },
};


export const lostReportApi = {
  list() {
    return unwrap<LostReport[]>(api.get('/lost-reports'));
  },
  getById(id: string) {
    return unwrap<LostReport>(api.get(`/lost-reports/${id}`));
  },
  create(payload: {
    category?: string;
    categoryId?: string;
    color: string;
    brand: string;
    description: string;
    location?: string;
    locationId?: string;
    dateLost: string;
  }) {
    return unwrap<LostReport>(api.post('/lost-reports', payload));
  },
};

export const matchingApi = {
  list(lostReportId: string) {
    return unwrap<MatchCandidate[]>(api.get(`/matches/${lostReportId}`));
  },
};

export const claimApi = {
  list(status?: string) {
    return unwrap<Claim[]>(
      api.get('/claims', {
        params: status ? { status } : undefined,
      })
    );
  },
  getById(id: string) {
    return unwrap<Claim>(api.get(`/claims/${id}`));
  },
  create(payload: {
    lostReportId: string;
    matchCandidateId: string;
    verificationAnswer: string;
  }) {
    return unwrap<Claim>(api.post('/claims', payload));
  },
  approve(id: string, reviewNotes?: string) {
    return unwrap<Claim>(api.patch(`/claims/${id}/approve`, reviewNotes ? { reviewNotes } : {}));
  },
  reject(id: string, reviewNotes?: string) {
    return unwrap<Claim>(api.patch(`/claims/${id}/reject`, reviewNotes ? { reviewNotes } : {}));
  },
  assignSlot(id: string, pickupSlotId: string) {
    return unwrap<Claim>(api.patch(`/claims/${id}/assign-slot`, { pickupSlotId }));
  },
  selectSlot(id: string, pickupSlotId: string) {
    return unwrap<Claim>(api.patch(`/claims/${id}/select-slot`, { pickupSlotId }));
  },
};

export const slotApi = {
  list(campusId?: string) {
    return unwrap<PickupSlot[]>(
      api.get('/slots', {
        params: campusId ? { campusId } : undefined,
      })
    );
  },
  create(payload: { startTime: string; endTime: string; capacity: number }) {
    return unwrap<PickupSlot>(api.post('/slots', payload));
  },
};

export const itemApi = {
  list() {
    return unwrap<ItemReport[]>(api.get('/items'));
  },
  getById(id: string) {
    return unwrap<ItemReport>(api.get(`/items/${id}`));
  },
  create(payload: {
    title?: string;
    description: string;
    color: string;
    brand: string;
    dateFound: string;
    category?: string;
    categoryId?: string;
    location?: string;
    locationId?: string;
  }) {
    return unwrap<ItemReport>(api.post('/items', payload));
  },
};

export const handoverApi = {
  create(claimId: string, notes?: string) {
    return unwrap(api.post('/handover', { claimId, notes }));
  },
};
