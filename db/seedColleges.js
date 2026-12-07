const College = require('../models/collegeModel');

const INITIAL_COLLEGES = [
  { id: 'cet', name: 'College of Engineering Trivandrum (CET)', district: 'Thiruvananthapuram', order: 1 },
  { id: 'mec', name: 'Govt. Model Engineering College (MEC)', district: 'Ernakulam', order: 2 },
  { id: 'tkm', name: 'TKM College of Engineering', district: 'Kollam', order: 3 },
  { id: 'gect', name: 'Govt. Engineering College (GEC) Thrissur', district: 'Thrissur', order: 4 },
  { id: 'nitc', name: 'National Institute of Technology (NIT) Calicut', district: 'Kozhikode', order: 5 },
  { id: 'cusat', name: 'CUSAT (Cochin University)', district: 'Ernakulam', order: 6 },
  { id: 'rit', name: 'Rajiv Gandhi Institute of Technology (RIT)', district: 'Kottayam', order: 7 },
  { id: 'gecb', name: 'Govt. Engineering College Barton Hill', district: 'Thiruvananthapuram', order: 8 },
  { id: 'rajagiri', name: 'Rajagiri School of Engineering & Technology (RSET)', district: 'Ernakulam', order: 9 },
  { id: 'scms', name: 'SCMS School of Engineering and Technology', district: 'Ernakulam', order: 10 },
  { id: 'mits', name: 'Muthoot Institute of Technology and Science (MITS)', district: 'Ernakulam', order: 11 },
  { id: 'mar_athanasius', name: 'Mar Athanasius College of Engineering (MACE)', district: 'Kothamangalam', order: 12 },
  { id: 'nss', name: 'NSS College of Engineering', district: 'Palakkad', order: 13 },
  { id: 'calicut_univ', name: 'University of Calicut Campus', district: 'Malappuram', order: 14 },
  { id: 'kerala_univ', name: 'University of Kerala Kariavattom Campus', district: 'Thiruvananthapuram', order: 15 }
];

async function seedInitialColleges() {
  try {
    const count = await College.countDocuments();
    if (count === 0) {
      await College.insertMany(INITIAL_COLLEGES);
      console.log(`🌱 Seeded ${INITIAL_COLLEGES.length} Kerala colleges into MongoDB.`);
    }
  } catch (err) {
    console.error('⚠️ Failed to seed initial colleges:', err.message);
  }
}

module.exports = seedInitialColleges;
