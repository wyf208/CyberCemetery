/**
 * 彼念 - MongoDB 数据模型定义
 * 使用 Mongoose 定义用户、宠物、评论、时间线事件等模型
 */

const mongoose = require('mongoose');

// ========== 用户模型 ==========
const userSchema = new mongoose.Schema({
  username: {
    type: String,
    required: [true, '用户名是必填项'],
    unique: true,
    trim: true,
    minlength: [2, '用户名至少2个字符'],
    maxlength: [20, '用户名最多20个字符']
  },
  email: {
    type: String,
    required: [true, '邮箱是必填项'],
    unique: true,
    trim: true,
    lowercase: true,
    match: [/^\S+@\S+\.\S+$/, '请输入有效的邮箱地址']
  },
  password: {
    type: String,
    required: [true, '密码是必填项'],
    minlength: [6, '密码至少6个字符']
  },
  avatar: {
    type: String,  // base64 或 URL
    default: null
  },
  // 管理员标记
  isAdmin: {
    type: Boolean,
    default: false
  },
  // 提醒设置
  reminderSettings: {
    birthday: {
      enabled: { type: Boolean, default: true },
      advanceDays: { type: Number, default: 3 }
    },
    memorial: {
      enabled: { type: Boolean, default: true },
      advanceDays: { type: Number, default: 7 }
    },
    adoption: {
      enabled: { type: Boolean, default: true },
      advanceDays: { type: Number, default: 3 }
    },
    specialAnniversary: {
      enabled: { type: Boolean, default: false },
      advanceDays: { type: Number, default: 0 }
    },
    emailNotification: {
      enabled: { type: Boolean, default: false },
      email: { type: String, default: '' }
    }
  }
}, {
  timestamps: true  // 自动添加 createdAt 和 updatedAt
});

// ========== 时间线事件子文档 ==========
const timelineEventSchema = new mongoose.Schema({
  date: {
    type: Date,
    required: [true, '日期是必填项']
  },
  title: {
    type: String,
    required: [true, '标题是必填项'],
    trim: true,
    maxlength: [100, '标题最多100个字符']
  },
  description: {
    type: String,
    trim: true,
    maxlength: [500, '描述最多500个字符']
  },
  photos: [{
    type: String  // base64 或 URL 数组
  }],
  eventType: {
    type: String,
    enum: ['birth', 'adopt', 'first', 'daily', 'birthday', 'travel', 'sick', 'recovery', 'holiday', 'passing'],
    default: 'daily'
  }
}, {
  timestamps: true
});

// ========== 宠物模型 ==========
const petSchema = new mongoose.Schema({
  ownerId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: [true, '主人ID是必填项'],
    index: true
  },
  name: {
    type: String,
    required: [true, '宠物名字是必填项'],
    trim: true,
    maxlength: [50, '名字最多50个字符']
  },
  type: {
    type: String,
    enum: ['狗狗', '猫咪', '兔子', '仓鼠', '鸟类', '鱼类', '爬行类', '禽类', '猪类', '貂类', '其他'],
    default: '其他'
  },
  breed: {
    type: String,
    trim: true,
    maxlength: [50, '品种最多50个字符']
  },
  birthday: {
    type: Date
  },
  passedDate: {
    type: Date
  },
  story: {
    type: String,
    trim: true,
    maxlength: [2000, '故事最多2000个字符']
  },
  personality: {
    type: String,
    trim: true,
    maxlength: [500, '性格描述最多500个字符']
  },
  isPublic: {
    type: Boolean,
    default: true
  },
  photos: [{
    type: String  // base64 或 URL 数组
  }],
  video: {
    type: String  // base64 或 URL，可选
  },
  flowers: {
    type: Number,
    default: 0
  },
  candles: {
    type: Number,
    default: 0
  },
  // 时间线事件（嵌入式文档数组）
  timelineEvents: [timelineEventSchema]
}, {
  timestamps: true
});

// ========== 评论模型 ==========
const commentSchema = new mongoose.Schema({
  petId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Pet',
    required: [true, '宠物ID是必填项'],
    index: true
  },
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: [true, '用户ID是必填项']
  },
  content: {
    type: String,
    required: [true, '评论内容是必填项'],
    trim: true,
    maxlength: [500, '评论最多500个字符']
  },
  // 软删除标记
  isDeleted: {
    type: Boolean,
    default: false
  },
  // 删除人类型: 'owner' (宠物主人) | 'admin' | 'self' (自己删除)
  deletedBy: {
    type: String,
    enum: ['owner', 'admin', 'self', null],
    default: null
  },
  // 删除时间
  deletedAt: {
    type: Date,
    default: null
  }
}, {
  timestamps: true
});

// ========== 提醒记录模型 ==========
const reminderSchema = new mongoose.Schema({
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
    index: true
  },
  petId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Pet',
    required: true
  },
  petName: {
    type: String,
    required: true
  },
  type: {
    type: String,
    enum: ['birthday', 'memorial', 'adoption', 'hundredDay', 'anniversary'],
    required: true
  },
  triggerDate: {
    type: Date,
    required: true,
    index: true
  },
  relatedDate: {
    type: Date,
    required: true
  },
  title: {
    type: String,
    required: true
  },
  content: {
    type: String,
    required: true
  },
  year: {
    type: Number  // 周年数，如果是周年提醒
  },
  isRead: {
    type: Boolean,
    default: false
  },
  isPushSent: {
    type: Boolean,
    default: false
  },
  isEmailSent: {
    type: Boolean,
    default: false
  }
}, {
  timestamps: true
});

// ========== 互动记录模型 ==========
const interactionSchema = new mongoose.Schema({
  petId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Pet',
    required: true,
    index: true
  },
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    default: null
  },
  // 互动类型: flower-献花, candle-点烛, prayer-祈福, eulogy-悼词, song-献歌
  type: {
    type: String,
    enum: ['flower', 'candle', 'prayer', 'eulogy', 'song'],
    required: true
  },
  // 互动内容（祈福/悼词/献歌时填写）
  content: {
    type: String,
    maxlength: [500, '内容最多500个字符'],
    default: null
  },
  // 情感标签
  emotionTag: {
    type: String,
    enum: ['miss', 'bless', 'gratitude', 'love', 'peace', null],
    default: null
  },
  // 是否匿名
  isAnonymous: {
    type: Boolean,
    default: false
  }
}, {
  timestamps: true
});

// 创建复合索引优化查询
interactionSchema.index({ petId: 1, createdAt: -1 });
interactionSchema.index({ userId: 1, createdAt: -1 });

// 创建复合索引
reminderSchema.index({ userId: 1, triggerDate: -1 });
reminderSchema.index({ userId: 1, isRead: 1 });

// ========== 关注列表模型 ==========
const followingSchema = new mongoose.Schema({
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
    index: true
  },
  targetType: {
    type: String,
    enum: ['User', 'Pet', 'user', 'pet'],
    required: true
  },
  targetId: {
    type: mongoose.Schema.Types.ObjectId,
    required: true,
    refPath: 'targetType'  // 动态引用：targetType=user时ref=User，targetType=pet时ref=Pet
  },
  createdAt: {
    type: Date,
    default: Date.now
  }
});

// 复合索引：确保一个用户不能重复关注同一目标
followingSchema.index({ userId: 1, targetId: 1, targetType: 1 }, { unique: true });

// ========== 彩虹桥信件模型 ==========
const letterSchema = new mongoose.Schema({
  petId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Pet',
    required: true,
    index: true
  },
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    default: null
  },
  content: {
    type: String,
    required: [true, '信件内容是必填项'],
    trim: true,
    maxlength: [2000, '信件内容最多2000个字符']
  },
  // 发信人昵称（可匿名）
  fromName: {
    type: String,
    default: '匿名用户'
  },
  // 是否匿名发布
  isAnonymous: {
    type: Boolean,
    default: false
  }
}, {
  timestamps: true
});

// 复合索引
letterSchema.index({ petId: 1, createdAt: -1 });
letterSchema.index({ userId: 1, createdAt: -1 });

// ========== 浏览足迹模型 ==========
const footprintSchema = new mongoose.Schema({
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
    index: true
  },
  petId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Pet',
    required: true,
    index: true
  },
  viewedAt: {
    type: Date,
    default: Date.now,
    index: true
  },
  interactionType: {
    type: String,
    enum: ['view', 'flower', 'candle', 'comment', 'prayer', 'eulogy', 'song'],
    default: 'view'
  }
}, {
  timestamps: true
});

// 复合索引
footprintSchema.index({ userId: 1, viewedAt: -1 });
footprintSchema.index({ userId: 1, petId: 1 }, { unique: true }); // 每个宠物只保留最新记录

// ========== 添加虚拟 id 字段（兼容前端）==========
userSchema.virtual('id').get(function() {
  return this._id.toString();
});
petSchema.virtual('id').get(function() {
  return this._id.toString();
});
commentSchema.virtual('id').get(function() {
  return this._id.toString();
});
reminderSchema.virtual('id').get(function() {
  return this._id.toString();
});
timelineEventSchema.virtual('id').get(function() {
  return this._id.toString();
});
interactionSchema.virtual('id').get(function() {
  return this._id.toString();
});
letterSchema.virtual('id').get(function() {
  return this._id.toString();
});

// 虚拟字段
followingSchema.virtual('id').get(function() {
  return this._id.toString();
});
footprintSchema.virtual('id').get(function() {
  return this._id.toString();
});

// 配置 toJSON/toObject 输出虚拟字段
userSchema.set('toJSON', { virtuals: true });
userSchema.set('toObject', { virtuals: true });
petSchema.set('toJSON', { virtuals: true });
petSchema.set('toObject', { virtuals: true });
commentSchema.set('toJSON', { virtuals: true });
commentSchema.set('toObject', { virtuals: true });
reminderSchema.set('toJSON', { virtuals: true });
reminderSchema.set('toObject', { virtuals: true });
interactionSchema.set('toJSON', { virtuals: true });
interactionSchema.set('toObject', { virtuals: true });
followingSchema.set('toJSON', { virtuals: true });
followingSchema.set('toObject', { virtuals: true });
footprintSchema.set('toJSON', { virtuals: true });
footprintSchema.set('toObject', { virtuals: true });
letterSchema.set('toJSON', { virtuals: true });
letterSchema.set('toObject', { virtuals: true });

// ========== 导出模型 ==========
const User = mongoose.model('User', userSchema);
const Pet = mongoose.model('Pet', petSchema);
const Comment = mongoose.model('Comment', commentSchema);
const Reminder = mongoose.model('Reminder', reminderSchema);
const Interaction = mongoose.model('Interaction', interactionSchema);
const Following = mongoose.model('Following', followingSchema);
const Footprint = mongoose.model('Footprint', footprintSchema);
const Letter = mongoose.model('Letter', letterSchema);

module.exports = {
  User,
  Pet,
  Comment,
  Reminder,
  Interaction,
  Following,
  Footprint,
  Letter
};
