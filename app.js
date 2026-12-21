
const dns = require('node:dns');
dns.setServers(['8.8.8.8', '1.1.1.1']);

require('dotenv').config();


const path = require('path');
const fs = require('fs');


const express = require('express');
const session = require('express-session');
const multer = require('multer');
const { default: mongoose } = require('mongoose');
const MongoDBStore = require('connect-mongodb-session')(session);
const { DB_PATH } = require("./config");


const storeRouter = require("./routes/storeRouter")
const hostRouter = require("./routes/hostRouter")
const authRouter = require("./routes/authRouter")
const rootDir = require("./utils/pathUtil");
const errorsController = require("./controllers/errorsControllers");
const { requireHost } = require("./middleware");


const app = express();

app.set('view engine', 'ejs');
app.set('views', 'views');


const storage = multer.memoryStorage();

    const fileFilter = (req, file, cb) => {
  if (
    file.mimetype === 'image/png' ||
    file.mimetype === 'image/jpg' ||
    file.mimetype === 'image/jpeg'
  ) {
    cb(null, true);
  } else {
    cb(null, false);
  }
};


const multerOptions = {
  storage, fileFilter,
  limits: { fileSize: 5 * 1024 * 1024 } 
}    

app.use(express.urlencoded({ extended: true }));
app.use(multer(multerOptions).single('photo'));
app.use(express.static(path.join(rootDir, 'public')));


const store = new MongoDBStore({
  uri: DB_PATH,
  collection: 'sessions'
});


app.use(session({
 secret: process.env.SESSION_SECRET,
  resave: false,
  saveUninitialized: false,
  store
}));

// app.use((req, res, next) => {
//   console.log("MIDDLEWARE RUNNING");
//   console.log("Session:", req.session);
//   console.log("Login:", req.session.isLoggedIn);
//   console.log("User:", req.session.user?.userType);

//   req.isLoggedIn = req.session.isLoggedIn;
//   res.locals.isLoggedIn = req.isLoggedIn;
//   res.locals.user = req.session.user || null;

//   next();
// });

app.use((req, res, next) => {
  req.isLoggedIn = req.session.isLoggedIn
  next();
})

app.use(authRouter)
app.use(storeRouter);
app.use("/host", requireHost, hostRouter); 



app.use(errorsController.pageNotFound);


app.use((err, req, res, next) => {
  console.log(err);
  res.status(500).render("404", {
    pageTitle: "Something went wrong",
    currentPage: "404",
    isLoggedIn: req.session && req.session.isLoggedIn,
    user: req.session && req.session.user,
    heading: "Something went wrong",
    message: err.code === "limit file size" ? "That image is too large (max 5 MB)." : "Please try again in a moment.",
  });
});

const PORT = process.env.PORT || 10000;

mongoose.connect(DB_PATH)
  .then(() => {
    console.log('Connected to MongoDB');

    app.listen(PORT, '0.0.0.0', () => {
      console.log(`Server running on port ${PORT}`);
    });
  })
  .catch(err => {
    console.log('MongoDB connection error:', err);
  });