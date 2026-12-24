import { Router, Response } from 'express';
import multer from 'multer';
import path from 'path';
import fs from 'fs';
import { v4 as uuidv4 } from 'uuid';
import { prisma } from '../index';
import { authMiddleware, AuthRequest } from '../middleware/auth';

const router = Router();

const storage = multer.diskStorage({
  destination: (_req, _file, cb) => {
    const uploadDir = path.join(__dirname, '../../uploads');
    if (!fs.existsSync(uploadDir)) {
      fs.mkdirSync(uploadDir, { recursive: true });
    }
    cb(null, uploadDir);
  },
  filename: (_req, file, cb) => {
    const uniqueName = `${uuidv4()}${path.extname(file.originalname)}`;
    cb(null, uniqueName);
  },
});

const upload = multer({
  storage,
  limits: { fileSize: 10 * 1024 * 1024 },
  fileFilter: (_req, file, cb) => {
    const allowedTypes = ['image/jpeg', 'image/png', 'image/jpg', 'application/pdf'];
    if (allowedTypes.includes(file.mimetype)) {
      cb(null, true);
    } else {
      cb(new Error('Invalid file type. Only JPEG, PNG and PDF are allowed.'));
    }
  },
});

router.use(authMiddleware);

router.post(
  '/upload/:applicationId',
  upload.single('file'),
  async (req: AuthRequest, res: Response) => {
    try {
      const { type } = req.body;
      const applicationId = req.params.applicationId as string;

      const application = await prisma.application.findFirst({
        where: { id: applicationId, userId: req.userId as string },
      });

      if (!application) {
        if (req.file) {
          fs.unlinkSync(req.file.path);
        }
        return res.status(404).json({ error: 'Application not found' });
      }

      if (application.status !== 'draft') {
        if (req.file) {
          fs.unlinkSync(req.file.path);
        }
        return res.status(409).json({ error: 'Submitted applications cannot be edited' });
      }

      if (!req.file) {
        return res.status(400).json({ error: 'No file uploaded' });
      }

      const document = await prisma.document.create({
        data: {
          applicationId: application.id,
          type: type || 'other',
          filename: req.file.filename,
          originalName: req.file.originalname,
          mimeType: req.file.mimetype,
          size: req.file.size,
        },
      });

      res.status(201).json({ document });
    } catch (error) {
      console.error('Upload document error:', error);
      if (req.file) {
        fs.unlinkSync(req.file.path);
      }
      res.status(500).json({ error: 'Failed to upload document' });
    }
  }
);

router.get('/application/:applicationId', async (req: AuthRequest, res: Response) => {
  try {
    const applicationId = req.params.applicationId as string;

    const application = await prisma.application.findFirst({
      where: { id: applicationId, userId: req.userId as string },
    });

    if (!application) {
      return res.status(404).json({ error: 'Application not found' });
    }

    const documents = await prisma.document.findMany({
      where: { applicationId: application.id },
      orderBy: { uploadedAt: 'desc' },
    });

    res.json({ documents });
  } catch (error) {
    console.error('Get documents error:', error);
    res.status(500).json({ error: 'Failed to get documents' });
  }
});

router.get('/:id/file', async (req: AuthRequest, res: Response) => {
  try {
    const document = await prisma.document.findFirst({
      where: { id: req.params.id as string, application: { userId: req.userId as string } },
    });

    const filePath = document && path.join(__dirname, '../../uploads', document.filename);
    if (!filePath || !fs.existsSync(filePath)) {
      return res.status(404).json({ error: 'Document not found' });
    }

    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Cache-Control', 'private, no-store');
    res.download(filePath, document.originalName);
  } catch (error) {
    console.error('Download document error:', error);
    res.status(500).json({ error: 'Failed to download document' });
  }
});

router.delete('/:id', async (req: AuthRequest, res: Response) => {
  try {
    const documentId = req.params.id as string;

    const document = await prisma.document.findFirst({
      where: { id: documentId },
      include: { application: true },
    });

    if (!document || document.application.userId !== req.userId) {
      return res.status(404).json({ error: 'Document not found' });
    }

    if (document.application.status !== 'draft') {
      return res.status(409).json({ error: 'Submitted applications cannot be edited' });
    }

    const filePath = path.join(__dirname, '../../uploads', document.filename);
    if (fs.existsSync(filePath)) {
      fs.unlinkSync(filePath);
    }

    await prisma.document.delete({
      where: { id: documentId },
    });

    res.json({ message: 'Document deleted' });
  } catch (error) {
    console.error('Delete document error:', error);
    res.status(500).json({ error: 'Failed to delete document' });
  }
});

export default router;
