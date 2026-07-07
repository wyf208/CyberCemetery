/**
 * 彼念 - JWT 认证中间件
 */

const jwt = require('jsonwebtoken');
const { User } = require('../models');

// JWT 密钥（生产环境应使用环境变量）
const JWT_SECRET = process.env.JWT_SECRET || 'pet-memorial-secret-key-2024';
const JWT_EXPIRES_IN = process.env.JWT_EXPIRES_IN || '7d';

/**
 * 生成 JWT Token
 * @param {Object} user - 用户对象
 * @returns {String} JWT Token
 */
const generateToken = (user) => {
  return jwt.sign(
    {
      userId: user._id.toString(),
      email: user.email,
      username: user.username
    },
    JWT_SECRET,
    { expiresIn: JWT_EXPIRES_IN }
  );
};

/**
 * 验证 JWT Token
 * @param {String} token - JWT Token
 * @returns {Object|null} 解码后的 Token 数据或 null
 */
const verifyToken = (token) => {
  try {
    return jwt.verify(token, JWT_SECRET);
  } catch (error) {
    return null;
  }
};

/**
 * JWT 认证中间件
 * 验证请求头中的 Authorization Token
 */
const authenticate = async (req, res, next) => {
  try {
    // 获取 Authorization 头
    const authHeader = req.headers.authorization;

    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return res.status(401).json({
        success: false,
        error: '未提供认证令牌，请先登录'
      });
    }

    // 提取 token
    const token = authHeader.substring(7);

    // 验证 token
    const decoded = verifyToken(token);

    if (!decoded) {
      return res.status(401).json({
        success: false,
        error: '认证令牌无效或已过期，请重新登录'
      });
    }

    // 查找用户
    const user = await User.findById(decoded.userId).select('-password');

    if (!user) {
      return res.status(401).json({
        success: false,
        error: '用户不存在'
      });
    }

    // 将用户信息附加到请求对象
    req.user = user;
    req.userId = user._id.toString();

    next();
  } catch (error) {
    console.error('认证中间件错误:', error);
    return res.status(500).json({
      success: false,
      error: '认证过程发生错误'
    });
  }
};

/**
 * 可选认证中间件
 * 验证 Token 但不强制要求，用于需要识别用户但不是必须登录的路由
 */
const optionalAuth = async (req, res, next) => {
  try {
    const authHeader = req.headers.authorization;

    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      req.user = null;
      req.userId = null;
      return next();
    }

    const token = authHeader.substring(7);
    const decoded = verifyToken(token);

    if (decoded) {
      const user = await User.findById(decoded.userId).select('-password');
      if (user) {
        req.user = user;
        req.userId = user._id.toString();
      }
    }

    next();
  } catch (error) {
    req.user = null;
    req.userId = null;
    next();
  }
};

module.exports = {
  generateToken,
  verifyToken,
  authenticate,
  optionalAuth,
  JWT_SECRET
};
