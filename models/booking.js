const mongoose = require('mongoose');

const bookingSchema = mongoose.Schema({
  home: { type: mongoose.Schema.Types.ObjectId, 
    ref: 'Home', required: true },

  guest: { type: mongoose.Schema.Types.ObjectId, 
    ref:'User', required: true },

  checkIn: { type: Date, required: true },
  checkOut: { type: Date, required: true },

  guests: { type: Number, required: true, min: 1 },

  nights: { type: Number, required: true },

  totalPrice: { type: Number, required: true },

  status: { type: String, enum: ['confirmed', 'cancelled'], 
    default: 'confirmed' },
    
  createdAt: { type: Date, default: Date.now },
});

module.exports = mongoose.model('Booking', bookingSchema);
