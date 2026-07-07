/**
 * 彼念 - 数据库种子脚本
 * 初始化测试用户和宠物数据
 *
 * 使用方法:
 * node scripts/seed.js        # 交互模式
 * node scripts/seed.js --force # 强制模式（清除现有数据）
 */

const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const { User, Pet, Comment } = require('../models');
const { connectDB } = require('../config/database');

// 测试用户数据
const testUsers = [
  {
    username: '小明',
    email: 'xiaoming@test.com',
    password: 'Test1234',
    avatar: null
  },
  {
    username: '小红',
    email: 'xiaohong@test.com',
    password: 'Test1234',
    avatar: null
  },
  {
    username: '测试专员',
    email: 'tester@test.com',
    password: 'Test1234',
    avatar: null
  }
];

// 示例宠物数据
const samplePets = [
  {
    name: '小白',
    type: '狗狗',
    breed: '金毛寻回犬',
    birthday: new Date('2018-03-15'),
    passedDate: new Date('2024-01-20'),
    personality: '温柔、活泼、爱吃',
    story: '小白陪伴了我6年，是最温柔的大男孩。每天回家都会摇着尾巴迎接我，最喜欢去公园玩飞盘。希望你在彩虹桥那边也能快乐奔跑。',
    isPublic: true,
    photos: ['https://images.unsplash.com/photo-1552053831-71594a27632d?w=400&h=300&fit=crop'],
    flowers: 15,
    candles: 8,
    timelineEvents: [
      { date: new Date('2018-03-15'), title: '来到这个世界', description: '出生的第一天', eventType: 'birth' },
      { date: new Date('2018-05-20'), title: '被领养回家', description: '遇到了最爱它的家人', eventType: 'adopt' },
      { date: new Date('2019-01-01'), title: '第一次跨年', description: '陪家人一起迎接新年，吓得躲到沙发底下', eventType: 'holiday' },
      { date: new Date('2024-01-20'), title: '回到彩虹桥', description: '愿你在那边快乐', eventType: 'passing' }
    ]
  },
  {
    name: '咪咪',
    type: '猫咪',
    breed: '中华田园猫（橘猫）',
    birthday: new Date('2019-06-01'),
    passedDate: new Date('2023-12-10'),
    personality: '粘人、慵懒、挑食',
    story: '咪咪是个粘人的小家伙，最喜欢趴在我腿上睡觉。虽然你走了，但每次看到橘色的东西，我都会想起你。',
    isPublic: false,
    photos: ['https://images.unsplash.com/photo-1573865526739-10659fec78a5?w=400&h=300&fit=crop'],
    flowers: 5,
    candles: 3,
    timelineEvents: [
      { date: new Date('2019-06-01'), title: '出生', description: '一只小橘猫的诞生', eventType: 'birth' },
      { date: new Date('2019-08-15'), title: '领养回家', description: '从此成为一家人', eventType: 'adopt' },
      { date: new Date('2023-12-10'), title: '回到喵星', description: '永远怀念你', eventType: 'passing' }
    ]
  },
  {
    name: '豆豆',
    type: '狗狗',
    breed: '泰迪犬',
    birthday: new Date('2020-01-10'),
    passedDate: new Date('2024-02-15'),
    personality: '调皮、聪明、护主',
    story: '豆豆虽然个子小，但胆子很大。每次有陌生人来都会勇敢地上前查看。谢谢你这么多年的陪伴和保护。',
    isPublic: true,
    photos: ['https://images.unsplash.com/photo-1587300003388-59208cc962cb?w=400&h=300&fit=crop'],
    flowers: 23,
    candles: 12,
    timelineEvents: [
      { date: new Date('2020-01-10'), title: '出生', description: '小泰迪来到这个世界', eventType: 'birth' },
      { date: new Date('2020-03-15'), title: '学会握手', description: '超级聪明，三天就学会了', eventType: 'first' },
      { date: new Date('2024-02-15'), title: '告别', description: '谢谢你的一切', eventType: 'passing' }
    ]
  },
  {
    name: '雪球',
    type: '兔子',
    breed: '垂耳兔',
    birthday: new Date('2021-04-20'),
    passedDate: new Date('2024-03-01'),
    personality: '胆小、可爱、爱吃草',
    story: '雪球是女儿最心爱的宠物。它毛茸茸的像个雪球一样，摸起来特别舒服。希望你在兔星球过得开心。',
    isPublic: true,
    photos: ['https://images.unsplash.com/photo-1585110396063-7a1a0427a1bb?w=400&h=300&fit=crop'],
    flowers: 8,
    candles: 5,
    timelineEvents: [
      { date: new Date('2021-04-20'), title: '出生', description: '一只小白兔', eventType: 'birth' },
      { date: new Date('2021-06-01'), title: '成为家人', description: '女儿挑选的生日礼物', eventType: 'adopt' },
      { date: new Date('2024-03-01'), title: '安息', description: '谢谢你带给女儿的快乐', eventType: 'passing' }
    ]
  }
];

// 示例评论数据
const sampleComments = [
  { content: '愿小白在彩虹桥那边快乐 🌈' },
  { content: '金毛真的是最温柔的狗狗，节哀' },
  { content: '看照片就觉得小白是个好宝宝，愿安息' }
];

async function seedDatabase(force = false) {
  try {
    console.log('🌱 开始初始化数据库...\n');

    // 连接数据库
    const conn = await connectDB();
    if (!conn) {
      console.error('❌ 数据库连接失败，无法继续');
      process.exit(1);
    }

    // 如果强制模式，先清除数据
    if (force) {
      console.log('⚠️  强制模式：正在清除现有数据...');
      await User.deleteMany({ email: { $in: testUsers.map(u => u.email) } });
      await Pet.deleteMany({});
      await Comment.deleteMany({});
      console.log('✅ 现有数据已清除\n');
    }

    // 检查是否已有数据
    const existingUsers = await User.countDocuments();
    if (existingUsers > 0 && !force) {
      console.log(`ℹ️  数据库中已有 ${existingUsers} 个用户`);
      console.log('   如需重新初始化，请使用 --force 参数\n');
      console.log('✅ 种子数据已存在，跳过初始化');
      process.exit(0);
    }

    // 1. 创建用户
    console.log('👤 正在创建测试用户...');
    const createdUsers = [];

    for (const userData of testUsers) {
      // 检查用户是否已存在
      const existingUser = await User.findOne({ email: userData.email });
      if (existingUser) {
        console.log(`   ⏭️  ${userData.username} (${userData.email}) 已存在`);
        createdUsers.push(existingUser);
        continue;
      }

      // 创建新用户
      const hashedPassword = await bcrypt.hash(userData.password, 10);
      const user = await User.create({
        ...userData,
        password: hashedPassword
      });
      createdUsers.push(user);
      console.log(`   ✅ ${userData.username} (${userData.email})`);
    }
    console.log(`   共创建 ${createdUsers.length} 个用户\n`);

    // 2. 创建宠物
    console.log('🐾 正在创建示例宠物...');
    const createdPets = [];

    // 分配宠物给用户
    const petAssignments = [
      { pet: samplePets[0], user: createdUsers[0] }, // 小白 -> 小明
      { pet: samplePets[1], user: createdUsers[0] }, // 咪咪 -> 小明
      { pet: samplePets[2], user: createdUsers[1] }, // 豆豆 -> 小红
      { pet: samplePets[3], user: createdUsers[2] }  // 雪球 -> 测试专员
    ];

    for (const { pet: petData, user } of petAssignments) {
      const pet = await Pet.create({
        ...petData,
        ownerId: user._id
      });
      createdPets.push(pet);
      console.log(`   ✅ ${petData.name} (${petData.type}) - 主人: ${user.username}`);
    }
    console.log(`   共创建 ${createdPets.length} 个宠物\n`);

    // 3. 创建评论（只为公开的宠物）
    console.log('💬 正在创建示例评论...');
    let commentCount = 0;

    for (const pet of createdPets) {
      if (!pet.isPublic) continue;

      // 为每个公开宠物添加1-2条评论
      const numComments = Math.floor(Math.random() * 2) + 1;
      for (let i = 0; i < numComments; i++) {
        const commentData = sampleComments[Math.floor(Math.random() * sampleComments.length)];
        const randomUser = createdUsers[Math.floor(Math.random() * createdUsers.length)];

        await Comment.create({
          petId: pet._id,
          userId: randomUser._id,
          content: commentData.content
        });
        commentCount++;
      }
    }
    console.log(`   共创建 ${commentCount} 条评论\n`);

    // 4. 输出测试账号信息
    console.log('══════════════════════════════════════════════════════════');
    console.log('                    测试账号信息');
    console.log('══════════════════════════════════════════════════════════\n');

    console.log('账号列表:');
    console.log('──────────────────────────────────────────────────────────');
    testUsers.forEach((user, index) => {
      const pets = petAssignments
        .filter(pa => pa.user.email === user.email)
        .map(pa => pa.pet.name)
        .join(', ');
      console.log(`\n${index + 1}. ${user.username}`);
      console.log(`   邮箱:    ${user.email}`);
      console.log(`   密码:    ${user.password}`);
      console.log(`   宠物:    ${pets || '无'}`);
    });

    console.log('\n──────────────────────────────────────────────────────────');
    console.log('\n✅ 数据库初始化完成！');
    console.log('   您现在可以使用以上账号登录系统测试。\n');

  } catch (error) {
    console.error('❌ 初始化失败:', error.message);
    process.exit(1);
  }
}

// 解析命令行参数
const forceMode = process.argv.includes('--force');

// 执行种子脚本
seedDatabase(forceMode).then(() => {
  process.exit(0);
}).catch(err => {
  console.error('❌ 错误:', err);
  process.exit(1);
});
