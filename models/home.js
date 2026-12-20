const mongoose = require('mongoose');

const homeSchema = mongoose.Schema({
  houseName: { type: String,
     required: true },
     
  price: { type: Number, 
    required: true },

  location: { type: String,
     required: true },

  rating: { type: Number, 
    required: true },

  photo: String,

  description: String,
});


homeSchema.virtual('photoUrl').get(function () {
  if (!this.photo) return null;
  const fileName = this.photo.replace(/\\/g, '/').split('/').pop();
  return '/uploads/' + encodeURIComponent(fileName);
});


homeSchema.pre('findOneAndDelete', async function () {
  const homeId = this.getQuery()._id;
  await mongoose.model('User').updateMany(
    { favourites: homeId },
    { $pull: { favourites: homeId } }
  );
  await mongoose.model('Booking').deleteMany({ home: homeId });
});

module.exports = mongoose.model('Home', homeSchema);
