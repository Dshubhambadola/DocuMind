import { Router } from 'express';
import multer from 'multer';
import { uploadDocument, listDocuments, deleteDocument, serveDocument } from '../controllers/document';

const router = Router();
const upload = multer({
    storage: multer.memoryStorage(),
    limits: { fileSize: 50 * 1024 * 1024 } // 50MB limit
});

router.post('/upload', upload.single('file'), uploadDocument);
router.get('/', listDocuments);
router.get('/:id', serveDocument);
router.delete('/:id', deleteDocument);

export default router;
