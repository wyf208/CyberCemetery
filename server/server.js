/**
 * 彼念 - 宠物纪念平台后端服务 (MongoDB + JWT 版本)
 * @version 2.0.0
 */

require('dotenv').config();
const express = require('express');
const cors = require('cors');
const path = require('path');
const fs = require('fs');
const bcrypt = require('bcryptjs');
const mongoose = require('mongoose');
const multer = require('multer');

// 创建上传目录
const uploadsDir = path.join(__dirname, '../public/uploads');
if (!fs.existsSync(uploadsDir)) {
  fs.mkdirSync(uploadsDir, { recursive: true });
}
const petsUploadsDir = path.join(uploadsDir, 'pets');
if (!fs.existsSync(petsUploadsDir)) {
  fs.mkdirSync(petsUploadsDir, { recursive: true });
}
const avatarsUploadsDir = path.join(uploadsDir, 'avatars');
if (!fs.existsSync(avatarsUploadsDir)) {
  fs.mkdirSync(avatarsUploadsDir, { recursive: true });
}

// Multer配置 - 宠物照片存储
const petsStorage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, petsUploadsDir),
  filename: (req, file, cb) => {
    const ext = path.extname(file.originalname);
    const uniqueName = `${Date.now()}-${Math.random().toString(36).substr(2, 9)}${ext}`;
    cb(null, uniqueName);
  }
});
const uploadPets = multer({ storage: petsStorage, limits: { fileSize: 10 * 1024 * 1024 } }); // 10MB限制

// Multer配置 - 用户头像存储
const avatarsStorage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, avatarsUploadsDir),
  filename: (req, file, cb) => {
    const ext = path.extname(file.originalname);
    const uniqueName = `${Date.now()}-${Math.random().toString(36).substr(2, 9)}${ext}`;
    cb(null, uniqueName);
  }
});
const uploadAvatar = multer({ storage: avatarsStorage, limits: { fileSize: 5 * 1024 * 1024 } }); // 5MB限制

const { connectDB } = require('./config/database');
const { User, Pet, Comment, Reminder, Interaction, Following, Footprint, Letter } = require('./models');
const { generateToken, authenticate, optionalAuth } = require('./middleware/auth');
const { errorHandler, notFound } = require('./middleware/errorHandler');
const reminderService = require('./services/reminderService');
const {
  registerValidation,
  loginValidation,
  createPetValidation,
  commentValidation,
  timelineEventValidation
} = require('./utils/validators');

const app = express();
const PORT = process.env.PORT || 3000;

// 中间件
app.use(cors());
app.use(express.json({ limit: '50mb' }));  // 支持大文件上传
app.use(express.static(path.join(__dirname, '../public')));
app.use('/uploads', express.static(path.join(__dirname, '../public/uploads')));

// favicon.ico 请求返回 SVG favicon
app.get('/favicon.ico', (req, res) => {
  res.setHeader('Content-Type', 'image/svg+xml');
  res.sendFile(path.join(__dirname, '../public/favicon.svg'));
});

// ========== 文件上传相关 ==========

// 上传宠物图片
app.post('/api/upload/pet-photo', authenticate, uploadPets.single('photo'), async (req, res, next) => {
  try {
    if (!req.file) {
      return res.status(400).json({ success: false, error: '请选择图片文件' });
    }
    const photoUrl = `/uploads/pets/${req.file.filename}`;
    res.json({ success: true, url: photoUrl });
  } catch (error) {
    next(error);
  }
});

// 上传用户头像
app.post('/api/upload/avatar', authenticate, uploadAvatar.single('avatar'), async (req, res, next) => {
  try {
    if (!req.file) {
      return res.status(400).json({ success: false, error: '请选择图片文件' });
    }
    const avatarUrl = `/uploads/avatars/${req.file.filename}`;
    res.json({ success: true, url: avatarUrl });
  } catch (error) {
    next(error);
  }
});

// ========== 纪念册导出 ==========

/**
 * 导出宠物纪念册（需主人权限）
 * @route GET /api/album/export/:petId
 * @param {string} :petId - 宠物ID
 * @returns {Object} 纪念册完整数据
 */
app.get('/api/album/export/:petId', authenticate, async (req, res, next) => {
  try {
    const { petId } = req.params;
    const userId = req.userId;

    // 查找宠物档案
    const pet = await Pet.findById(petId);
    if (!pet) {
      return res.status(404).json({ success: false, error: '宠物档案不存在' });
    }

    // 权限校验：只有宠物主人可以导出
    if (pet.ownerId.toString() !== userId) {
      return res.status(403).json({ success: false, error: '无权导出此宠物的纪念册' });
    }

    // 补充主人信息
    const owner = await User.findById(pet.ownerId).select('username avatar createdAt');

    // 补充互动统计（使用 Pet 字段，兼容历史数据）
    const interactionStats = {
      flower: pet.flowers || 0,
      candle: pet.candles || 0,
      prayer: await Interaction.countDocuments({ targetId: petId, type: 'prayer' }),
      eulogy: await Interaction.countDocuments({ targetId: petId, type: 'eulogy' }),
      song: await Interaction.countDocuments({ targetId: petId, type: 'song' })
    };

    // 获取时间线事件
    const timelineEvents = pet.timelineEvents || [];

    // 返回纪念册数据
    res.json({
      success: true,
      data: {
        pet: {
          _id: pet._id,
          name: pet.name,
          type: pet.type,
          breed: pet.breed,
          birthday: pet.birthday,
          passedDate: pet.passedDate,
          story: pet.story,
          photos: pet.photos || [],
          videos: pet.videos || []
        },
        owner: {
          username: owner.username,
          avatar: owner.avatar,
          createdAt: owner.createdAt
        },
        timelineEvents,
        interactionStats
      }
    });
  } catch (error) {
    next(error);
  }
});

// ========== 认证相关 ==========

// 用户注册
app.post('/api/auth/register', registerValidation, async (req, res, next) => {
  try {
    const { username, email, password, avatar } = req.body;

    // 检查邮箱是否已存在
    const existingEmail = await User.findOne({ email });
    if (existingEmail) {
      return res.status(400).json({ success: false, error: '该邮箱已被注册' });
    }

    // 检查用户名是否已存在
    const existingUser = await User.findOne({ username });
    if (existingUser) {
      return res.status(400).json({ success: false, error: '该用户名已被使用' });
    }

    // 加密密码
    const hashedPassword = await bcrypt.hash(password, 10);

    // 创建用户（支持默认头像）
    const newUser = new User({
      username,
      email,
      password: hashedPassword,
      avatar: avatar || null
    });

    await newUser.save();

    // 生成 JWT
    const token = generateToken(newUser);

    res.status(201).json({
      success: true,
      message: '注册成功',
      token,
      user: {
        id: newUser._id,
        username: newUser.username,
        email: newUser.email,
        avatar: newUser.avatar
      }
    });
  } catch (error) {
    next(error);
  }
});

// 用户登录
app.post('/api/auth/login', loginValidation, async (req, res, next) => {
  try {
    const { email, password } = req.body;

    // 查找用户
    const user = await User.findOne({ email });
    if (!user) {
      return res.status(400).json({ success: false, error: '邮箱或密码错误' });
    }

    // 验证密码
    const isValid = await bcrypt.compare(password, user.password);
    if (!isValid) {
      return res.status(400).json({ success: false, error: '邮箱或密码错误' });
    }

    // 生成 JWT
    const token = generateToken(user);

    res.json({
      success: true,
      message: '登录成功',
      token,
      user: {
        id: user._id,
        username: user.username,
        email: user.email,
        avatar: user.avatar
      }
    });
  } catch (error) {
    next(error);
  }
});

// 获取当前用户信息
app.get('/api/auth/me', authenticate, async (req, res) => {
  res.json({
    success: true,
    user: {
      id: req.user._id,
      username: req.user.username,
      email: req.user.email,
      avatar: req.user.avatar,
      reminderSettings: req.user.reminderSettings
    }
  });
});

// 更新用户信息
app.put('/api/auth/profile', authenticate, async (req, res, next) => {
  try {
    const { username, avatar, reminderSettings } = req.body;
    const updates = {};

    if (username) updates.username = username;
    if (avatar !== undefined) updates.avatar = avatar;
    if (reminderSettings) updates.reminderSettings = reminderSettings;

    const user = await User.findByIdAndUpdate(
      req.userId,
      updates,
      { new: true, runValidators: true }
    ).select('-password');

    res.json({
      success: true,
      message: '用户信息已更新',
      user
    });
  } catch (error) {
    next(error);
  }
});

// 修改密码
app.put('/api/auth/password', authenticate, async (req, res, next) => {
  try {
    const { currentPassword, newPassword } = req.body;

    const user = await User.findById(req.userId);

    // 验证当前密码
    const isValid = await bcrypt.compare(currentPassword, user.password);
    if (!isValid) {
      return res.status(400).json({ success: false, error: '当前密码错误' });
    }

    // 更新密码
    user.password = await bcrypt.hash(newPassword, 10);
    await user.save();

    res.json({ success: true, message: '密码修改成功' });
  } catch (error) {
    next(error);
  }
});

// ========== 用户相关 ==========

// 获取指定用户信息（主人信息展示）
app.get('/api/users/:id', optionalAuth, async (req, res, next) => {
  try {
    const userId = req.params.id;

    const user = await User.findById(userId).select('username avatar createdAt');

    if (!user) {
      return res.status(404).json({ success: false, error: '用户不存在' });
    }

    res.json({
      success: true,
      user: {
        id: user._id.toString(),
        username: user.username,
        avatar: user.avatar,
        createdAt: user.createdAt
      }
    });
  } catch (error) {
    next(error);
  }
});

// ========== 宠物相关 ==========

// 获取所有公开宠物（墓园浏览）
app.get('/api/pets/public', async (req, res, next) => {
  try {
    const { type, search, owner, page = 1, limit = 12 } = req.query;

    // 构建查询条件
    const query = { isPublic: true };
    if (type && type !== 'all') query.type = type;
    if (search) query.name = { $regex: search, $options: 'i' };
    if (owner) query.ownerId = owner;

    // 分页
    const skip = (parseInt(page) - 1) * parseInt(limit);

    const pets = await Pet.find(query)
      .populate('ownerId', 'username avatar')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(parseInt(limit));

    const total = await Pet.countDocuments(query);

    res.json({
      success: true,
      pets: pets.map(pet => ({
        ...pet.toObject(),
        ownerName: pet.ownerId?.username || '匿名用户',
        ownerAvatar: pet.ownerId?.avatar || null
      })),
      pagination: {
        page: parseInt(page),
        limit: parseInt(limit),
        total,
        pages: Math.ceil(total / parseInt(limit))
      }
    });
  } catch (error) {
    next(error);
  }
});

// 获取用户自己的宠物
app.get('/api/pets/my', authenticate, async (req, res, next) => {
  try {
    const pets = await Pet.find({ ownerId: req.userId })
      .sort({ createdAt: -1 });

    res.json({ success: true, pets });
  } catch (error) {
    next(error);
  }
});

// ========== 智能推荐相关 ==========

// 获取推荐宠物纪念
app.get('/api/pets/recommended', authenticate, async (req, res, next) => {
  try {
    const { limit = 6 } = req.query;

    // 获取用户的浏览足迹
    const footprints = await Footprint.find({ userId: req.userId })
      .populate('petId', 'type breed')
      .sort({ viewedAt: -1 })
      .limit(20);

    // 分析用户偏好（品种、类型）
    const typePreferences = {};
    const breedPreferences = {};

    footprints.forEach(fp => {
      if (fp.petId) {
        typePreferences[fp.petId.type] = (typePreferences[fp.petId.type] || 0) + 1;
        if (fp.petId.breed) {
          breedPreferences[fp.petId.breed] = (breedPreferences[fp.petId.breed] || 0) + 1;
        }
      }
    });

    // 获取已浏览的宠物ID列表
    const viewedPetIds = footprints.map(fp => fp.petId?._id?.toString()).filter(Boolean);
    // 获取用户自己的宠物
    const myPets = await Pet.find({ ownerId: req.userId }).select('_id');
    const myPetIds = myPets.map(p => p._id.toString());
    // 获取已关注的宠物
    const followingPets = await Following.find({ userId: req.userId, targetType: 'Pet' }).select('targetId');
    const followingPetIds = followingPets.map(f => f.targetId.toString());

    // 排除已浏览、自己的、已关注的宠物
    const excludeIds = [...new Set([...viewedPetIds, ...myPetIds, ...followingPetIds])];

    // 构建推荐查询
    let recommendedPets = [];

    // 优先推荐同品种
    const preferredBreeds = Object.entries(breedPreferences)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 3)
      .map(([breed]) => breed);

    if (preferredBreeds.length > 0) {
      const breedPets = await Pet.find({
        _id: { $nin: excludeIds.map(id => new mongoose.Types.ObjectId(id)) },
        isPublic: true,
        breed: { $in: preferredBreeds }
      })
        .populate('ownerId', 'username avatar')
        .sort({ createdAt: -1 })
        .limit(parseInt(limit));

      recommendedPets = [...recommendedPets, ...breedPets];
    }

    // 如果同品种不够，推荐同类型
    if (recommendedPets.length < parseInt(limit)) {
      const preferredTypes = Object.entries(typePreferences)
        .sort((a, b) => b[1] - a[1])
        .map(([type]) => type);

      const neededCount = parseInt(limit) - recommendedPets.length;
      const existingIds = recommendedPets.map(p => p._id.toString());
      const additionalExcludeIds = [...excludeIds, ...existingIds];

      const typeQuery = preferredTypes.length > 0 ? { type: { $in: preferredTypes } } : {};

      const typePets = await Pet.find({
        _id: { $nin: additionalExcludeIds.map(id => new mongoose.Types.ObjectId(id)) },
        isPublic: true,
        ...typeQuery
      })
        .populate('ownerId', 'username avatar')
        .sort({ createdAt: -1 })
        .limit(neededCount);

      recommendedPets = [...recommendedPets, ...typePets];
    }

    // 如果还不够，推荐近期活跃的公开纪念
    if (recommendedPets.length < parseInt(limit)) {
      const neededCount = parseInt(limit) - recommendedPets.length;
      const existingIds = recommendedPets.map(p => p._id.toString());
      const additionalExcludeIds = [...excludeIds, ...existingIds];

      const recentPets = await Pet.find({
        _id: { $nin: additionalExcludeIds.map(id => new mongoose.Types.ObjectId(id)) },
        isPublic: true
      })
        .populate('ownerId', 'username avatar')
        .sort({ createdAt: -1 })
        .limit(neededCount);

      recommendedPets = [...recommendedPets, ...recentPets];
    }

    // 格式化响应
    const formattedPets = recommendedPets.map(pet => ({
      id: pet._id.toString(),
      name: pet.name,
      type: pet.type,
      breed: pet.breed,
      photos: pet.photos,
      story: pet.story?.substring(0, 100) + (pet.story?.length > 100 ? '...' : '') || '',
      flowers: pet.flowers,
      candles: pet.candles,
      createdAt: pet.createdAt,
      ownerName: pet.ownerId?.username || '匿名用户',
      ownerAvatar: pet.ownerId?.avatar || null
    }));

    res.json({
      success: true,
      pets: formattedPets,
      basedOn: {
        typePreferences: Object.keys(typePreferences),
        breedPreferences: Object.keys(breedPreferences)
      }
    });
  } catch (error) {
    next(error);
  }
});




// 获取单个宠物详情
app.get('/api/pets/:id', optionalAuth, async (req, res, next) => {
  try {
    const pet = await Pet.findById(req.params.id)
      .populate('ownerId', 'username avatar');

    if (!pet) {
      return res.status(404).json({ success: false, error: '宠物不存在' });
    }

    // 检查权限（私密宠物只有主人能看）
    if (!pet.isPublic && (!req.userId || pet.ownerId._id.toString() !== req.userId)) {
      return res.status(403).json({ success: false, error: '无权访问此纪念' });
    }

    // 获取评论
    const comments = await Comment.find({ petId: pet._id })
      .populate('userId', 'username avatar')
      .sort({ createdAt: -1 });

    res.json({
      success: true,
      pet: {
        ...pet.toObject(),
        ownerName: pet.ownerId?.username || '匿名用户',
        ownerAvatar: pet.ownerId?.avatar || null,
        comments: comments.map(c => ({
          ...c.toObject(),
          username: c.userId?.username || '匿名用户',
          avatar: c.userId?.avatar || null
        }))
      }
    });
  } catch (error) {
    next(error);
  }
});

// 创建宠物档案
app.post('/api/pets', authenticate, createPetValidation, async (req, res, next) => {
  try {
    const { name, type, breed, birthday, passedDate, story, personality, isPublic, photos, video } = req.body;

    const newPet = new Pet({
      ownerId: req.userId,
      name,
      type,
      breed,
      birthday: birthday || null,
      passedDate: passedDate || null,
      story,
      personality,
      isPublic: isPublic !== undefined ? isPublic : true,
      photos: photos || [],
      video: video || null
    });

    await newPet.save();

    res.status(201).json({ success: true, pet: newPet });
  } catch (error) {
    next(error);
  }
});

// 更新宠物档案
app.put('/api/pets/:id', authenticate, async (req, res, next) => {
  try {
    const pet = await Pet.findOne({ _id: req.params.id, ownerId: req.userId });

    if (!pet) {
      return res.status(404).json({ success: false, error: '宠物不存在或无权限' });
    }

    const updates = req.body;
    delete updates._id;  // 防止修改ID
    delete updates.ownerId;  // 防止修改主人

    Object.assign(pet, updates);
    await pet.save();

    res.json({ success: true, pet });
  } catch (error) {
    next(error);
  }
});

// 删除宠物档案
app.delete('/api/pets/:id', authenticate, async (req, res, next) => {
  try {
    const pet = await Pet.findOne({ _id: req.params.id, ownerId: req.userId });

    if (!pet) {
      return res.status(404).json({ success: false, error: '宠物不存在或无权限' });
    }

    await Pet.deleteOne({ _id: req.params.id });
    await Comment.deleteMany({ petId: req.params.id });
    await Reminder.deleteMany({ petId: req.params.id });

    res.json({ success: true, message: '已删除' });
  } catch (error) {
    next(error);
  }
});

// 献花
app.post('/api/pets/:id/flower', async (req, res, next) => {
  try {
    const pet = await Pet.findByIdAndUpdate(
      req.params.id,
      { $inc: { flowers: 1 } },
      { new: true }
    );

    if (!pet) {
      return res.status(404).json({ success: false, error: '宠物不存在' });
    }

    res.json({ success: true, flowers: pet.flowers });
  } catch (error) {
    next(error);
  }
});

// 点烛
app.post('/api/pets/:id/candle', async (req, res, next) => {
  try {
    const pet = await Pet.findByIdAndUpdate(
      req.params.id,
      { $inc: { candles: 1 } },
      { new: true }
    );

    if (!pet) {
      return res.status(404).json({ success: false, error: '宠物不存在' });
    }

    res.json({ success: true, candles: pet.candles });
  } catch (error) {
    next(error);
  }
});

// ========== 评论相关 ==========

// 添加评论
app.post('/api/comments', authenticate, commentValidation, async (req, res, next) => {
  try {
    const { petId, content } = req.body;

    // 验证宠物存在
    const pet = await Pet.findById(petId);
    if (!pet) {
      return res.status(404).json({ success: false, error: '宠物不存在' });
    }

    const newComment = new Comment({
      petId,
      userId: req.userId,
      content
    });

    await newComment.save();
    await newComment.populate('userId', 'username avatar');

    res.status(201).json({
      success: true,
      comment: {
        ...newComment.toObject(),
        username: newComment.userId?.username || '匿名用户',
        avatar: newComment.userId?.avatar || null
      }
    });
  } catch (error) {
    next(error);
  }
});

// 获取宠物评论
app.get('/api/comments/:petId', async (req, res, next) => {
  try {
    const comments = await Comment.find({ petId: req.params.petId })
      .populate('userId', 'username avatar')
      .sort({ createdAt: -1 });

    res.json({
      success: true,
      comments: comments.map(c => ({
        ...c.toObject(),
        username: c.userId?.username || '匿名用户',
        avatar: c.userId?.avatar || null
      }))
    });
  } catch (error) {
    next(error);
  }
});

// 删除评论（宠物主人、管理员、或评论作者自己）
app.delete('/api/comments/:id', authenticate, async (req, res, next) => {
  try {
    const comment = await Comment.findById(req.params.id);

    if (!comment) {
      return res.status(404).json({ success: false, error: '评论不存在' });
    }

    // 如果已经删除，直接返回
    if (comment.isDeleted) {
      return res.json({ success: true, message: '评论已删除' });
    }

    // 检查权限：宠物主人、管理员、或评论作者自己
    const pet = await Pet.findById(comment.petId);
    const isPetOwner = pet && pet.ownerId.toString() === req.userId;
    const isCommentAuthor = comment.userId.toString() === req.userId;
    const isAdmin = req.user.isAdmin; // 假设用户模型有 isAdmin 字段

    if (!isPetOwner && !isCommentAuthor && !isAdmin) {
      return res.status(403).json({ success: false, error: '无权删除此评论' });
    }

    // 软删除：标记 isDeleted, deletedBy, deletedAt
    comment.isDeleted = true;
    comment.deletedBy = isAdmin ? 'admin' : (isPetOwner ? 'owner' : 'self');
    comment.deletedAt = new Date();
    await comment.save();

    res.json({ success: true, message: '评论已删除' });
  } catch (error) {
    next(error);
  }
});

// ========== 时间线相关 ==========

// 获取宠物时间线事件
app.get('/api/pets/:id/timeline', async (req, res, next) => {
  try {
    const pet = await Pet.findById(req.params.id).select('timelineEvents');

    if (!pet) {
      return res.status(404).json({ success: false, error: '宠物不存在' });
    }

    const events = (pet.timelineEvents || []).sort((a, b) => new Date(a.date) - new Date(b.date));

    res.json({ success: true, events });
  } catch (error) {
    next(error);
  }
});

// 添加时间线事件
app.post('/api/pets/:id/timeline', authenticate, timelineEventValidation, async (req, res, next) => {
  try {
    const pet = await Pet.findOne({ _id: req.params.id, ownerId: req.userId });

    if (!pet) {
      return res.status(404).json({ success: false, error: '宠物不存在或无权限' });
    }

    const { date, title, description, photos, eventType } = req.body;

    pet.timelineEvents.push({
      date,
      title,
      description,
      photos: photos || [],
      eventType
    });

    await pet.save();

    const newEvent = pet.timelineEvents[pet.timelineEvents.length - 1];

    res.status(201).json({ success: true, event: newEvent });
  } catch (error) {
    next(error);
  }
});

// 更新时间线事件
app.put('/api/pets/:petId/timeline/:eventId', authenticate, async (req, res, next) => {
  try {
    const pet = await Pet.findOne({ _id: req.params.petId, ownerId: req.userId });

    if (!pet) {
      return res.status(404).json({ success: false, error: '宠物不存在或无权限' });
    }

    const event = pet.timelineEvents.id(req.params.eventId);
    if (!event) {
      return res.status(404).json({ success: false, error: '事件不存在' });
    }

    const { date, title, description, photos, eventType } = req.body;

    if (date) event.date = date;
    if (title) event.title = title;
    if (description !== undefined) event.description = description;
    if (photos) event.photos = photos;
    if (eventType) event.eventType = eventType;

    await pet.save();

    res.json({ success: true, event });
  } catch (error) {
    next(error);
  }
});

// 删除时间线事件
app.delete('/api/pets/:petId/timeline/:eventId', authenticate, async (req, res, next) => {
  try {
    const pet = await Pet.findOne({ _id: req.params.petId, ownerId: req.userId });

    if (!pet) {
      return res.status(404).json({ success: false, error: '宠物不存在或无权限' });
    }

    pet.timelineEvents = pet.timelineEvents.filter(e => e._id.toString() !== req.params.eventId);
    await pet.save();

    res.json({ success: true, message: '事件已删除' });
  } catch (error) {
    next(error);
  }
});

// ========== 提醒相关 ==========

// 手动触发提醒生成（仅用于测试）
app.post('/api/admin/generate-reminders', authenticate, async (req, res, next) => {
  try {
    // 简单权限检查（实际项目中应该使用管理员角色）
    const result = await reminderService.triggerManualGeneration();
    res.json({
      success: true,
      message: '提醒生成完成',
      result
    });
  } catch (error) {
    next(error);
  }
});

// 获取用户提醒列表
app.get('/api/reminders', authenticate, async (req, res, next) => {
  try {
    const { isRead, page = 1, limit = 20 } = req.query;

    const query = { userId: req.userId };
    if (isRead !== undefined) query.isRead = isRead === 'true';

    const skip = (parseInt(page) - 1) * parseInt(limit);

    const reminders = await Reminder.find(query)
      .sort({ triggerDate: -1 })
      .skip(skip)
      .limit(parseInt(limit));

    const total = await Reminder.countDocuments(query);
    const unreadCount = await Reminder.countDocuments({ userId: req.userId, isRead: false });

    res.json({
      success: true,
      reminders,
      unreadCount,
      pagination: {
        page: parseInt(page),
        limit: parseInt(limit),
        total,
        pages: Math.ceil(total / parseInt(limit))
      }
    });
  } catch (error) {
    next(error);
  }
});

// 标记提醒为已读
app.put('/api/reminders/:id/read', authenticate, async (req, res, next) => {
  try {
    const reminder = await Reminder.findOneAndUpdate(
      { _id: req.params.id, userId: req.userId },
      { isRead: true },
      { new: true }
    );

    if (!reminder) {
      return res.status(404).json({ success: false, error: '提醒不存在' });
    }

    res.json({ success: true, reminder });
  } catch (error) {
    next(error);
  }
});

// 标记所有提醒为已读
app.put('/api/reminders/read-all', authenticate, async (req, res, next) => {
  try {
    await Reminder.updateMany(
      { userId: req.userId, isRead: false },
      { isRead: true }
    );

    res.json({ success: true, message: '所有提醒已标记为已读' });
  } catch (error) {
    next(error);
  }
});

// ========== 互动功能相关 ==========

// 添加互动记录
app.post('/api/pets/:id/interactions', optionalAuth, async (req, res, next) => {
  try {
    const { type, content, emotionTag, isAnonymous } = req.body;
    const petId = req.params.id;

    // 验证宠物存在
    const pet = await Pet.findById(petId);
    if (!pet) {
      return res.status(404).json({ success: false, error: '宠物不存在' });
    }

    // 验证互动类型
    const validTypes = ['flower', 'candle', 'prayer', 'eulogy', 'song'];
    if (!validTypes.includes(type)) {
      return res.status(400).json({ success: false, error: '无效的互动类型' });
    }

    // 祈福、悼词、献歌需要内容
    if (['prayer', 'eulogy', 'song'].includes(type) && !content) {
      return res.status(400).json({ success: false, error: '请填写互动内容' });
    }

    // 创建互动记录 - 修复userId为null的问题
    const interactionData = {
      petId,
      type,
      content: content || null,
      emotionTag: emotionTag || null,
      isAnonymous: isAnonymous || false
    };

    // 只有已登录用户才添加userId
    if (req.userId) {
      interactionData.userId = req.userId;
    }

    const interaction = new Interaction(interactionData);

    await interaction.save();

    // 更新宠物互动计数
    if (type === 'flower') {
      await Pet.findByIdAndUpdate(petId, { $inc: { flowers: 1 } });
    } else if (type === 'candle') {
      await Pet.findByIdAndUpdate(petId, { $inc: { candles: 1 } });
    }

    //  populate用户信息
    await interaction.populate('userId', 'username avatar');

    res.status(201).json({
      success: true,
      message: '互动成功',
      interaction: {
        ...interaction.toObject(),
        username: interaction.isAnonymous ? '匿名用户' : (interaction.userId?.username || '访客'),
        avatar: interaction.isAnonymous ? null : (interaction.userId?.avatar || null)
      }
    });
  } catch (error) {
    next(error);
  }
});

// 获取宠物互动记录
app.get('/api/pets/:id/interactions', async (req, res, next) => {
  try {
    const { type, page = 1, limit = 20 } = req.query;
    const petId = req.params.id;

    // 构建查询条件
    const query = { petId };
    if (type) query.type = type;

    const skip = (parseInt(page) - 1) * parseInt(limit);

    const interactions = await Interaction.find(query)
      .populate('userId', 'username avatar')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(parseInt(limit));

    const total = await Interaction.countDocuments(query);

    // 格式化响应数据
    const formattedInteractions = interactions.map(interaction => ({
      ...interaction.toObject(),
      username: interaction.isAnonymous ? '匿名用户' : (interaction.userId?.username || '访客'),
      avatar: interaction.isAnonymous ? null : (interaction.userId?.avatar || null)
    }));

    res.json({
      success: true,
      interactions: formattedInteractions,
      pagination: {
        page: parseInt(page),
        limit: parseInt(limit),
        total,
        pages: Math.ceil(total / parseInt(limit))
      }
    });
  } catch (error) {
    next(error);
  }
});

// 获取互动统计数据
app.get('/api/pets/:id/interactions/stats', async (req, res, next) => {
  try {
    const petId = req.params.id;

    // 验证宠物存在
    const pet = await Pet.findById(petId);
    if (!pet) {
      return res.status(404).json({ success: false, error: '宠物不存在' });
    }

    // 聚合统计各类型互动数量
    const stats = await Interaction.aggregate([
      { $match: { petId: new mongoose.Types.ObjectId(petId) } },
      {
        $group: {
          _id: '$type',
          count: { $sum: 1 }
        }
      }
    ]);

    // 获取近期互动用户（去重，最多10个）
    const recentUsers = await Interaction.aggregate([
      { $match: { petId: new mongoose.Types.ObjectId(petId), isAnonymous: false } },
      { $sort: { createdAt: -1 } },
      {
        $group: {
          _id: '$userId',
          latestInteraction: { $first: '$createdAt' }
        }
      },
      { $limit: 10 },
      {
        $lookup: {
          from: 'users',
          localField: '_id',
          foreignField: '_id',
          as: 'userInfo'
        }
      },
      { $unwind: '$userInfo' },
      {
        $project: {
          userId: '$_id',
          username: '$userInfo.username',
          avatar: '$userInfo.avatar',
          latestInteraction: 1
        }
      }
    ]);

    // 获取情感标签统计
    const emotionStats = await Interaction.aggregate([
      { $match: { petId: new mongoose.Types.ObjectId(petId), emotionTag: { $ne: null } } },
      {
        $group: {
          _id: '$emotionTag',
          count: { $sum: 1 }
        }
      }
    ]);

    // 构建统计数据
    const statsMap = {
      flower: 0,
      candle: 0,
      prayer: 0,
      eulogy: 0,
      song: 0
    };
    stats.forEach(s => {
      statsMap[s._id] = s.count;
    });

    const emotionMap = {
      miss: 0,
      bless: 0,
      gratitude: 0,
      love: 0,
      peace: 0
    };
    emotionStats.forEach(e => {
      emotionMap[e._id] = e.count;
    });

    res.json({
      success: true,
      stats: statsMap,
      total: Object.values(statsMap).reduce((a, b) => a + b, 0),
      recentUsers,
      emotionStats: emotionMap
    });
  } catch (error) {
    next(error);
  }
});

// 获取互动时间线（按日期分组）
app.get('/api/pets/:id/interactions/timeline', async (req, res, next) => {
  try {
    const petId = req.params.id;
    const { limit = 30 } = req.query;

    // 验证宠物存在
    const pet = await Pet.findById(petId);
    if (!pet) {
      return res.status(404).json({ success: false, error: '宠物不存在' });
    }

    // 获取最近互动记录
    const interactions = await Interaction.find({ petId })
      .populate('userId', 'username avatar')
      .sort({ createdAt: -1 })
      .limit(parseInt(limit));

    // 按日期分组
    const grouped = {};
    interactions.forEach(interaction => {
      const date = interaction.createdAt.toISOString().split('T')[0];
      if (!grouped[date]) {
        grouped[date] = [];
      }
      grouped[date].push({
        ...interaction.toObject(),
        username: interaction.isAnonymous ? '匿名用户' : (interaction.userId?.username || '访客'),
        avatar: interaction.isAnonymous ? null : (interaction.userId?.avatar || null)
      });
    });

    // 转换为数组格式
    const timeline = Object.keys(grouped).sort((a, b) => b.localeCompare(a)).map(date => ({
      date,
      interactions: grouped[date]
    }));

    res.json({
      success: true,
      timeline
    });
  } catch (error) {
    next(error);
  }
});

// ========== 关注列表相关 ==========

// 获取当前用户的关注列表
app.get('/api/users/me/following', authenticate, async (req, res, next) => {
  try {
    const { type } = req.query; // type: 'user', 'pet', 'all'

    // 构建查询条件（数据库中 targetType 存储为 'User'/'Pet' 大写）
    const query = { userId: req.userId };
    // 只有 'user' 和 'pet' 才能作为 targetType 过滤
    if (type === 'user') {
      query.targetType = 'User';
    } else if (type === 'pet') {
      query.targetType = 'Pet';
    }
    // 'dog' 和 'cat' 过滤在宠物数据返回后处理，不需要改变 targetType 查询

    // 分别查询用户关注和宠物关注
    const [userFollowings, petFollowings] = await Promise.all([
      Following.find({ ...query, targetType: 'User' })
        .populate('targetId', 'username avatar')
        .sort({ createdAt: -1 }),
      Following.find({ ...query, targetType: 'Pet' })
        .populate('targetId', 'name type breed photos personality story isPublic ownerId')
        .sort({ createdAt: -1 })
    ]);

    // 如果是 'dog' 或 'cat' 过滤，需要在 petFollowings 中按宠物类型筛选
    let filteredPetFollowings = petFollowings;
    if (type === 'dog') {
      filteredPetFollowings = petFollowings.filter(f => f.targetId?.type === '狗狗');
    } else if (type === 'cat') {
      filteredPetFollowings = petFollowings.filter(f => f.targetId?.type === '猫咪');
    }

    const following = [...userFollowings, ...filteredPetFollowings].sort((a, b) => b.createdAt - a.createdAt);

    // 处理数据，添加额外信息
    const formattedFollowing = await Promise.all(following.map(async (item) => {
      const baseData = {
        id: item._id.toString(),
        targetType: item.targetType,
        targetId: item.targetId?._id?.toString() || item.targetId?.toString(),
        createdAt: item.createdAt
      };

      if (item.targetType === 'User' && item.targetId) {
        const user = item.targetId;
        // 获取该用户的宠物数量
        const petCount = await Pet.countDocuments({ ownerId: user._id, isPublic: true });
        // 获取该用户的粉丝数
        const followerCount = await Following.countDocuments({ targetId: user._id, targetType: 'User' });

        return {
          ...baseData,
          type: 'user',
          name: user.username,
          avatar: user.avatar,
          petCount,
          followerCount,
          followingCount: await Following.countDocuments({ userId: user._id })
        };
      } else if (item.targetType === 'Pet' && item.targetId) {
        const pet = item.targetId;
        const owner = await User.findById(pet.ownerId).select('username avatar');

        return {
          ...baseData,
          type: 'pet',
          petType: pet.type === '狗狗' ? 'dog' : (pet.type === '猫咪' ? 'cat' : 'other'),
          name: pet.name,
          avatar: pet.photos?.[0] || null,
          breed: pet.breed,
          memorialText: pet.story?.substring(0, 50) + (pet.story?.length > 50 ? '...' : '') || '',
          ownerName: owner?.username || '匿名用户',
          ownerAvatar: owner?.avatar || null,
          isPublic: pet.isPublic
        };
      }
      return null;
    }));

    // 统计数量
    const counts = {
      total: await Following.countDocuments({ userId: req.userId }),
      users: await Following.countDocuments({ userId: req.userId, targetType: 'User' }),
      pets: await Following.countDocuments({ userId: req.userId, targetType: 'Pet' }),
      dogs: 0,
      cats: 0
    };

    // 计算狗狗和猫咪数量（复用已查出的 petFollowings）
    counts.dogs = petFollowings.filter(f => f.targetId?.type === '狗狗').length;
    counts.cats = petFollowings.filter(f => f.targetId?.type === '猫咪').length;

    res.json({
      success: true,
      following: formattedFollowing.filter(Boolean),
      counts
    });
  } catch (error) {
    next(error);
  }
});

// 添加关注
app.post('/api/users/me/following', authenticate, async (req, res, next) => {
  try {
    const { targetType, targetId } = req.body;

    if (!targetType || !targetId) {
      return res.status(400).json({ success: false, error: '缺少必要参数' });
    }

    // API 接受 'user'/'pet'，规范化为 'User'/'Pet'（与数据库 model 名一致）
    const targetTypeMap = { user: 'User', pet: 'Pet' };
    const normalizedType = targetTypeMap[targetType];
    if (!normalizedType) {
      return res.status(400).json({ success: false, error: '无效的关注类型' });
    }

    // 验证目标是否存在
    let targetExists;
    if (targetType === 'user') {
      targetExists = await User.findById(targetId);
    } else {
      targetExists = await Pet.findById(targetId);
    }

    if (!targetExists) {
      return res.status(404).json({ success: false, error: '关注目标不存在' });
    }

    // 不能关注自己
    if (targetType === 'user' && targetId === req.userId.toString()) {
      return res.status(400).json({ success: false, error: '不能关注自己' });
    }

    // 检查是否已关注
    const existing = await Following.findOne({
      userId: req.userId,
      targetId,
      targetType: normalizedType
    });

    if (existing) {
      return res.status(400).json({ success: false, error: '已经关注过了' });
    }

    const following = new Following({
      userId: req.userId,
      targetType: normalizedType,
      targetId
    });

    await following.save();

    res.status(201).json({
      success: true,
      message: '关注成功',
      following: {
        id: following._id.toString(),
        targetType: normalizedType,
        targetId,
        createdAt: following.createdAt
      }
    });
  } catch (error) {
    if (error.code === 11000) {
      return res.status(400).json({ success: false, error: '已经关注过了' });
    }
    next(error);
  }
});

// 取消关注
app.delete('/api/users/me/following/:id', authenticate, async (req, res, next) => {
  try {
    const { id } = req.params;

    // 支持通过followingId或targetId取消关注
    let following = await Following.findOne({
      _id: id,
      userId: req.userId
    });

    // 如果没找到，尝试通过targetId查找
    if (!following) {
      following = await Following.findOne({
        targetId: id,
        userId: req.userId
      });
    }

    if (!following) {
      return res.status(404).json({ success: false, error: '关注记录不存在' });
    }

    await Following.deleteOne({ _id: following._id });

    res.json({ success: true, message: '已取消关注' });
  } catch (error) {
    next(error);
  }
});

// 检查是否已关注
app.get('/api/users/me/following/check', authenticate, async (req, res, next) => {
  try {
    const { targetType, targetId } = req.query;

    if (!targetType || !targetId) {
      return res.status(400).json({ success: false, error: '缺少必要参数' });
    }

    const following = await Following.findOne({
      userId: req.userId,
      targetType: targetType === 'user' ? 'User' : targetType === 'pet' ? 'Pet' : targetType,
      targetId
    });

    res.json({
      success: true,
      isFollowing: !!following,
      followingId: following?._id?.toString() || null
    });
  } catch (error) {
    next(error);
  }
});

// ========== 浏览足迹相关 ==========

// 获取当前用户的浏览足迹
app.get('/api/users/me/footprints', authenticate, async (req, res, next) => {
  try {
    const { page = 1, limit = 20 } = req.query;
    const skip = (parseInt(page) - 1) * parseInt(limit);

    const footprints = await Footprint.find({ userId: req.userId })
      .populate('petId', 'name type breed photos story ownerId')
      .sort({ viewedAt: -1 })
      .skip(skip)
      .limit(parseInt(limit));

    const total = await Footprint.countDocuments({ userId: req.userId });

    // 格式化数据
    const formattedFootprints = await Promise.all(footprints.map(async (fp) => {
      const pet = fp.petId;
      if (!pet) return null;

      const owner = await User.findById(pet.ownerId).select('username');

      return {
        id: fp._id.toString(),
        petId: pet._id.toString(),
        petName: pet.name,
        petType: pet.type === '狗狗' ? 'dog' : (pet.type === '猫咪' ? 'cat' : 'other'),
        petBreed: pet.breed,
        petPhoto: pet.photos?.[0] || null,
        memorialText: pet.story?.substring(0, 80) + (pet.story?.length > 80 ? '...' : '') || '',
        ownerName: owner?.username || '匿名用户',
        viewedAt: fp.viewedAt,
        interactionType: fp.interactionType
      };
    }));

    res.json({
      success: true,
      footprints: formattedFootprints.filter(Boolean),
      pagination: {
        page: parseInt(page),
        limit: parseInt(limit),
        total,
        pages: Math.ceil(total / parseInt(limit))
      }
    });
  } catch (error) {
    next(error);
  }
});

// 添加浏览足迹
app.post('/api/users/me/footprints', authenticate, async (req, res, next) => {
  try {
    const { petId, interactionType = 'view' } = req.body;

    if (!petId) {
      return res.status(400).json({ success: false, error: '缺少宠物ID' });
    }

    // 验证宠物存在
    const pet = await Pet.findById(petId);
    if (!pet) {
      return res.status(404).json({ success: false, error: '宠物不存在' });
    }

    // 使用upsert更新或创建足迹（每个宠物只保留最新记录）
    const footprint = await Footprint.findOneAndUpdate(
      { userId: req.userId, petId },
      {
        viewedAt: new Date(),
        interactionType: interactionType !== 'view' ? interactionType : 'view'
      },
      { upsert: true, new: true }
    );

    res.status(201).json({
      success: true,
      message: '足迹已记录',
      footprint: {
        id: footprint._id.toString(),
        petId,
        viewedAt: footprint.viewedAt,
        interactionType: footprint.interactionType
      }
    });
  } catch (error) {
    next(error);
  }
});

// 删除单条足迹
app.delete('/api/users/me/footprints/:id', authenticate, async (req, res, next) => {
  try {
    const { id } = req.params;

    const footprint = await Footprint.findOneAndDelete({
      _id: id,
      userId: req.userId
    });

    if (!footprint) {
      return res.status(404).json({ success: false, error: '足迹不存在' });
    }

    res.json({ success: true, message: '足迹已删除' });
  } catch (error) {
    next(error);
  }
});

// 清空所有足迹
app.delete('/api/users/me/footprints', authenticate, async (req, res, next) => {
  try {
    await Footprint.deleteMany({ userId: req.userId });
    res.json({ success: true, message: '所有足迹已清空' });
  } catch (error) {
    next(error);
  }
});
// ========== 统计相关 ==========

// 获取平台统计数据
app.get('/api/stats', async (req, res, next) => {
  try {
    const [petCount, userCount, tributeResult] = await Promise.all([
      Pet.countDocuments(),
      User.countDocuments(),
      Pet.aggregate([
        {
          $group: {
            _id: null,
            totalFlowers: { $sum: '$flowers' },
            totalCandles: { $sum: '$candles' }
          }
        }
      ])
    ]);

    const tributeCount = tributeResult[0]?.totalFlowers + tributeResult[0]?.totalCandles || 0;

    res.json({
      success: true,
      stats: {
        petCount,
        userCount,
        tributeCount
      }
    });
  } catch (error) {
    next(error);
  }
});

// ========== 浏览足迹 API ==========

// 添加浏览足迹
app.post('/api/footprints', authenticate, async (req, res, next) => {
  try {
    const { petId, interactionType = 'view' } = req.body;

    // 使用 upsert 更新或创建记录
    const footprint = await Footprint.findOneAndUpdate(
      { userId: req.userId, petId },
      { 
        userId: req.userId, 
        petId, 
        viewedAt: new Date(),
        interactionType 
      },
      { upsert: true, new: true }
    );

    res.json({ success: true, footprint });
  } catch (error) {
    next(error);
  }
});

// 获取用户浏览足迹
app.get('/api/footprints', authenticate, async (req, res, next) => {
  try {
    const { page = 1, limit = 20 } = req.query;
    const skip = (parseInt(page) - 1) * parseInt(limit);

    const footprints = await Footprint.find({ userId: req.userId })
      .sort({ viewedAt: -1 })
      .skip(skip)
      .limit(parseInt(limit));

    // 获取所有相关的宠物信息
    const petIds = footprints.map(fp => fp.petId);
    const pets = await Pet.find({ _id: { $in: petIds } })
      .populate('ownerId', 'username avatar');

    // 构建宠物信息映射
    const petMap = {};
    pets.forEach(pet => {
      petMap[pet._id.toString()] = {
        id: pet._id.toString(),
        name: pet.name,
        type: pet.type,
        breed: pet.breed,
        photos: pet.photos,
        ownerName: pet.ownerId?.username || '未知',
        ownerId: pet.ownerId?._id?.toString() || pet.ownerId?.toString()
      };
    });

    // 合并足迹和宠物信息
    const footprintsWithPetInfo = footprints.map(fp => {
      const petInfo = petMap[fp.petId] || {};
      return {
        ...fp.toObject(),
        petName: petInfo.name,
        petType: petInfo.type === '狗狗' ? 'dog' : (petInfo.type === '猫咪' ? 'cat' : 'other'),
        petBreed: petInfo.breed,
        petPhoto: petInfo.photos && petInfo.photos[0] ? petInfo.photos[0] : null,
        ownerName: petInfo.ownerName,
        ownerId: petInfo.ownerId
      };
    });

    const total = await Footprint.countDocuments({ userId: req.userId });

    res.json({
      success: true,
      footprints: footprintsWithPetInfo,
      pagination: {
        page: parseInt(page),
        limit: parseInt(limit),
        total,
        pages: Math.ceil(total / parseInt(limit))
      }
    });
  } catch (error) {
    next(error);
  }
});

// 更新足迹互动状态
app.put('/api/footprints/:petId/interaction', authenticate, async (req, res, next) => {
  try {
    const { interactionType } = req.body;
    
    const footprint = await Footprint.findOneAndUpdate(
      { userId: req.userId, petId: req.params.petId },
      { interactionType },
      { new: true }
    );

    if (!footprint) {
      return res.status(404).json({ success: false, error: '足迹不存在' });
    }

    res.json({ success: true, footprint });
  } catch (error) {
    next(error);
  }
});

// 删除浏览足迹
app.delete('/api/footprints/:petId', authenticate, async (req, res, next) => {
  try {
    await Footprint.deleteOne({ userId: req.userId, petId: req.params.petId });
    res.json({ success: true, message: '足迹已删除' });
  } catch (error) {
    next(error);
  }
});

// ========== 彩虹桥信件相关 ==========

// 发送信件到彩虹桥
app.post('/api/letters', optionalAuth, async (req, res, next) => {
  try {
    const { petId, content, isAnonymous } = req.body;

    // 验证宠物存在
    const pet = await Pet.findById(petId);
    if (!pet) {
      return res.status(404).json({ success: false, error: '宠物不存在' });
    }

    if (!content || content.trim().length === 0) {
      return res.status(400).json({ success: false, error: '信件内容不能为空' });
    }

    if (content.length > 2000) {
      return res.status(400).json({ success: false, error: '信件内容最多2000个字符' });
    }

    // 构建信件数据
    let fromName = '匿名用户';
    let userId = null;

    if (req.userId && !isAnonymous) {
      const user = await User.findById(req.userId);
      if (user) {
        fromName = user.username;
        userId = req.userId;
      }
    }

    const letter = new Letter({
      petId,
      userId,
      content: content.trim(),
      fromName,
      isAnonymous: !!isAnonymous
    });

    await letter.save();

    res.status(201).json({
      success: true,
      message: '信件已寄出，愿它抵达彩虹桥',
      letter: {
        id: letter._id,
        petId: letter.petId,
        content: letter.content,
        fromName: letter.fromName,
        isAnonymous: letter.isAnonymous,
        createdAt: letter.createdAt
      }
    });
  } catch (error) {
    next(error);
  }
});

// 获取宠物的所有信件
app.get('/api/pets/:petId/letters', async (req, res, next) => {
  try {
    const { petId } = req.params;
    const { page = 1, limit = 20 } = req.query;

    // 验证宠物存在
    const pet = await Pet.findById(petId);
    if (!pet) {
      return res.status(404).json({ success: false, error: '宠物不存在' });
    }

    const skip = (parseInt(page) - 1) * parseInt(limit);

    const letters = await Letter.find({ petId })
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(parseInt(limit));

    const total = await Letter.countDocuments({ petId });

    res.json({
      success: true,
      letters: letters.map(letter => ({
        id: letter._id,
        petId: letter.petId,
        content: letter.content,
        fromName: letter.isAnonymous ? '匿名用户' : letter.fromName,
        isAnonymous: letter.isAnonymous,
        createdAt: letter.createdAt
      })),
      pagination: {
        page: parseInt(page),
        limit: parseInt(limit),
        total,
        pages: Math.ceil(total / parseInt(limit))
      }
    });
  } catch (error) {
    next(error);
  }
});

// 获取用户发送的信件
app.get('/api/users/me/letters', authenticate, async (req, res, next) => {
  try {
    const { page = 1, limit = 20 } = req.query;
    const skip = (parseInt(page) - 1) * parseInt(limit);

    const letters = await Letter.find({ userId: req.userId })
      .populate('petId', 'name type photos')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(parseInt(limit));

    const total = await Letter.countDocuments({ userId: req.userId });

    res.json({
      success: true,
      letters: letters.map(letter => ({
        id: letter._id,
        petId: letter.petId?._id,
        petName: letter.petId?.name,
        petType: letter.petId?.type,
        petPhoto: letter.petId?.photos?.[0],
        content: letter.content,
        fromName: letter.fromName,
        isAnonymous: letter.isAnonymous,
        createdAt: letter.createdAt
      })),
      pagination: {
        page: parseInt(page),
        limit: parseInt(limit),
        total,
        pages: Math.ceil(total / parseInt(limit))
      }
    });
  } catch (error) {
    next(error);
  }
});

// 删除信件（仅作者或管理员可删除）
app.delete('/api/letters/:id', authenticate, async (req, res, next) => {
  try {
    const letter = await Letter.findById(req.params.id);

    if (!letter) {
      return res.status(404).json({ success: false, error: '信件不存在' });
    }

    // 检查权限：作者本人或管理员
    const isAuthor = letter.userId && letter.userId.toString() === req.userId;
    const isAdmin = req.user.isAdmin;

    if (!isAuthor && !isAdmin) {
      return res.status(403).json({ success: false, error: '无权删除此信件' });
    }

    await Letter.deleteOne({ _id: req.params.id });

    res.json({ success: true, message: '信件已删除' });
  } catch (error) {
    next(error);
  }
});

// ========== 错误处理 ==========
app.use(notFound);
app.use(errorHandler);

// ========== 启动服务器 ==========
const startServer = async () => {
  // 连接数据库
  await connectDB();

  // 启动提醒服务
  reminderService.start();

  app.listen(PORT, () => {
    console.log(`
╔══════════════════════════════════════════════════════════╗
║                                                          ║
║   🐾 彼念宠物纪念平台服务器 v2.0                          ║
║                                                          ║
║   访问地址: http://localhost:${PORT}                       ║
║   API文档: http://localhost:${PORT}/api/*                  ║
║                                                          ║
║   技术栈: Node.js + Express + MongoDB + JWT               ║
║                                                          ║
╚══════════════════════════════════════════════════════════╝
    `);
  });
};

startServer();
