import express from 'express';
import cors from 'cors';
import { errorHandler } from './middlewares/error.middleware';
import { requestLogger } from './middlewares/request-logger.middleware';
import { notFoundHandler } from './middlewares/not-found.middleware';
import userRoutes from './modules/user/user.routes';
import authRoutes from './modules/auth/auth.routes';
import itemRoutes from './modules/item/item.routes';
import lostReportRoutes from './modules/lost-report/lost-report.routes';
import matchingRoutes from './modules/matching/matching.routes';
import claimRoutes from './modules/claim/claim.routes';
import slotRoutes from './modules/slot/slot.routes';
import handoverRoutes from './modules/handover/handover.routes';
import notificationRoutes from './modules/notification/notification.routes';
import metaRoutes from './modules/meta/meta.routes';

import { createBullBoard } from '@bull-board/api';
import { BullMQAdapter } from '@bull-board/api/bullMQAdapter';
import { ExpressAdapter } from '@bull-board/express';
import { getMatchingQueue, getNotificationQueue } from './services/api/queues/queues';

const serverAdapter = new ExpressAdapter();
serverAdapter.setBasePath('/admin/queues');

createBullBoard({
  queues: [
    new BullMQAdapter(getMatchingQueue()),
    new BullMQAdapter(getNotificationQueue()),
  ],
  serverAdapter: serverAdapter,
});

const app = express();

app.use(cors({
  origin: ['http://localhost:3000', 'http://127.0.0.1:3000'],
  credentials: true
}));
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(requestLogger);

// Health check
app.get('/health', (req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

// API Routes
app.use('/api/v1/user', userRoutes);
app.use('/api/v1/auth', authRoutes);
app.use('/api/v1/item', itemRoutes);
app.use('/api/v1/items', itemRoutes);
app.use('/api/v1/lost-reports', lostReportRoutes);
app.use('/api/v1/matches', matchingRoutes);
app.use('/api/v1/claims', claimRoutes);
app.use('/api/v1/slots', slotRoutes);
app.use('/api/v1/handover', handoverRoutes);
app.use('/api/v1/notifications', notificationRoutes);
app.use('/api/v1/meta', metaRoutes);

// Queue Dashboard for demo
app.use('/admin/queues', serverAdapter.getRouter());


app.use(notFoundHandler);

// Global Error Handler
app.use(errorHandler);

export default app;
