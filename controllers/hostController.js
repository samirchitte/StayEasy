const path = require("path");
const fs = require("fs");
const Home = require("../models/home");
const rootDir = require("../utils/pathUtil");

const locals = (req, extra) => ({
  isLoggedIn: req.isLoggedIn,
  user: req.session.user,
  ...extra,
});

// delete an uploaded image safely (works for old "uploads\\x.png" values too)
const removePhoto = (photo) => {
  if (!photo) return;
  const fileName = photo.replace(/\\/g, "/").split("/").pop();
  fs.unlink(path.join(rootDir, "uploads", fileName), (err) => {
    if (err) console.log("Could not delete image:", err.message);
  });
};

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
    // FIX: store a clean web path, not req.file.path ("uploads\\file.png" on Windows)
    await new Home({
      houseName, price, location, rating, description,
      photo: "/uploads/" + req.file.filename,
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
      removePhoto(home.photo);
      home.photo = "/uploads/" + req.file.filename;
    }
    await home.save();
    res.redirect("/host/host-home-list");
  } catch (err) { next(err); }
};

exports.postDeleteHome = async (req, res, next) => {
  try {
    const home = await Home.findByIdAndDelete(req.params.homeId);
    if (home) removePhoto(home.photo);
    res.redirect("/host/host-home-list");
  } catch (err) { next(err); }
};
