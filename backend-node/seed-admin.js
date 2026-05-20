// backend-node/seed-admin.js
// Run once: node seed-admin.js
// Delete this file after running it.

require('dotenv').config();
const mongoose = require('mongoose');
const { User } = require('./models/schemas');

async function seedAdmin() {
  await mongoose.connect(process.env.MONGO_URI);
  console.log('✅ Connected to MongoDB');

  const email    = 'admin@talentbridge.in';
  const password = 'Admin@1234';          // change this if you want

  // Remove any existing admin so we can recreate cleanly
  await User.deleteOne({ email });

  // Pass the PLAIN password — the UserSchema pre('save') hook
  // will bcrypt-hash it automatically before storing.
  // Do NOT call bcrypt.hash() here — that would double-hash it.
  const admin = await User.create({
    email,
    password,                             // plain text — hook hashes it
    role: 'admin',
    firstName: 'Admin',
    lastName: 'TalentBridge',
    onboardingComplete: true,
    isActive: true,
  });

  console.log('✅ Admin created!');
  console.log('   Email:   ', email);
  console.log('   Password:', password);
  console.log('   User ID: ', admin._id);
  console.log('\n👉 Login at http://localhost:3000/login');
  console.log('⚠️  Delete this file after logging in.\n');

  await mongoose.disconnect();
  process.exit(0);
}

seedAdmin().catch(err => {
  console.error('❌ Seed failed:', err.message);
  process.exit(1);
});