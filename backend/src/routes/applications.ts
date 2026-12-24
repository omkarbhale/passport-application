import { Router, Response } from 'express';
import { z } from 'zod';
import PDFDocument from 'pdfkit';
import { prisma } from '../index';
import { authMiddleware, AuthRequest } from '../middleware/auth';
import { validateSubmission } from '../validation';

const router = Router();

router.use(authMiddleware);

const createApplicationSchema = z.object({
  type: z.enum(['new', 'renewal', 'reissue']).default('new'),
});

const updateApplicationSchema = z.object({
  currentStep: z.number().int().min(1).max(5).optional(),
  formData: z.record(z.string(), z.unknown()).optional(),
});

router.get('/', async (req: AuthRequest, res: Response) => {
  try {
    const applications = await prisma.application.findMany({
      where: { userId: req.userId as string },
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
        userId: req.userId as string,
        type: data.type,
        formData: '{}',
      },
    });

    res.status(201).json({ application });
  } catch (error) {
    if (error instanceof z.ZodError) {
      return res.status(400).json({ error: error.issues });
    }
    console.error('Create application error:', error);
    res.status(500).json({ error: 'Failed to create application' });
  }
});

router.get('/:id', async (req: AuthRequest, res: Response) => {
  try {
    const applicationId = req.params.id as string;
    const application = await prisma.application.findFirst({
      where: {
        id: applicationId,
        userId: req.userId as string,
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
    const applicationId = req.params.id as string;

    const existing = await prisma.application.findFirst({
      where: { id: applicationId, userId: req.userId as string },
    });

    if (!existing) {
      return res.status(404).json({ error: 'Application not found' });
    }

    if (existing.status !== 'draft') {
      return res.status(409).json({ error: 'Submitted applications cannot be edited' });
    }

    const updateData: any = { ...data };
    if (data.formData) {
      const existingFormData = JSON.parse(existing.formData || '{}');
      updateData.formData = JSON.stringify({ ...existingFormData, ...data.formData });
    }

    const application = await prisma.application.update({
      where: { id: applicationId },
      data: updateData,
      include: {
        documents: true,
        appointment: true,
      },
    });

    res.json({ application });
  } catch (error) {
    if (error instanceof z.ZodError) {
      return res.status(400).json({ error: error.issues });
    }
    console.error('Update application error:', error);
    res.status(500).json({ error: 'Failed to update application' });
  }
});

router.put('/:id/submit', async (req: AuthRequest, res: Response) => {
  try {
    const applicationId = req.params.id as string;

    const existing = await prisma.application.findFirst({
      where: { id: applicationId, userId: req.userId as string },
      include: { documents: true },
    });

    if (!existing) {
      return res.status(404).json({ error: 'Application not found' });
    }

    if (existing.status !== 'draft') {
      return res.status(409).json({ error: 'Application has already been submitted' });
    }

    const errors = validateSubmission(
      JSON.parse(existing.formData || '{}'),
      existing.documents.map((doc) => doc.type)
    );
    if (Object.keys(errors).length > 0) {
      return res.status(400).json({ error: 'Application is incomplete', fields: errors });
    }

    const application = await prisma.application.update({
      where: { id: applicationId },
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
    const applicationId = req.params.id as string;

    const existing = await prisma.application.findFirst({
      where: { id: applicationId, userId: req.userId as string },
    });

    if (!existing) {
      return res.status(404).json({ error: 'Application not found' });
    }

    await prisma.application.delete({
      where: { id: applicationId },
    });

    res.json({ message: 'Application deleted' });
  } catch (error) {
    console.error('Delete application error:', error);
    res.status(500).json({ error: 'Failed to delete application' });
  }
});

router.get('/:id/export/pdf', async (req: AuthRequest, res: Response) => {
  try {
    const applicationId = req.params.id as string;

    const application = await prisma.application.findFirst({
      where: { id: applicationId, userId: req.userId as string },
      include: {
        user: true,
        documents: true,
        appointment: true,
      },
    });

    if (!application) {
      return res.status(404).json({ error: 'Application not found' });
    }

    const pdfDoc = new PDFDocument({ margin: 50 });
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader(
      'Content-Disposition',
      `attachment; filename=application-${application.id}.pdf`
    );

    pdfDoc.pipe(res);

    pdfDoc.fontSize(24).text('Passport Application', { align: 'center' });
    pdfDoc.moveDown();
    pdfDoc.fontSize(12).text(`Application ID: ${application.id}`);
    pdfDoc.text(`Status: ${application.status.toUpperCase()}`);
    pdfDoc.text(`Date: ${new Date(application.createdAt).toLocaleDateString()}`);
    pdfDoc.moveDown();

    pdfDoc.fontSize(16).text('Applicant Details');
    pdfDoc.fontSize(12);
    const formData = JSON.parse(application.formData || '{}');
    pdfDoc.text(`Name: ${application.user.name}`);
    pdfDoc.text(`Email: ${application.user.email}`);
    if (formData.dob) pdfDoc.text(`Date of Birth: ${formData.dob}`);
    if (formData.gender) pdfDoc.text(`Gender: ${formData.gender}`);
    if (formData.maritalStatus) pdfDoc.text(`Marital Status: ${formData.maritalStatus}`);
    pdfDoc.moveDown();

    if (formData.permanentAddress) {
      pdfDoc.fontSize(16).text('Address Details');
      pdfDoc.fontSize(12);
      const addr = formData.permanentAddress;
      pdfDoc.text(`Address: ${addr.address || ''}`);
      pdfDoc.text(`City: ${addr.city || ''}, State: ${addr.state || ''}`);
      pdfDoc.text(`Pincode: ${addr.pincode || ''}`);
      pdfDoc.moveDown();
    }

    pdfDoc.fontSize(16).text('Documents Submitted');
    pdfDoc.fontSize(12);
    application.documents.forEach((doc) => {
      pdfDoc.text(`- ${doc.type}: ${doc.originalName} (${doc.status})`);
    });
    pdfDoc.moveDown();

    if (application.appointment) {
      pdfDoc.fontSize(16).text('Appointment Details');
      pdfDoc.fontSize(12);
      pdfDoc.text(`Center: ${application.appointment.center}`);
      pdfDoc.text(`Date: ${application.appointment.date}`);
      pdfDoc.text(`Time: ${application.appointment.timeSlot}`);
    }

    pdfDoc.end();
  } catch (error) {
    console.error('Export PDF error:', error);
    res.status(500).json({ error: 'Failed to export PDF' });
  }
});

export default router;
