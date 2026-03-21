import { Router, Response } from 'express';
import { z } from 'zod';
import PDFDocument from 'pdfkit';
import { prisma } from '../index';
import { authMiddleware, AuthRequest } from '../middleware/auth';

const router = Router();

router.use(authMiddleware);

const createApplicationSchema = z.object({
  type: z.enum(['new', 'renewal', 'reissue']).default('new'),
});

const updateApplicationSchema = z.object({
  currentStep: z.number().optional(),
  formData: z.record(z.any()).optional(),
  status: z.enum(['draft', 'submitted', 'processing', 'approved', 'rejected']).optional(),
});

router.get('/', async (req: AuthRequest, res: Response) => {
  try {
    const applications = await prisma.application.findMany({
      where: { userId: req.userId },
      include: {
        documents: true,
        appointment: true,
      },
      orderBy: { createdAt: 'desc' },
    });

    res.json({ applications });
  } catch (error) {
    console.error('Get applications error:', error);
    res.status(500).json({ error: 'Failed to get applications' });
  }
});

router.post('/', async (req: AuthRequest, res: Response) => {
  try {
    const data = createApplicationSchema.parse(req.body);

    const application = await prisma.application.create({
      data: {
        userId: req.userId!,
        type: data.type,
        formData: JSON.stringify({}),
      },
    });

    res.status(201).json({ application });
  } catch (error) {
    if (error instanceof z.ZodError) {
      return res.status(400).json({ error: error.errors });
    }
    console.error('Create application error:', error);
    res.status(500).json({ error: 'Failed to create application' });
  }
});

router.get('/:id', async (req: AuthRequest, res: Response) => {
  try {
    const application = await prisma.application.findFirst({
      where: {
        id: req.params.id,
        userId: req.userId,
      },
      include: {
        documents: true,
        appointment: true,
        user: {
          select: { name: true, email: true },
        },
      },
    });

    if (!application) {
      return res.status(404).json({ error: 'Application not found' });
    }

    res.json({ application });
  } catch (error) {
    console.error('Get application error:', error);
    res.status(500).json({ error: 'Failed to get application' });
  }
});

router.put('/:id', async (req: AuthRequest, res: Response) => {
  try {
    const data = updateApplicationSchema.parse(req.body);

    const existing = await prisma.application.findFirst({
      where: { id: req.params.id, userId: req.userId },
    });

    if (!existing) {
      return res.status(404).json({ error: 'Application not found' });
    }

    const updateData: any = { ...data };
    if (data.formData) {
      const existingFormData = JSON.parse(existing.formData || '{}');
      updateData.formData = JSON.stringify({ ...existingFormData, ...data.formData });
    }

    const application = await prisma.application.update({
      where: { id: req.params.id },
      data: updateData,
      include: {
        documents: true,
        appointment: true,
      },
    });

    res.json({ application });
  } catch (error) {
    if (error instanceof z.ZodError) {
      return res.status(400).json({ error: error.errors });
    }
    console.error('Update application error:', error);
    res.status(500).json({ error: 'Failed to update application' });
  }
});

router.put('/:id/submit', async (req: AuthRequest, res: Response) => {
  try {
    const existing = await prisma.application.findFirst({
      where: { id: req.params.id, userId: req.userId },
    });

    if (!existing) {
      return res.status(404).json({ error: 'Application not found' });
    }

    const application = await prisma.application.update({
      where: { id: req.params.id },
      data: {
        status: 'submitted',
        submittedAt: new Date(),
      },
      include: {
        documents: true,
        appointment: true,
      },
    });

    res.json({ application });
  } catch (error) {
    console.error('Submit application error:', error);
    res.status(500).json({ error: 'Failed to submit application' });
  }
});

router.delete('/:id', async (req: AuthRequest, res: Response) => {
  try {
    const existing = await prisma.application.findFirst({
      where: { id: req.params.id, userId: req.userId },
    });

    if (!existing) {
      return res.status(404).json({ error: 'Application not found' });
    }

    await prisma.application.delete({
      where: { id: req.params.id },
    });

    res.json({ message: 'Application deleted' });
  } catch (error) {
    console.error('Delete application error:', error);
    res.status(500).json({ error: 'Failed to delete application' });
  }
});

router.get('/:id/export/pdf', async (req: AuthRequest, res: Response) => {
  try {
    const application = await prisma.application.findFirst({
      where: { id: req.params.id, userId: req.userId },
      include: {
        user: true,
        documents: true,
        appointment: true,
      },
    });

    if (!application) {
      return res.status(404).json({ error: 'Application not found' });
    }

    const doc = new PDFDocument({ margin: 50 });
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader(
      'Content-Disposition',
      `attachment; filename=application-${application.id}.pdf`
    );

    doc.pipe(res);

    doc.fontSize(24).text('Passport Application', { align: 'center' });
    doc.moveDown();
    doc.fontSize(12).text(`Application ID: ${application.id}`);
    doc.text(`Status: ${application.status.toUpperCase()}`);
    doc.text(`Date: ${new Date(application.createdAt).toLocaleDateString()}`);
    doc.moveDown();

    doc.fontSize(16).text('Applicant Details');
    doc.fontSize(12);
    const formData = JSON.parse(application.formData || '{}');
    doc.text(`Name: ${application.user.name}`);
    doc.text(`Email: ${application.user.email}`);
    if (formData.dob) doc.text(`Date of Birth: ${formData.dob}`);
    if (formData.gender) doc.text(`Gender: ${formData.gender}`);
    if (formData.maritalStatus) doc.text(`Marital Status: ${formData.maritalStatus}`);
    doc.moveDown();

    if (formData.permanentAddress) {
      doc.fontSize(16).text('Address Details');
      doc.fontSize(12);
      const addr = formData.permanentAddress;
      doc.text(`Address: ${addr.address || ''}`);
      doc.text(`City: ${addr.city || ''}, State: ${addr.state || ''}`);
      doc.text(`Pincode: ${addr.pincode || ''}`);
      doc.moveDown();
    }

    doc.fontSize(16).text('Documents Submitted');
    doc.fontSize(12);
    application.documents.forEach((doc) => {
      doc.text(`- ${doc.type}: ${doc.originalName} (${doc.status})`);
    });
    doc.moveDown();

    if (application.appointment) {
      doc.fontSize(16).text('Appointment Details');
      doc.fontSize(12);
      doc.text(`Center: ${application.appointment.center}`);
      doc.text(`Date: ${application.appointment.date}`);
      doc.text(`Time: ${application.appointment.timeSlot}`);
    }

    doc.end();
  } catch (error) {
    console.error('Export PDF error:', error);
    res.status(500).json({ error: 'Failed to export PDF' });
  }
});

export default router;
