require('dotenv').config();
const mongoose = require('mongoose');
const bcrypt = require('bcrypt');
const Hub = require('./models/Hub');
const Customer = require('./models/Customer');

const seedHubs = [
  {
    name: 'Ahmedabad Central Hub',
    city: 'Ahmedabad',
    pincode: '380001',
    isOperational: true,
  },
  {
    name: 'Surat Ring Road Hub',
    city: 'Surat',
    pincode: '395002',
    isOperational: true,
  },
  {
    name: 'Vadodara East Depot',
    city: 'Vadodara',
    pincode: '390001',
    isOperational: false,
  },
  {
    name: 'Rajkot Main Terminal',
    city: 'Rajkot',
    pincode: '360001',
    isOperational: true,
  },
];

async function seed() {
  try {
    await mongoose.connect(process.env.MONGO_URI);
    console.log('Connected to MongoDB for seeding');

    const existingHubs = await Hub.countDocuments();
    if (existingHubs === 0) {
      await Hub.insertMany(seedHubs);
      console.log('Seeded hubs successfully');
    } else {
      console.log(`Hubs collection already has ${existingHubs} documents`);
    }

    const agentEmail = 'agent@swiftparcel.in';
    const existingAgent = await Customer.findOne({ email: agentEmail });
    if (!existingAgent) {
      const hashedPassword = await bcrypt.hash('Agent@123', 10);
      await Customer.create({
        name: 'SwiftParcel Agent',
        email: agentEmail,
        password: hashedPassword,
        phone: '9876543210',
        role: 'agent',
      });
      console.log('Seeded agent account: agent@swiftparcel.in / Agent@123');
    } else {
      console.log('Agent account already exists');
    }

    await mongoose.disconnect();
    console.log('Seeding complete');
  } catch (err) {
    console.error('Seeding error:', err.message);
    process.exit(1);
  }
}

seed();
