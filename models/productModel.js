const mongoose = require('mongoose');

// Schema for College Marketplace Swap / Sell Items
const productSchema = new mongoose.Schema(
  {
    userId: {
      type: String,
      required: false
    },
    title: {
      type: String,
      required: true,
      trim: true
    },
    price: {
      type: Number,
      default: 0
    },
    originalPrice: {
      type: Number
    },
    isFree: {
      type: Boolean,
      default: false
    },
    isSwap: {
      type: Boolean,
      default: false
    },
    category: {
      type: String,
      required: true
    },
    categoryId: {
      type: String
    },
    college: {
      type: String,
      required: true
    },
    collegeId: {
      type: String
    },
    condition: {
      type: String,
      required: true
    },
    image: {
      type: Array,
      require:true
    },
    description: {
      type: String,
      trim: true
    },
    sellerName: {
      type: String,
      required: true
    },
    sellerPhone: {
      type: String,
      required: true
    },
    sellerEmail: {
      type: String
    },
    meetupLocation: {
      type: String
    },
    status: {
      type: String,
      enum: ['Active', 'Sold'],
      default: 'Active'
    },
    postedTime: {
      type: String,
      default: 'Just now'
    }
  },
  { timestamps: true }
);

const products = mongoose.model('products', productSchema);

module.exports = products;
