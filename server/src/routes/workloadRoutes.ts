import { Router } from 'express';
import { validateWorkloadsController } from '../controllers/workloadController.js';

export const workloadRouter = Router();

workloadRouter.post('/workloads/validate', validateWorkloadsController);
