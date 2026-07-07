/**
 * 彼念 - MongoDB 数据库连接配置
 */

const mongoose = require('mongoose');

// MongoDB 连接配置
const connectDB = async () => {
  try {
    // 优先使用环境变量中的连接字符串，否则使用本地开发配置
    const mongoURI = process.env.MONGODB_URI || 'mongodb://localhost:27017/pet_memorial';

    const conn = await mongoose.connect(mongoURI, {
      // Mongoose 6+ 不再需要这些选项，已内置默认值
      // useNewUrlParser: true,
      // useUnifiedTopology: true,
    });

    console.log(`✅ MongoDB 连接成功: ${conn.connection.host}`);
    return conn;
  } catch (error) {
    console.error('❌ MongoDB 连接失败:', error.message);
    // 生产环境中应该退出进程
    if (process.env.NODE_ENV === 'production') {
      process.exit(1);
    }
    // 开发环境返回 null，允许降级到内存存储
    return null;
  }
};

// 断开连接（用于测试和优雅关闭）
const disconnectDB = async () => {
  try {
    await mongoose.disconnect();
    console.log('MongoDB 连接已关闭');
  } catch (error) {
    console.error('关闭 MongoDB 连接时出错:', error.message);
  }
};

module.exports = {
  connectDB,
  disconnectDB
};
