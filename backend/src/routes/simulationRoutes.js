import { Router } from 'express';
import {
  startNormalSimulation,
  startFloodSimulation,
  stopSimulation,
  getSimulationStatus,
} from '../controllers/simulationController.js';

const router = Router();

router.post('/start-normal', startNormalSimulation);
router.post('/start-flood', startFloodSimulation);
router.post('/stop', stopSimulation);
router.get('/status', getSimulationStatus);

export default router;
