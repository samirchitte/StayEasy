// Route guards
exports.requireLogin = (req, res, next) => {
  if (req.session.isLoggedIn) return next();
  res.redirect('/login');
};

exports.requireGuest = (req, res, next) => {
  if (!req.session.isLoggedIn) return res.redirect('/login');
  if (req.session.user.userType !== 'guest') return res.redirect('/host/host-home-list');
  next();
};

exports.requireHost = (req, res, next) => {
  if (!req.session.isLoggedIn) return res.redirect('/login');
  if (req.session.user.userType !== 'host') return res.redirect('/');
  next();
};

// Only allow redirects to paths inside this site
exports.safeRedirect = (target, fallback) =>
  typeof target === 'string' && target.startsWith('/') && !target.startsWith('//')
    ? target
    : fallback;
