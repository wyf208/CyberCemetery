/**
 * 彼念 - 全局错误处理中间件
 */

// 统一错误响应格式
const errorResponse = (res, statusCode, message, errors = null) => {
  const response = {
    success: false,
    error: message
  };

  if (errors) {
    response.errors = errors;
  }

  return res.status(statusCode).json(response);
};

// 全局错误处理中间件
const errorHandler = (err, req, res, next) => {
  console.error('错误:', err);

  // Mongoose 验证错误
  if (err.name === 'ValidationError') {
    const messages = Object.values(err.errors).map(val => val.message);
    return errorResponse(res, 400, '数据验证失败', messages);
  }

  // Mongoose 重复键错误
  if (err.code === 11000) {
    const field = Object.keys(err.keyValue)[0];
    return errorResponse(res, 400, `${field} 已被使用`);
  }

  // Mongoose CastError（无效的 ObjectId）
  if (err.name === 'CastError') {
    return errorResponse(res, 400, `无效的 ${err.path}: ${err.value}`);
  }

  // JWT 错误
  if (err.name === 'JsonWebTokenError') {
    return errorResponse(res, 401, '无效的认证令牌');
  }

  if (err.name === 'TokenExpiredError') {
    return errorResponse(res, 401, '认证令牌已过期');
  }

  // 默认服务器错误
  return errorResponse(
    res,
    err.statusCode || 500,
    err.message || '服务器内部错误'
  );
};

// 404 处理中间件
const notFound = (req, res) => {
  errorResponse(res, 404, `未找到路由: ${req.originalUrl}`);
};

module.exports = {
  errorHandler,
  notFound,
  errorResponse
};
