import { Router } from 'express';
import cookieParser from 'cookie-parser';
import * as controller from './facebook.controller.js';

const router = Router();
router.use(cookieParser());
router.get('/status', controller.status);
router.get('/connect', controller.connect);
router.get('/callback', controller.callback);
router.delete('/accounts/:id', controller.disconnect);

export default router;
