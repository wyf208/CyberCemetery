/**
 * 彼念 - 输入验证工具函数
 */

const { body, validationResult } = require('express-validator');

// 处理验证结果
const handleValidationErrors = (req, res, next) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({
      success: false,
      error: '输入数据验证失败',
      errors: errors.array().map(err => ({
        field: err.path,
        message: err.msg
      }))
    });
  }
  next();
};

// 用户注册验证规则
const registerValidation = [
  body('username')
    .trim()
    .isLength({ min: 2, max: 20 })
    .withMessage('用户名长度为2-20个字符')
    .matches(/^[\u4e00-\u9fa5a-zA-Z0-9_]+$/)
    .withMessage('用户名只能包含中文、字母、数字和下划线'),
  body('email')
    .trim()
    .isEmail()
    .withMessage('请输入有效的邮箱地址')
    .normalizeEmail(),
  body('password')
    .isLength({ min: 6 })
    .withMessage('密码至少6个字符'),
  handleValidationErrors
];

// 用户登录验证规则
const loginValidation = [
  body('email')
    .trim()
    .isEmail()
    .withMessage('请输入有效的邮箱地址'),
  body('password')
    .notEmpty()
    .withMessage('请输入密码'),
  handleValidationErrors
];

// 创建宠物验证规则
const createPetValidation = [
  body('name')
    .trim()
    .notEmpty()
    .withMessage('宠物名字是必填项')
    .isLength({ max: 50 })
    .withMessage('名字最多50个字符'),
  body('type')
    .optional()
    .isIn(['狗狗', '猫咪', '兔子', '仓鼠', '鸟类', '其他'])
    .withMessage('无效的宠物类型'),
  body('story')
    .optional()
    .isLength({ max: 2000 })
    .withMessage('故事最多2000个字符'),
  body('personality')
    .optional()
    .isLength({ max: 500 })
    .withMessage('性格描述最多500个字符'),
  handleValidationErrors
];

// 添加评论验证规则
const commentValidation = [
  body('content')
    .trim()
    .notEmpty()
    .withMessage('评论内容不能为空')
    .isLength({ max: 500 })
    .withMessage('评论最多500个字符'),
  handleValidationErrors
];

// 时间线事件验证规则
const timelineEventValidation = [
  body('date')
    .notEmpty()
    .withMessage('日期是必填项')
    .isISO8601()
    .withMessage('无效的日期格式'),
  body('title')
    .trim()
    .notEmpty()
    .withMessage('标题是必填项')
    .isLength({ max: 100 })
    .withMessage('标题最多100个字符'),
  body('description')
    .optional()
    .isLength({ max: 500 })
    .withMessage('描述最多500个字符'),
  body('eventType')
    .optional()
    .isIn(['birth', 'adopt', 'first', 'daily', 'birthday', 'travel', 'sick', 'recovery', 'holiday', 'passing'])
    .withMessage('无效的事件类型'),
  handleValidationErrors
];

module.exports = {
  registerValidation,
  loginValidation,
  createPetValidation,
  commentValidation,
  timelineEventValidation,
  handleValidationErrors
};
