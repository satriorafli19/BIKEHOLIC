const path = require('node:path');
const express = require('express');
const session = require('express-session');
const flash = require('connect-flash');
const env = require('./config/env');
const routes = require('./routes');
const { loadUser } = require('./middlewares/auth');
const { notFound, errorHandler } = require('./middlewares/error');
const { formatRupiah, formatAngka, dateOnly } = require('./utils/helpers');

const app = express();

app.set('view engine', 'ejs');
app.set('views', path.join(__dirname, 'views'));

app.use(express.static(path.join(__dirname, 'public')));
app.use(express.urlencoded({ extended: true }));
app.use(express.json());
app.use(session({
  secret: env.sessionSecret,
  resave: false,
  saveUninitialized: false,
  cookie: { httpOnly: true, sameSite: 'lax', maxAge: 1000 * 60 * 60 * 8 }
}));
app.use(flash());
app.use(loadUser);

app.use((req, res, next) => {
  res.locals.user = req.user;
  res.locals.can = (kode) => Boolean(req.user && req.permissions.has(kode));
  res.locals.currentPath = req.path;
  res.locals.formatRupiah = formatRupiah;
  res.locals.formatAngka = formatAngka;
  res.locals.today = dateOnly();
  Object.defineProperty(res.locals, 'messages', {
    enumerable: true,
    get: () => ({
      success: req.flash('success'),
      error: req.flash('error'),
      info: req.flash('info')
    })
  });
  next();
});

app.use(routes);
app.use(notFound);
app.use(errorHandler);

module.exports = app;
