const pool = require('../config/database');

class Post {
  static async getAll(limit = 20, offset = 0, userId = null) {
    const result = await pool.query(
      `SELECT p.id, p.user_id AS author_id, u.name AS author_name, u.role AS author_role,
              p.content, p.media_url AS image_url, p.media_type AS post_type,
              p.likes_count AS likes, p.comments_count AS comment_count,
              p.is_verified, p.created_at,
              ${userId ? 'EXISTS(SELECT 1 FROM post_likes pl WHERE pl.post_id = p.id AND pl.user_id = $3) AS "isLiked"' : 'false AS "isLiked"'}
       FROM posts p
       JOIN users u ON u.id = p.user_id
       ORDER BY p.created_at DESC
       LIMIT $1 OFFSET $2`,
      userId ? [limit, offset, userId] : [limit, offset]
    );
    return result.rows.map(r => this._format(r));
  }

  static async findById(id) {
    const result = await pool.query(
      `SELECT p.*, u.name AS author_name, u.role AS author_role
       FROM posts p JOIN users u ON u.id = p.user_id
       WHERE p.id = $1`,
      [id]
    );
    return result.rows[0] ? this._format(result.rows[0]) : null;
  }

  static async create({ author_id, author_role, content_hi, content_en, post_type = 'text', image_url = null }) {
    const content = JSON.stringify({ hi: content_hi || content_en || '', en: content_en || content_hi || '' });
    const result = await pool.query(
      `INSERT INTO posts (user_id, content, media_url, media_type)
       VALUES ($1, $2, $3, $4) RETURNING id, created_at`,
      [author_id, content, image_url, post_type]
    );
    const post = result.rows[0];
    return await this.findById(post.id);
  }

  static async likePost(post_id, user_id) {
    // Try to insert like; if already exists, delete it (toggle)
    const existing = await pool.query(
      'SELECT id FROM post_likes WHERE post_id = $1 AND user_id = $2',
      [post_id, user_id]
    );

    let liked;
    if (existing.rows.length > 0) {
      await pool.query('DELETE FROM post_likes WHERE post_id = $1 AND user_id = $2', [post_id, user_id]);
      await pool.query('UPDATE posts SET likes_count = GREATEST(0, likes_count - 1) WHERE id = $1', [post_id]);
      liked = false;
    } else {
      await pool.query('INSERT INTO post_likes (post_id, user_id) VALUES ($1, $2)', [post_id, user_id]);
      await pool.query('UPDATE posts SET likes_count = likes_count + 1 WHERE id = $1', [post_id]);
      liked = true;
    }

    const row = await pool.query('SELECT likes_count FROM posts WHERE id = $1', [post_id]);
    return { liked, likes: row.rows[0]?.likes_count || 0 };
  }

  static async addComment(post_id, { user_id, content }) {
    const result = await pool.query(
      `INSERT INTO comments (post_id, user_id, content) VALUES ($1, $2, $3) RETURNING *`,
      [post_id, user_id, content]
    );
    await pool.query('UPDATE posts SET comments_count = comments_count + 1 WHERE id = $1', [post_id]);

    const comment = result.rows[0];
    const user = await pool.query('SELECT name, role FROM users WHERE id = $1', [user_id]);
    return {
      id: comment.id,
      user_id: comment.user_id,
      author_name: user.rows[0]?.name || 'Kisan',
      author_role: user.rows[0]?.role || 'farmer',
      content: comment.content,
      created_at: comment.created_at
    };
  }

  static async getComments(post_id) {
    const result = await pool.query(
      `SELECT c.id, c.user_id, u.name AS author_name, u.role AS author_role,
              c.content, c.created_at
       FROM comments c JOIN users u ON u.id = c.user_id
       WHERE c.post_id = $1 ORDER BY c.created_at ASC`,
      [post_id]
    );
    return result.rows;
  }

  static async delete(post_id, user_id) {
    // Check ownership
    const check = await pool.query('SELECT user_id FROM posts WHERE id = $1', [post_id]);
    if (check.rows.length === 0) return false;
    if (check.rows[0].user_id !== user_id) return null; // not owner
    await pool.query('DELETE FROM posts WHERE id = $1', [post_id]);
    return true;
  }

  // Parse stored JSON content into { hi, en }
  static _format(row) {
    let content = { hi: '', en: '' };
    try { content = JSON.parse(row.content || '{}'); } catch (_) { content = { hi: row.content || '', en: row.content || '' }; }
    return {
      id: row.id,
      author_id: row.author_id || row.user_id,
      author_name: row.author_name,
      author_role: row.author_role,
      author_avatar: row.author_role === 'doctor' ? '👨‍⚕️' : '👨‍🌾',
      content_hi: content.hi,
      content_en: content.en,
      post_type: row.post_type || 'text',
      image_url: row.image_url || null,
      likes: parseInt(row.likes) || 0,
      comment_count: parseInt(row.comment_count) || 0,
      shares: 0,
      isLiked: row.isLiked || false,
      is_verified: row.is_verified || false,
      created_at: row.created_at
    };
  }
}

module.exports = Post;
