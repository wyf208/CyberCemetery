/**
 * 彼念 - 数据迁移脚本
 * 将 localStorage/JSON 数据迁移到 MongoDB
 *
 * 使用方法:
 * 1. 确保 MongoDB 已启动
 * 2. 运行: node scripts/migrate.js
 */

const fs = require('fs');
const path = require('path');
const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

// 加载环境变量
require('dotenv').config();

// 导入模型
const { User, Pet, Comment, Reminder } = require('../models');

// 数据文件路径
const DATA_DIR = path.join(__dirname, '../data');
const usersFile = path.join(DATA_DIR, 'users.json');
const petsFile = path.join(DATA_DIR, 'pets.json');
const commentsFile = path.join(DATA_DIR, 'comments.json');

// 连接数据库
const connectDB = async () => {
  try {
    const mongoURI = process.env.MONGODB_URI || 'mongodb://localhost:27017/pet_memorial';
    await mongoose.connect(mongoURI);
    console.log('✅ MongoDB 连接成功');
  } catch (error) {
    console.error('❌ MongoDB 连接失败:', error.message);
    process.exit(1);
  }
};

// 读取 JSON 数据
const readJSONFile = (filePath) => {
  if (!fs.existsSync(filePath)) {
    console.log(`⚠️ 文件不存在: ${filePath}`);
    return [];
  }
  try {
    const data = fs.readFileSync(filePath, 'utf8');
    return JSON.parse(data);
  } catch (error) {
    console.error(`❌ 读取文件失败: ${filePath}`, error.message);
    return [];
  }
};

// 迁移用户数据
const migrateUsers = async (users) => {
  console.log(`\n📦 开始迁移用户数据 (${users.length} 条)...`);

  const userIdMap = new Map(); // 旧ID -> 新ID 映射

  for (const user of users) {
    try {
      // 检查邮箱是否已存在
      const existing = await User.findOne({ email: user.email });
      if (existing) {
        console.log(`  ⚠️ 跳过已存在用户: ${user.email}`);
        userIdMap.set(user.id, existing._id.toString());
        continue;
      }

      // 创建新用户（密码已经是哈希过的，保持原样）
      const newUser = new User({
        username: user.username,
        email: user.email,
        password: user.password,  // 假设已经是 bcrypt 哈希
        avatar: user.avatar,
        createdAt: user.createdAt,
        updatedAt: user.updatedAt || user.createdAt
      });

      await newUser.save();
      userIdMap.set(user.id, newUser._id.toString());
      console.log(`  ✅ 已迁移用户: ${user.username}`);
    } catch (error) {
      console.error(`  ❌ 迁移用户失败 ${user.username}:`, error.message);
    }
  }

  console.log(`✅ 用户数据迁移完成，共 ${userIdMap.size} 条`);
  return userIdMap;
};

// 迁移宠物数据
const migratePets = async (pets, userIdMap) => {
  console.log(`\n📦 开始迁移宠物数据 (${pets.length} 条)...`);

  const petIdMap = new Map();

  for (const pet of pets) {
    try {
      // 查找对应的新用户ID
      const newOwnerId = userIdMap.get(pet.ownerId);
      if (!newOwnerId) {
        console.log(`  ⚠️ 跳过无主人的宠物: ${pet.name}`);
        continue;
      }

      // 转换时间线事件
      const timelineEvents = (pet.timelineEvents || []).map(event => ({
        date: event.date,
        title: event.title,
        description: event.description || '',
        photos: event.photos || [],
        eventType: event.eventType || 'daily',
        createdAt: event.createdAt,
        updatedAt: event.updatedAt
      }));

      const newPet = new Pet({
        ownerId: newOwnerId,
        name: pet.name,
        type: pet.type || '其他',
        breed: pet.breed || '',
        birthday: pet.birthday || null,
        passedDate: pet.passedDate || null,
        story: pet.story || '',
        personality: pet.personality || '',
        isPublic: pet.isPublic !== undefined ? pet.isPublic : true,
        photos: pet.photos || [],
        video: pet.video || null,
        flowers: pet.flowers || 0,
        candles: pet.candles || 0,
        timelineEvents,
        createdAt: pet.createdAt,
        updatedAt: pet.updatedAt || pet.createdAt
      });

      await newPet.save();
      petIdMap.set(pet.id, newPet._id.toString());
      console.log(`  ✅ 已迁移宠物: ${pet.name}`);
    } catch (error) {
      console.error(`  ❌ 迁移宠物失败 ${pet.name}:`, error.message);
    }
  }

  console.log(`✅ 宠物数据迁移完成，共 ${petIdMap.size} 条`);
  return petIdMap;
};

// 迁移评论数据
const migrateComments = async (comments, userIdMap, petIdMap) => {
  console.log(`\n📦 开始迁移评论数据 (${comments.length} 条)...`);

  let successCount = 0;

  for (const comment of comments) {
    try {
      const newUserId = userIdMap.get(comment.userId);
      const newPetId = petIdMap.get(comment.petId);

      if (!newUserId || !newPetId) {
        console.log(`  ⚠️ 跳过无效评论 (用户或宠物不存在)`);
        continue;
      }

      const newComment = new Comment({
        petId: newPetId,
        userId: newUserId,
        content: comment.content,
        createdAt: comment.createdAt,
        updatedAt: comment.updatedAt || comment.createdAt
      });

      await newComment.save();
      successCount++;
      console.log(`  ✅ 已迁移评论: ${comment.content.substring(0, 30)}...`);
    } catch (error) {
      console.error(`  ❌ 迁移评论失败:`, error.message);
    }
  }

  console.log(`✅ 评论数据迁移完成，共 ${successCount} 条`);
};

// 主迁移函数
const runMigration = async () => {
  console.log('╔══════════════════════════════════════════════════════════╗');
  console.log('║              🐾 彼念数据迁移工具                          ║');
  console.log('╚══════════════════════════════════════════════════════════╝\n');

  // 连接数据库
  await connectDB();

  // 读取数据
  const users = readJSONFile(usersFile);
  const pets = readJSONFile(petsFile);
  const comments = readJSONFile(commentsFile);

  console.log(`\n📊 读取到数据:`);
  console.log(`  用户: ${users.length} 条`);
  console.log(`  宠物: ${pets.length} 条`);
  console.log(`  评论: ${comments.length} 条`);

  // 确认是否继续
  if (process.argv.includes('--force')) {
    console.log('\n⚡ 强制模式，跳过确认...');
  } else {
    console.log('\n⚠️  警告: 这将向 MongoDB 插入数据');
    console.log('   如果数据已存在可能会跳过或报错');
    console.log('   使用 --force 参数跳过此确认');
    console.log('\n按 Ctrl+C 取消，5秒后继续...');
    await new Promise(resolve => setTimeout(resolve, 5000));
  }

  // 执行迁移
  const userIdMap = await migrateUsers(users);
  const petIdMap = await migratePets(pets, userIdMap);
  await migrateComments(comments, userIdMap, petIdMap);

  console.log('\n╔══════════════════════════════════════════════════════════╗');
  console.log('║              ✅ 数据迁移完成！                            ║');
  console.log('╚══════════════════════════════════════════════════════════╝');

  // 关闭连接
  await mongoose.disconnect();
  console.log('\n数据库连接已关闭');
};

// 运行迁移
runMigration().catch(error => {
  console.error('迁移过程发生错误:', error);
  process.exit(1);
});
