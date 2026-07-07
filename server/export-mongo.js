/**
 * MongoDB 数据导出脚本
 * 将本地数据库导出为 JSON 文件
 */

const mongoose = require('mongoose');
const fs = require('fs');
const path = require('path');

// 配置
const LOCAL_MONGO_URI = 'mongodb://localhost:27017/pet_memorial';
const EXPORT_DIR = path.join(__dirname, 'mongo-export');

// 确保导出目录存在
if (!fs.existsSync(EXPORT_DIR)) {
  fs.mkdirSync(EXPORT_DIR, { recursive: true });
}

// 模型映射: Mongoose模型名 -> 集合名
const MODELS = {
  'User': 'users',
  'Pet': 'pets',
  'Comment': 'comments',
  'Reminder': 'reminders',
  'Interaction': 'interactions',
  'Following': 'followings',
  'Footprint': 'footprints'
};

async function exportCollection(modelName, Model, collectionName) {
  try {
    const data = await Model.find({}).lean();
    const filePath = path.join(EXPORT_DIR, `${collectionName}.json`);
    fs.writeFileSync(filePath, JSON.stringify(data, null, 2), 'utf8');
    console.log(`✅ 导出 ${modelName} (${collectionName}): ${data.length} 条记录`);
    return data.length;
  } catch (error) {
    console.error(`❌ 导出 ${modelName} 失败:`, error.message);
    return 0;
  }
}

async function main() {
  console.log('='.repeat(50));
  console.log('MongoDB 数据导出工具');
  console.log('='.repeat(50));
  console.log(`\n连接本地数据库: ${LOCAL_MONGO_URI}`);

  try {
    await mongoose.connect(LOCAL_MONGO_URI);
    console.log('✅ 数据库连接成功\n');

    // 先加载模型
    require('./models/index.js');

    let total = 0;

    // 导出每个集合
    for (const [modelName, collectionName] of Object.entries(MODELS)) {
      const Model = mongoose.models[modelName];
      if (Model) {
        const count = await exportCollection(modelName, Model, collectionName);
        total += count;
      } else {
        console.warn(`⚠️  未找到模型: ${modelName}`);
      }
    }

    console.log('\n' + '='.repeat(50));
    console.log(`导出完成！总计 ${total} 条记录`);
    console.log(`导出目录: ${EXPORT_DIR}`);
    console.log('='.repeat(50));

    // 列出导出的文件
    console.log('\n导出的文件:');
    fs.readdirSync(EXPORT_DIR).forEach(file => {
      const size = fs.statSync(path.join(EXPORT_DIR, file)).size;
      console.log(`  - ${file} (${(size / 1024).toFixed(1)} KB)`);
    });

  } catch (error) {
    console.error('❌ 错误:', error.message);
  } finally {
    await mongoose.disconnect();
    console.log('\n数据库连接已关闭');
  }
}

main();
