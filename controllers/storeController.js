const Home = require("../models/home");
const User = require("../models/user");
const Booking = require("../models/booking");
const { safeRedirect } = require("../middleware");

const DAY = 24 * 60 * 60 * 1000;

// ids of the homes the logged-in guest has favourited (for the heart icons)
const getFavouriteIds = async (req) => {
  if (!req.session.user || req.session.user.userType !== "guest") return [];
  const user = await User.findById(req.session.user._id).select("favourites");
  return user ? user.favourites.map((id) => id.toString()) : [];
};

const baseLocals = (req, extra) => ({
  isLoggedIn: req.isLoggedIn,
  user: req.session.user,
  ...extra,
});

exports.getIndex = async (req, res, next) => {
  try {
    const registeredHomes = await Home.find().sort({ _id: -1 });
    const favouriteIds = await getFavouriteIds(req);
    res.render("store/index", baseLocals(req, {
      registeredHomes, favouriteIds,
      pageTitle: "StayEasy | Find your next stay",
      currentPage: "index",
    }));
  } catch (err) { next(err); }
};

exports.getHomes = async (req, res, next) => {
  try {
    const registeredHomes = await Home.find().sort({ _id: -1 });
    const favouriteIds = await getFavouriteIds(req);
    res.render("store/home-list", baseLocals(req, {
      registeredHomes, favouriteIds,
      pageTitle: "All homes",
      currentPage: "Home",
    }));
  } catch (err) { next(err); }
};

exports.getHomeDetails = async (req, res, next) => {
  try {
    const home = await Home.findById(req.params.homeId).catch(() => null);
    if (!home) return res.redirect("/homes");
    const favouriteIds = await getFavouriteIds(req);
    res.render("store/home-detail", baseLocals(req, {
      home, favouriteIds,
      pageTitle: home.houseName,
      currentPage: "Home",
      error: null,
      oldInput: { checkIn: "", checkOut: "", guests: 1 },
    }));
  } catch (err) { next(err); }
};

/* ---------------- Favourites ---------------- */

exports.getFavouriteList = async (req, res, next) => {
  try {
    const user = await User.findById(req.session.user._id).populate("favourites");
    res.render("store/favourite-list", baseLocals(req, {
      favouriteHomes: user.favourites.filter(Boolean),
      favouriteIds: user.favourites.filter(Boolean).map((h) => h._id.toString()),
      pageTitle: "My favourites",
      currentPage: "favourites",
    }));
  } catch (err) { next(err); }
};

exports.postAddToFavourite = async (req, res, next) => {
  try {
    const homeId = req.body.id;
    const user = await User.findById(req.session.user._id);
    if (!user.favourites.some((f) => f.toString() === homeId)) {
      user.favourites.push(homeId);
      await user.save();
    }
    res.redirect(safeRedirect(req.body.redirectTo, "/favourites"));
  } catch (err) { next(err); }
};

exports.postRemoveFromFavourite = async (req, res, next) => {
  try {
    const homeId = req.params.homeId;
    const user = await User.findById(req.session.user._id);
    user.favourites = user.favourites.filter((f) => f.toString() !== homeId);
    await user.save();
    res.redirect(safeRedirect(req.body.redirectTo, "/favourites"));
  } catch (err) { next(err); }
};

/* ---------------- Bookings (new) ---------------- */

exports.getBookings = async (req, res, next) => {
  try {
    const bookings = await Booking.find({ guest: req.session.user._id })
      .populate("home")
      .sort({ checkIn: -1 });
    res.render("store/bookings", baseLocals(req, {
      bookings: bookings.filter((b) => b.home), // skip bookings whose home was removed
      pageTitle: "My bookings",
      currentPage: "bookings",
      justBooked: req.query.booked === "1",
    }));
  } catch (err) { next(err); }
};

exports.postBooking = async (req, res, next) => {
  try {
    const { homeId, checkIn, checkOut } = req.body;
    const guests = parseInt(req.body.guests, 10);
    const home = await Home.findById(homeId).catch(() => null);
    if (!home) return res.redirect("/homes");

    const fail = async (message) => {
      const favouriteIds = await getFavouriteIds(req);
      return res.status(422).render("store/home-detail", baseLocals(req, {
        home, favouriteIds,
        pageTitle: home.houseName,
        currentPage: "Home",
        error: message,
        oldInput: { checkIn, checkOut, guests: guests || 1 },
      }));
    };

    // Bookings open from 1 Dec 2026, and never in the past (server's local date)
    const BOOKING_START = "2026-12-01";
    const pad = (n) => String(n).padStart(2, "0");
    const now = new Date();
    const todayStr = `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
    const minStr = todayStr > BOOKING_START ? todayStr : BOOKING_START;
    const validFormat = (d) => /^\d{4}-\d{2}-\d{2}$/.test(d || "");

    if (!validFormat(checkIn) || !validFormat(checkOut)) return fail("Please choose both check-in and check-out dates.");
    if (checkIn < minStr) return fail("Check-in must be on or after " + minStr + ". Past dates cannot be booked.");

    const inDate = new Date(checkIn + "T00:00:00Z");
    const outDate = new Date(checkOut + "T00:00:00Z");
    if (isNaN(inDate) || isNaN(outDate)) return fail("Please choose valid dates.");

    const nights = Math.round((outDate - inDate) / DAY);
    if (nights < 1) return fail("Check-out must be at least one day after check-in.");
    if (nights > 30) return fail("You can book a maximum of 30 nights at a time.");
    if (!guests || guests < 1 || guests > 8) return fail("Guests must be between 1 and 8.");

    // Is the home already booked for any of these nights?
    const clash = await Booking.findOne({
      home: home._id,
      status: "confirmed",
      checkIn: { $lt: outDate },
      checkOut: { $gt: inDate },
    });
    if (clash) return fail("Sorry, this home is already booked for some of those dates. Please try other dates.");

    await Booking.create({
      home: home._id,
      guest: req.session.user._id,
      checkIn: inDate,
      checkOut: outDate,
      guests,
      nights,
      totalPrice: nights * home.price,
    });
    res.redirect("/bookings?booked=1");
  } catch (err) { next(err); }
};

exports.postCancelBooking = async (req, res, next) => {
  try {
    await Booking.updateOne(
      { _id: req.params.bookingId, guest: req.session.user._id },
      { status: "cancelled" }
    );
    res.redirect("/bookings");
  } catch (err) { next(err); }
};
