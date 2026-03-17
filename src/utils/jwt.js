const jwt = require('jsonwebtoken');

const JWT_SECRET = process.env.JWT_SECRET || 'bhumiputrasathi_secret_key_2024';

const generateToken = (userId, role) => {
  return jwt.sign({ id: userId, role }, JWT_SECRET, {
    expiresIn: '30d'
  });
};

const verifyToken = (token) => {
  try {
    return jwt.verify(token, JWT_SECRET);
  } catch (error) {
    return null;
  }
};

module.exports = { generateToken, verifyToken, JWT_SECRET };
