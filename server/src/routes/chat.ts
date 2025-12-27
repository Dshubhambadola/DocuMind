import { Router } from 'express';
import { chatWithDocument } from '../controllers/chat';

const router = Router();

router.post('/', chatWithDocument);

export default router;
