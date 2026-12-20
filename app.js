
const dns = require('node:dns');
dns.setServers(['8.8.8.8', '1.1.1.1']);

require('dotenv').config();


// Core Module
const path = require('path');
const fs = require('fs');

// External Module
const express = require('express');
const session = require('express-session');
const multer = require('multer');
const { default: mongoose } = require('mongoose');
const MongoDBStore = require('connect-mongodb-session')(session);
const { DB_PATH } = require("./config");


//Local Module
const storeRouter = require("./routes/storeRouter")
const hostRouter = require("./routes/hostRouter")
const authRouter = require("./routes/authRouter")
const rootDir = require("./utils/pathUtil");
const errorsController = require("./controllers/errorsControllers");
const { requireHost } = require("./middleware");


const app = express();

app.set('view engine', 'ejs');
app.set('views', 'views');

// make sure the uploads folder exists
const uploadDir = path.join(rootDir, 'uploads');
fs.mkdirSync(uploadDir, { recursive: true });

const randemString = (length) => {
  const characters = 'qwertyuiopasdfghjklzxcvbnm';
  let result = '';
  for (let i = 0; i < length; i++) {
    result += characters.charAt(Math.floor(Math.random() * characters.length));
  }
  return result;
};

const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, uploadDir),
  filename: (req, file, cb) => {
    // FIX: no spaces / odd characters in stored file names
    const ext = path.extname(file.originalname).toLowerCase().replace(/[^.a-z0-9]/g, '');
    cb(null, Date.now() + '-' + randemString(6) + ext);
  }
});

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
  limits: { fileSize: 5 * 1024 * 1024 } // 5 MB
}    

app.use(express.urlencoded({ extended: true }));
app.use(multer(multerOptions).single('photo'));
app.use(express.static(path.join(rootDir, 'public')));
app.use('/uploads', express.static(path.join(rootDir, 'uploads')));

const store = new MongoDBStore({
  uri: DB_PATH,
  collection: 'sessions'
});


app.use(session({
  secret: "samirairbnbsid",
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
app.use("/host", requireHost, hostRouter); // only logged-in hosts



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

const PORT = process.env.PORT || 3000;

mongoose.connect(DB_PATH).then(() => {
  console.log('Connected to Mongo');

  app.listen(PORT, () => {
    console.log(`Server running on port ${PORT}`);
  });

}).catch(err => {
  console.log('Error while connecting to Mongo: ', err);
});