/**
 * Full Integration Test Suite — Lost & Found Campus Portal
 * Covers: Auth, ItemReport, LostReport, Matching, Claims, Slots, Handover, Notifications
 */
import axios, { AxiosInstance } from 'axios';

const BASE = `http://localhost:${process.env.PORT || 4000}/api/v1`;
let adminToken = '';
let studentToken = '';
let campusId = '';
let categoryId = '';
let locationId = '';
let itemReportId = '';
let lostReportId = '';
let claimId = '';
let slotId = '';

const pass = (msg: string) => console.log(`  ✅ PASS: ${msg}`);
const fail = (msg: string, err?: any) => { console.error(`  ❌ FAIL: ${msg}`, err?.response?.data || err?.message || ''); process.exitCode = 1; };

function api(token?: string): AxiosInstance {
  return axios.create({
    baseURL: BASE,
    headers: token ? { Authorization: `Bearer ${token}` } : {},
    validateStatus: () => true // don't throw on any status
  });
}

async function run() {
  console.log('\n🚀 Starting Full Backend Integration Test Suite\n');

  // ─── SEED DATA ────────────────────────────────────────────────
  console.log('──── Setup: Getting seed IDs from DB ────');
  const { PrismaClient } = require('@prisma/client');
  const prisma = new PrismaClient();
  const campus = await prisma.campus.findFirst()
    || await prisma.campus.create({ data: { name: `Campus-${Date.now()}` } });
  const category = await prisma.category.findFirst({ where: { campusId: campus.id } })
    || await prisma.category.create({ data: { name: 'Electronics', campusId: campus.id } });
  const location = await prisma.location.findFirst({ where: { campusId: campus.id } })
    || await prisma.location.create({ data: { name: 'Library', campusId: campus.id } });
  campusId = campus.id; categoryId = category.id; locationId = location.id;
  pass(`Seed IDs resolved — campus:${campusId.slice(-6)} cat:${categoryId.slice(-6)} loc:${locationId.slice(-6)}`);
  await prisma.$disconnect();

  // ─── 1. AUTH ──────────────────────────────────────────────────
  console.log('\n──── Module 1: Auth ────');
  const ts = Date.now();
  const adminEmail = `admin_${ts}@test.com`;
  const studentEmail = `student_${ts}@test.com`;

  // Register Admin
  const regAdmin = await api().post('/auth/register', {
    email: adminEmail,
    password: 'password123',
    name: 'Test Admin',
    campusId
  });
  regAdmin.status === 201 ? pass('Admin register') : fail('Admin register', regAdmin);
  await prisma.user.update({
    where: { email: adminEmail },
    data: { role: 'ADMIN', campusId }
  });

  // Register Student
  const regStudent = await api().post('/auth/register', {
    email: studentEmail,
    password: 'password123',
    name: 'Test Student',
    campusId
  });
  regStudent.status === 201 ? pass('Student register') : fail('Student register', regStudent);
  studentToken = regStudent.data?.data?.token || '';

  // Login Admin
  const loginAdmin = await api().post('/auth/login', { email: adminEmail, password: 'password123' });
  loginAdmin.status === 200 ? pass('Admin login') : fail('Admin login', loginAdmin);
  adminToken = loginAdmin.data?.data?.token || adminToken;

  // Login Student
  const loginStudent = await api().post('/auth/login', { email: studentEmail, password: 'password123' });
  loginStudent.status === 200 ? pass('Student login') : fail('Student login', loginStudent);
  studentToken = loginStudent.data?.data?.token || studentToken;

  // Auth /me
  const me = await api(studentToken).get('/auth/me');
  me.status === 200 ? pass('GET /auth/me') : fail('GET /auth/me', me);

  // ─── 2. ITEM REPORTS ──────────────────────────────────────────
  console.log('\n──── Module 2: ItemReport (Found Items) ────');

  const createItem = await api(adminToken).post('/item', {
    title: `Test Keys ${ts}`, description: 'Honda car keys found near library building.',
    color: 'Red', brand: 'Honda', dateFound: new Date().toISOString(),
    campusId, categoryId, locationId
  });
  createItem.status === 201 ? pass('POST /item (admin)') : fail('POST /item (admin)', createItem);
  itemReportId = createItem.data?.data?.id || '';

  const getItems = await api(studentToken).get('/item');
  getItems.status === 200 ? pass('GET /item') : fail('GET /item', getItems);

  const getItem = await api(studentToken).get(`/item/${itemReportId}`);
  getItem.status === 200 ? pass('GET /item/:id') : fail('GET /item/:id', getItem);

  const studentCreateItem = await api(studentToken).post('/item', {
    title: 'Unauthorized', description: 'Should fail', color: 'Blue', brand: 'Test',
    dateFound: new Date().toISOString(), campusId, categoryId, locationId
  });
  studentCreateItem.status === 403 ? pass('POST /item blocked for student (403)') : fail('POST /item should be 403 for student', studentCreateItem);

  // ─── 3. LOST REPORTS ──────────────────────────────────────────
  console.log('\n──── Module 3: LostReport ────');

  const createLost = await api(studentToken).post('/lost-reports', {
    title: `Lost Honda Keys ${ts}`, description: 'Honda key with red lanyard',
    color: 'Red', brand: 'Honda', dateLost: new Date().toISOString(),
    campusId, categoryId, locationId
  });
  createLost.status === 201 ? pass('POST /lost-reports') : fail('POST /lost-reports', createLost);
  lostReportId = createLost.data?.data?.id || '';

  const getLostReports = await api(studentToken).get('/lost-reports');
  getLostReports.status === 200 ? pass('GET /lost-reports') : fail('GET /lost-reports', getLostReports);

  const getLostReport = await api(studentToken).get(`/lost-reports/${lostReportId}`);
  getLostReport.status === 200 ? pass('GET /lost-reports/:id') : fail('GET /lost-reports/:id', getLostReport);

  // ─── 4. MATCHING ENGINE ───────────────────────────────────────
  console.log('\n──── Module 4: Matching Engine ────');

  const matches = await api(studentToken).get(`/matches/${lostReportId}`);
  matches.status === 200 ? pass(`GET /matches/:id — returned ${matches.data?.data?.length ?? 0} match(es)`) : fail('GET /matches/:id', matches);

  // ─── 5. CLAIMS ────────────────────────────────────────────────
  console.log('\n──── Module 5: Claim Workflow ────');

  const topMatch = matches.data?.data?.[0];
  if (!topMatch?.id) {
    fail('Expected at least one match candidate before claim submission');
    process.exit(1);
  }

  const submitClaim = await api(studentToken).post('/claims', {
    lostReportId,
    matchCandidateId: topMatch.id,
    verificationAnswer: 'It is a Honda key with red lanyard and 3 keys'
  });
  submitClaim.status === 201 ? pass('POST /claims') : fail('POST /claims', submitClaim);
  claimId = submitClaim.data?.data?.id || '';

  const getClaim = await api(adminToken).get(`/claims/${claimId}`);
  getClaim.status === 200 ? pass('GET /claims/:id') : fail('GET /claims/:id', getClaim);

  const approveClaim = await api(adminToken).patch(`/claims/${claimId}/approve`);
  approveClaim.status === 200 && approveClaim.data?.data?.status === 'APPROVED'
    ? pass('PATCH /claims/:id/approve') : fail('PATCH /claims/:id/approve', approveClaim);

  // Student cannot approve
  const studentApprove = await api(studentToken).patch(`/claims/${claimId}/approve`);
  studentApprove.status === 403 ? pass('PATCH /claims/:id/approve blocked for student (403)') : fail('Approve should be 403 for student', studentApprove);

  // ─── 6. SLOTS ─────────────────────────────────────────────────
  console.log('\n──── Module 6: Pickup Slots ────');

  const futureStart = new Date(Date.now() + 86400000).toISOString();
  const futureEnd = new Date(Date.now() + 90000000).toISOString();
  const createSlot = await api(adminToken).post('/slots', {
    startTime: futureStart, endTime: futureEnd, capacity: 5, campusId
  });
  createSlot.status === 201 ? pass('POST /slots (admin)') : fail('POST /slots (admin)', createSlot);
  slotId = createSlot.data?.data?.id || '';

  const getSlots = await api(studentToken).get('/slots');
  getSlots.status === 200 ? pass('GET /slots') : fail('GET /slots', getSlots);

  const assignSlot = await api(adminToken).patch(`/claims/${claimId}/assign-slot`, { pickupSlotId: slotId });
  assignSlot.status === 200 && assignSlot.data?.data?.status === 'SLOT_SELECTED'
    ? pass('PATCH /claims/:id/assign-slot') : fail('PATCH /claims/:id/assign-slot', assignSlot);

  // ─── 7. HANDOVER ──────────────────────────────────────────────
  console.log('\n──── Module 7: Handover ────');

  const handover = await api(adminToken).post('/handover', {
    claimId, notes: 'Test handover — student identity verified'
  });
  handover.status === 201 ? pass('POST /handover (admin)') : fail('POST /handover', handover);

  // Student cannot trigger handover
  const studentHandover = await api(studentToken).post('/handover', { claimId: claimId });
  studentHandover.status === 403 ? pass('POST /handover blocked for student (403)') : fail('Handover should be 403 for student', studentHandover);

  // ─── 8. NOTIFICATIONS ─────────────────────────────────────────
  console.log('\n──── Module 8: Notifications ────');

  const notifications = await api(studentToken).get('/notifications');
  const notifCount = notifications.data?.data?.length ?? 0;
  notifications.status === 200 && notifCount >= 3
    ? pass(`GET /notifications — found ${notifCount} notifications (APPROVED + SLOT_CONFIRMED + HANDED_OVER)`)
    : fail(`GET /notifications — expected ≥3, got ${notifCount}`, notifications);

  // Verify LostReport status was closed after handover
  const closedLost = await api(studentToken).get(`/lost-reports/${lostReportId}`);
  closedLost.data?.data?.status === 'CLOSED'
    ? pass('LostReport.status = CLOSED after handover')
    : fail(`LostReport.status should be CLOSED but is ${closedLost.data?.data?.status}`);

  // ─── SUMMARY ──────────────────────────────────────────────────
  console.log('\n════════════════════════════════════════');
  if (process.exitCode === 1) {
    console.log('❌ Some tests FAILED — review errors above');
  } else {
    console.log('🎉 ALL TESTS PASSED — Backend is production ready!');
  }
  console.log('════════════════════════════════════════\n');
  process.exit(process.exitCode ?? 0);
}

run().catch(err => { console.error('Fatal test error:', err); process.exit(1); });
