const express = require('express');
const router = express.Router();
const { authenticate } = require('../middleware/auth');
const communityController = require('../controllers/communityController');

// Public - get posts feed (auth optional for isLiked flag)
router.get('/posts', (req, res, next) => {
  // Optional auth - try to decode token if present, but don't block
  const authHeader = req.headers.authorization;
  if (authHeader && authHeader.startsWith('Bearer ')) {
    const { verifyToken } = require('../utils/jwt');
    const decoded = verifyToken(authHeader.split(' ')[1]);
    if (decoded) req.user = decoded;
  }
  next();
}, communityController.getPosts);

// Public - get comments for a post
router.get('/posts/:id/comments', communityController.getComments);

// Protected - create post
router.post('/posts', authenticate, communityController.createPost);

// Protected - like/unlike a post
router.post('/posts/:id/like', authenticate, communityController.likePost);

// Protected - add comment
router.post('/posts/:id/comments', authenticate, communityController.addComment);

// Protected - delete own post
router.delete('/posts/:id', authenticate, communityController.deletePost);

module.exports = router;
