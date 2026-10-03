import { Router } from 'express';
import {
  getStpeStatus,
  enableStpe,
  disableStpe,
  updateStpeConfig,
  getMetrics,
  getSecurityLogs,
  resetMetrics,
} from '../controllers/stpeController.js';

const router = Router();

router.get('/status', getStpeStatus);
router.post('/enable', enableStpe);
router.post('/disable', disableStpe);
router.post('/config', updateStpeConfig);
router.get('/metrics', getMetrics);
router.get('/logs', getSecurityLogs);
router.post('/reset', resetMetrics);

export default router;
