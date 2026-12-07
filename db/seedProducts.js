const products = require('../models/productModel');

const INITIAL_PRODUCTS = [
  {
    title: 'Omega Mini Drafter with Canvas Bag + Clips',
    price: 380,
    isFree: false,
    isSwap: false,
    category: 'Mini Drafter & Drawing Boards',
    categoryId: 'drawing-tools',
    college: 'Govt. Model Engineering College (MEC)',
    collegeId: 'mec',
    condition: 'Like New / Barely Used',
    image: 'https://images.unsplash.com/photo-1581291518857-4e27b48ff24e?auto=format&fit=crop&w=600&q=80',
    description: 'Barely used Omega Mini Drafter with canvas carrying bag and 4 drawing board clips. Perfect for S1/S2 Engineering Graphics.',
    sellerName: 'Arjun K.',
    sellerPhone: '9847123456',
    meetupLocation: 'MEC Main Canteen',
    status: 'Active',
    postedTime: '1 hr ago'
  },
  {
    title: 'Casio fx-991EX ClassWiz Scientific Calculator',
    price: 650,
    isFree: false,
    isSwap: false,
    category: 'Scientific Calculators (fx-991EX/CW)',
    categoryId: 'calculators',
    college: 'College of Engineering Trivandrum (CET)',
    collegeId: 'cet',
    condition: 'Gently Used',
    image: 'https://images.unsplash.com/photo-1594980596870-8aa52a78d8cd?auto=format&fit=crop&w=600&q=80',
    description: 'Original Casio fx-991EX ClassWiz with slide-on hard case. All buttons crisp, solar + battery working 100%.',
    sellerName: 'Sneha Nair',
    sellerPhone: '9447123456',
    meetupLocation: 'CET Central Library Steps',
    status: 'Active',
    postedTime: '3 hrs ago'
  },
  {
    title: 'KTU S3 Computer Science Core Subjects Bundle (4 Books)',
    price: 0,
    isFree: false,
    isSwap: true,
    category: 'KTU Textbooks & Notes',
    categoryId: 'books',
    college: 'TKM College of Engineering',
    collegeId: 'tkm',
    condition: 'Used (Good Condition)',
    image: 'https://images.unsplash.com/photo-1497633762265-9d179a990aa6?auto=format&fit=crop&w=600&q=80',
    description: 'Data Structures, Discrete Maths, Logic System Design, and OOP in Java. Open to swapping for S5 CS textbooks.',
    sellerName: 'Fahad M.',
    sellerPhone: '9895123456',
    meetupLocation: 'TKM Main Porch',
    status: 'Active',
    postedTime: 'Yesterday'
  },
  {
    title: 'White Lab Apron (Size L) + Chemistry Safety Goggles',
    price: 150,
    isFree: false,
    isSwap: false,
    category: 'Lab Aprons & Uniforms',
    categoryId: 'lab-uniform',
    college: 'Govt. Engineering College (GEC) Thrissur',
    collegeId: 'gect',
    condition: 'Like New / Barely Used',
    image: 'https://images.unsplash.com/photo-1584036561566-baf8f5f1b144?auto=format&fit=crop&w=600&q=80',
    description: 'Clean thick cotton lab coat (Size L) + clear safety goggles used for 1 semester.',
    sellerName: 'Ananya P.',
    sellerPhone: '9744123456',
    meetupLocation: 'GEC Thrissur Chemistry Block',
    status: 'Active',
    postedTime: '2 days ago'
  },
  {
    title: 'Hero Sprint 21-Speed Bicycle (Hostel Commute)',
    price: 2400,
    isFree: false,
    isSwap: false,
    category: 'Bicycles & Helmets',
    categoryId: 'bicycles',
    college: 'CUSAT (Cochin University)',
    collegeId: 'cusat',
    condition: 'Used (Good Condition)',
    image: 'https://images.unsplash.com/photo-1485965120184-e220f721d03e?auto=format&fit=crop&w=600&q=80',
    description: 'Smooth Shimano 21-speed gears, recently serviced brakes and tyres. Great for Sahara Hostel to SOE commute.',
    sellerName: 'Vishnu Das',
    sellerPhone: '9633123456',
    meetupLocation: 'CUSAT SOE Gate',
    status: 'Active',
    postedTime: 'Just now'
  },
  {
    title: 'Electric Kettle 1.5L + Study Desk Lamp',
    price: 499,
    isFree: false,
    isSwap: false,
    category: 'Hostel & Room Essentials (Kettle, Fan, Lamp)',
    categoryId: 'hostel',
    college: 'National Institute of Technology (NIT) Calicut',
    collegeId: 'nitc',
    condition: 'Like New / Barely Used',
    image: 'https://images.unsplash.com/photo-1544716278-ca5e3f4abd8c?auto=format&fit=crop&w=600&q=80',
    description: 'Prestige 1.5L stainless steel kettle + rechargeable LED study lamp. Moving out of hostel.',
    sellerName: 'Devika R.',
    sellerPhone: '9562123456',
    meetupLocation: 'NITC Mega Hostel Gate',
    status: 'Active',
    postedTime: '4 hrs ago'
  },
  {
    title: 'Complete KTU Engineering Mechanics Solved Papers (2019 Scheme)',
    price: 0,
    isFree: true,
    isSwap: false,
    category: 'KTU Textbooks & Notes',
    categoryId: 'books',
    college: 'Govt. Model Engineering College (MEC)',
    collegeId: 'mec',
    condition: 'Used (Good Condition)',
    image: 'https://images.unsplash.com/photo-1457369804613-52c61a468e7d?auto=format&fit=crop&w=600&q=80',
    description: 'Free giveaway for juniors! Includes spiral-bound solved university question papers and handwritten notes.',
    sellerName: 'Gautam V.',
    sellerPhone: '9846123456',
    meetupLocation: 'MEC Library Lobby',
    status: 'Active',
    postedTime: '5 hrs ago'
  },
  {
    title: 'Arduino Uno Starter Kit + Sensors & Breadboard',
    price: 850,
    isFree: false,
    isSwap: false,
    category: 'Arduino, Sensors & Gadgets',
    categoryId: 'electronics',
    college: 'Rajagiri School of Engineering (RSET)',
    collegeId: 'rajagiri',
    condition: 'Like New / Barely Used',
    image: 'https://images.unsplash.com/photo-1553406830-ef2513450d76?auto=format&fit=crop&w=600&q=80',
    description: 'Arduino Uno R3, ultrasonic sensor, DHT11, jumper wires, breadboard, and USB cable in organizer box.',
    sellerName: 'Joel Thomas',
    sellerPhone: '9847987654',
    meetupLocation: 'RSET Main Cafeteria',
    status: 'Active',
    postedTime: '1 day ago'
  }
];

async function seedInitialProducts() {
  try {
    const count = await products.countDocuments();
    if (count === 0) {
      await products.insertMany(INITIAL_PRODUCTS);
      console.log(`🌱 Seeded ${INITIAL_PRODUCTS.length} initial campus listings into MongoDB.`);
    }
  } catch (err) {
    console.error('⚠️ Failed to seed initial products:', err.message);
  }
}

module.exports = seedInitialProducts;
