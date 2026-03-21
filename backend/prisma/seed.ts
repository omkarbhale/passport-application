import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

async function main() {
  console.log('Seeding database...');

  const hashedPassword = await bcrypt.hash('HireMe@2025!', 10);

  const demoUser = await prisma.user.upsert({
    where: { email: 'hire-me@anshumat.org' },
    update: {
      password: hashedPassword,
      name: 'Demo User',
      dob: '1995-06-15',
      city: 'Mumbai',
      phone: '+91 9876543210',
      isOnboarded: true,
    },
    create: {
      email: 'hire-me@anshumat.org',
      password: hashedPassword,
      name: 'Demo User',
      dob: '1995-06-15',
      city: 'Mumbai',
      phone: '+91 9876543210',
      isOnboarded: true,
    },
  });

  console.log('Demo user created/updated:', demoUser.email);

  const defaultCenters = [
    { name: 'Central Passport Office - Mumbai', address: '4th Floor, Sahitya Sahakar Bhavan, Behind Congress House', city: 'Mumbai', state: 'Maharashtra', pincode: '400001' },
    { name: 'Regional Passport Office - Delhi', address: 'Plot No. 9, Sector F-6,喜马拉雅 Marg', city: 'New Delhi', state: 'Delhi', pincode: '110001' },
    { name: 'Passport Seva Kendra - Bangalore', address: 'No. 66/1, 3rd Floor, Karur Vysya Bank Building', city: 'Bangalore', state: 'Karnataka', pincode: '560001' },
    { name: 'Passport Office - Chennai', address: 'No. 10/6, 2nd Floor, Gemini Pass, T. Nagar', city: 'Chennai', state: 'Tamil Nadu', pincode: '600006' },
    { name: 'Regional Passport Office - Kolkata', address: '8, Shakespeare Sarani, 3rd Floor', city: 'Kolkata', state: 'West Bengal', pincode: '700071' },
    { name: 'Passport Seva Kendra - Hyderabad', address: '102, Mind Space IT Park, Madhapur', city: 'Hyderabad', state: 'Telangana', pincode: '500081' },
  ];

  for (const center of defaultCenters) {
    await prisma.passportCenter.upsert({
      where: { id: center.name.split(' - ')[0].toLowerCase().replace(/\s+/g, '-') },
      update: center,
      create: { id: center.name.split(' - ')[0].toLowerCase().replace(/\s+/g, '-'), ...center },
    });
  }

  console.log('Seeding completed!');
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
