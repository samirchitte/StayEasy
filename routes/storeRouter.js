// External Module
const express = require("express");
const storeRouter = express.Router();

// Local Module
const storeController = require("../controllers/storeController");
const { requireGuest } = require("../middleware");

// Public
storeRouter.get("/", storeController.getIndex);
storeRouter.get("/homes", storeController.getHomes);
storeRouter.get("/homes/:homeId", storeController.getHomeDetails);

// Guests only
storeRouter.get("/favourites", requireGuest, storeController.getFavouriteList);
storeRouter.post("/favourites", requireGuest, storeController.postAddToFavourite);
storeRouter.post("/favourites/delete/:homeId", requireGuest, storeController.postRemoveFromFavourite);

storeRouter.get("/bookings", requireGuest, storeController.getBookings);
storeRouter.post("/bookings", requireGuest, storeController.postBooking);
storeRouter.post("/bookings/cancel/:bookingId", requireGuest, storeController.postCancelBooking);

module.exports = storeRouter;
