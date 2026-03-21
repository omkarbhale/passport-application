import { Router, Response } from 'express';
import { z } from 'zod';
import PDFDocument from 'pdfkit';
import { prisma } from '../index';
import { authMiddleware, AuthRequest } from '../middleware/auth';

const router = Router();

router.use(authMiddleware);

const bookAppointmentSchema = z.object({
  applicationId: z.string(),
  center: z.string(),
  centerAddress: z.string(),
  date: z.string(),
  timeSlot: z.string(),
});

const timeSlots = [
  '09:00 AM - 10:00 AM',
  '10:00 AM - 11:00 AM',
  '11:00 AM - 12:00 PM',
  '12:00 PM - 01:00 PM',
  '02:00 PM - 03:00 PM',
  '03:00 PM - 04:00 PM',
  '04:00 PM - 05:00 PM',
];

router.get('/slots/:centerId', async (req: AuthRequest, res: Response) => {
  try {
    const { date } = req.query;
    
    res.json({
      slots: timeSlots.map((time) => ({
        time,
        available: Math.random() > 0.3,
      })),
    });
  } catch (error) {
    console.error('Get slots error:', error);
    res.status(500).json({ error: 'Failed to get slots' });
  }
});

router.post('/', async (req: AuthRequest, res: Response) => {
  try {
    const data = bookAppointmentSchema.parse(req.body);

    const application = await prisma.application.findFirst({
      where: { id: data.applicationId, userId: req.userId },
    });

    if (!application) {
      return res.status(404).json({ error: 'Application not found' });
    }

    const existingAppointment = await prisma.appointment.findUnique({
      where: { applicationId: data.applicationId },
    });

    if (existingAppointment) {
      await prisma.appointment.update({
        where: { applicationId: data.applicationId },
        data: {
          center: data.center,
          centerAddress: data.centerAddress,
          date: data.date,
          timeSlot: data.timeSlot,
          status: 'scheduled',
        },
      });
    } else {
      await prisma.appointment.create({
        data: {
          applicationId: data.applicationId,
          center: data.center,
          centerAddress: data.centerAddress,
          date: data.date,
          timeSlot: data.timeSlot,
        },
      });
    }

    const appointment = await prisma.appointment.findUnique({
      where: { applicationId: data.applicationId },
    });

    res.status(201).json({ appointment });
  } catch (error) {
    if (error instanceof z.ZodError) {
      return res.status(400).json({ error: error.errors });
    }
    console.error('Book appointment error:', error);
    res.status(500).json({ error: 'Failed to book appointment' });
  }
});

router.get('/:id', async (req: AuthRequest, res: Response) => {
  try {
    const appointment = await prisma.appointment.findUnique({
      where: { id: req.params.id },
      include: { application: { include: { user: true } } },
    });

    if (!appointment || appointment.application.userId !== req.userId) {
      return res.status(404).json({ error: 'Appointment not found' });
    }

    res.json({ appointment });
  } catch (error) {
    console.error('Get appointment error:', error);
    res.status(500).json({ error: 'Failed to get appointment' });
  }
});

router.delete('/:id', async (req: AuthRequest, res: Response) => {
  try {
    const appointment = await prisma.appointment.findUnique({
      where: { id: req.params.id },
      include: { application: true },
    });

    if (!appointment || appointment.application.userId !== req.userId) {
      return res.status(404).json({ error: 'Appointment not found' });
    }

    await prisma.appointment.delete({
      where: { id: req.params.id },
    });

    res.json({ message: 'Appointment cancelled' });
  } catch (error) {
    console.error('Cancel appointment error:', error);
    res.status(500).json({ error: 'Failed to cancel appointment' });
  }
});

router.get('/:id/receipt', async (req: AuthRequest, res: Response) => {
  try {
    const appointment = await prisma.appointment.findUnique({
      where: { id: req.params.id },
      include: {
        application: {
          include: { user: true },
        },
      },
    });

    if (!appointment || appointment.application.userId !== req.userId) {
      return res.status(404).json({ error: 'Appointment not found' });
    }

    const doc = new PDFDocument({ margin: 50 });
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader(
      'Content-Disposition',
      `attachment; filename=appointment-receipt-${appointment.id}.pdf`
    );

    doc.pipe(res);

    doc.fontSize(24).text('Appointment Receipt', { align: 'center' });
    doc.moveDown();

    doc.fontSize(12).text(`Receipt ID: ${appointment.id}`);
    doc.text(`Application ID: ${appointment.applicationId}`);
    doc.text(`Date: ${new Date().toLocaleDateString()}`);
    doc.moveDown();

    doc.fontSize(16).text('Appointment Details');
    doc.fontSize(12);
    doc.text(`Passport Center: ${appointment.center}`);
    doc.text(`Address: ${appointment.centerAddress}`);
    doc.text(`Date: ${appointment.date}`);
    doc.text(`Time Slot: ${appointment.timeSlot}`);
    doc.moveDown();

    doc.fontSize(16).text('Applicant Details');
    doc.fontSize(12);
    doc.text(`Name: ${appointment.application.user.name}`);
    doc.text(`Email: ${appointment.application.user.email}`);

    doc.end();
  } catch (error) {
    console.error('Generate receipt error:', error);
    res.status(500).json({ error: 'Failed to generate receipt' });
  }
});

export default router;
