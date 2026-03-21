import { Router, Request, Response } from 'express';
import { prisma } from '../index';
import { authMiddleware } from '../middleware/auth';

const router = Router();

router.use(authMiddleware);

const defaultCenters = [
  {
    id: 'c1',
    name: 'Central Passport Office - Mumbai',
    address: '4th Floor, Sahitya Sahakar Bhavan, Behind Congress House',
    city: 'Mumbai',
    state: 'Maharashtra',
    pincode: '400001',
  },
  {
    id: 'c2',
    name: 'Regional Passport Office - Delhi',
    address: 'Plot No. 9, Sector F-6,喜马拉雅 Marg',
    city: 'New Delhi',
    state: 'Delhi',
    pincode: '110001',
  },
  {
    id: 'c3',
    name: 'Passport Seva Kendra - Bangalore',
    address: 'No. 66/1, 3rd Floor, Karur Vysya Bank Building',
    city: 'Bangalore',
    state: 'Karnataka',
    pincode: '560001',
  },
  {
    id: 'c4',
    name: 'Passport Office - Chennai',
    address: 'No. 10/6, 2nd Floor, Gemini Pass, T. Nagar',
    city: 'Chennai',
    state: 'Tamil Nadu',
    pincode: '600006',
  },
  {
    id: 'c5',
    name: 'Regional Passport Office - Kolkata',
    address: '8, Shakespeare Sarani, 3rd Floor',
    city: 'Kolkata',
    state: 'West Bengal',
    pincode: '700071',
  },
  {
    id: 'c6',
    name: 'Passport Seva Kendra - Hyderabad',
    address: '102, Mind Space IT Park, Madhapur',
    city: 'Hyderabad',
    state: 'Telangana',
    pincode: '500081',
  },
];

router.get('/', async (_req: Request, res: Response) => {
  try {
    let centers = await prisma.passportCenter.findMany();

    if (centers.length === 0) {
      for (const center of defaultCenters) {
        await prisma.passportCenter.create({ data: center });
      }
      centers = await prisma.passportCenter.findMany();
    }

    res.json({ centers });
  } catch (error) {
    console.error('Get centers error:', error);
    res.status(500).json({ error: 'Failed to get centers' });
  }
});

export default router;
