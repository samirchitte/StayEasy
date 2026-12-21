const Home = require("../models/home");
const { uploadImage, deleteImage } = require("../utils/cloudinary");

const locals = (req, extra) => ({
  isLoggedIn: req.isLoggedIn,
  user: req.session.user,
  ...extra,
});

exports.getAddHome = (req, res) => {
  res.render("host/edit-home", locals(req, {
    pageTitle: "Add your home",
    currentPage: "addHome",
    editing: false,
    error: null,
  }));
};

exports.getEditHome = async (req, res, next) => {
  try {
    const home = await Home.findById(req.params.homeId).catch(() => null);
    if (!home) return res.redirect("/host/host-home-list");
    res.render("host/edit-home", locals(req, {
      home,
      pageTitle: "Edit your home",
      currentPage: "host-homes",
      editing: req.query.editing === "true",
      error: null,
    }));
  } catch (err) { next(err); }
};

exports.getHostHomes = async (req, res, next) => {
  try {
    const registeredHomes = await Home.find().sort({ _id: -1 });
    res.render("host/host-home-list", locals(req, {
      registeredHomes,
      pageTitle: "Your homes",
      currentPage: "host-homes",
    }));
  } catch (err) { next(err); }
};

exports.postAddHome = async (req, res, next) => {
  try {
    const { houseName, price, location, rating, description } = req.body;
    if (!req.file) {
      return res.status(422).render("host/edit-home", locals(req, {
        pageTitle: "Add your home",
        currentPage: "addHome",
        editing: false,
        error: "Please choose a photo (JPG or PNG).",
      }));
    }

        const photoUrl = await uploadImage(req.file.buffer);
    await new Home({
      houseName, price, location, rating, description,
      photo: photoUrl,
    }).save();
    res.redirect("/host/host-home-list");
      } catch (err) { next(err); }
};


exports.postEditHome = async (req, res, next) => {
  try {
    const { id, houseName, price, location, rating, description } = req.body;
    const home = await Home.findById(id);
    if (!home) return res.redirect("/host/host-home-list");

    home.houseName = houseName;
    home.price = price;
    home.location = location;
    home.rating = rating;
    home.description = description;

   if (req.file) {
     await deleteImage(home.photo);
       home.photo = await uploadImage(req.file.buffer);
}
    await home.save();
    res.redirect("/host/host-home-list");
  } catch (err) { next(err); }
};

exports.postDeleteHome = async (req, res, next) => {
  try {
    const home = await Home.findByIdAndDelete(req.params.homeId);
   if (home) await deleteImage(home.photo);
    res.redirect("/host/host-home-list");
  } catch (err) { next(err); }
};
