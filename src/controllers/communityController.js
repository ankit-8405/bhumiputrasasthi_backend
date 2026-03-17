const Post = require('../models/Post');

exports.getPosts = async (req, res) => {
  try {
    const limit  = parseInt(req.query.limit)  || 20;
    const offset = parseInt(req.query.offset) || 0;
    const userId = req.user?.id || null;

    const posts = await Post.getAll(limit, offset, userId);
    res.json({ success: true, posts, count: posts.length });
  } catch (error) {
    console.error('Get Posts Error:', error);
    res.status(500).json({ success: false, message: 'Failed to fetch posts' });
  }
};

exports.createPost = async (req, res) => {
  try {
    const { content_hi, content_en, post_type, image_url } = req.body;
    const user_id = req.user.id;

    if (!content_hi && !content_en) {
      return res.status(400).json({ success: false, message: 'Post content is required' });
    }

    const post = await Post.create({
      author_id: user_id,
      author_role: req.user.role,
      content_hi,
      content_en,
      post_type: post_type || 'text',
      image_url: image_url || null
    });

    res.status(201).json({ success: true, message: 'Post created', post });
  } catch (error) {
    console.error('Create Post Error:', error);
    res.status(500).json({ success: false, message: 'Failed to create post' });
  }
};

exports.likePost = async (req, res) => {
  try {
    const result = await Post.likePost(parseInt(req.params.id), req.user.id);
    if (!result) return res.status(404).json({ success: false, message: 'Post not found' });
    res.json({ success: true, ...result });
  } catch (error) {
    console.error('Like Post Error:', error);
    res.status(500).json({ success: false, message: 'Failed to like post' });
  }
};

exports.addComment = async (req, res) => {
  try {
    const { content } = req.body;
    if (!content) return res.status(400).json({ success: false, message: 'Comment content is required' });

    const comment = await Post.addComment(parseInt(req.params.id), {
      user_id: req.user.id,
      content
    });

    if (!comment) return res.status(404).json({ success: false, message: 'Post not found' });
    res.status(201).json({ success: true, comment });
  } catch (error) {
    console.error('Add Comment Error:', error);
    res.status(500).json({ success: false, message: 'Failed to add comment' });
  }
};

exports.getComments = async (req, res) => {
  try {
    const comments = await Post.getComments(parseInt(req.params.id));
    res.json({ success: true, comments, count: comments.length });
  } catch (error) {
    console.error('Get Comments Error:', error);
    res.status(500).json({ success: false, message: 'Failed to fetch comments' });
  }
};

exports.deletePost = async (req, res) => {
  try {
    const result = await Post.delete(parseInt(req.params.id), req.user.id);
    if (result === null) return res.status(403).json({ success: false, message: 'Not authorized to delete this post' });
    if (result === false) return res.status(404).json({ success: false, message: 'Post not found' });
    res.json({ success: true, message: 'Post deleted' });
  } catch (error) {
    console.error('Delete Post Error:', error);
    res.status(500).json({ success: false, message: 'Failed to delete post' });
  }
};
