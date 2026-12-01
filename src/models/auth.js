const { queryOne } = require('../config/database');

function findByUsername(username) {
  return queryOne('SELECT * FROM users WHERE username = ?', [username]);
}

module.exports = { findByUsername };
