import { Router } from 'express';
import * as controller from '../controllers/post.controller.js';

const router = Router();
router.get('/', controller.list);
router.post('/', controller.create);
router.get('/:id', controller.get);
router.put('/:id', controller.update);
router.delete('/:id', controller.remove);
router.post('/:id/duplicate', controller.duplicate);
router.post('/:id/publish', controller.publish);
export default router;
