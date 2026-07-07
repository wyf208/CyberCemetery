/**
 * 彼念 - 纪念日提醒服务
 * 负责自动生成生日、忌日、领养纪念等提醒
 */

const cron = require('node-cron');
const { Pet, Reminder, User } = require('../models');

class ReminderService {
  constructor() {
    this.isRunning = false;
    this.task = null;
  }

  /**
   * 启动定时任务
   * 每天凌晨1点执行一次
   */
  start() {
    if (this.isRunning) {
      console.log('⏰ 提醒服务已经在运行');
      return;
    }

    // 每天凌晨1:00执行
    this.task = cron.schedule('0 1 * * *', async () => {
      console.log('🔄 开始执行每日提醒生成任务...', new Date().toISOString());
      await this.generateDailyReminders();
      console.log('✅ 每日提醒生成任务完成');
    }, {
      timezone: 'Asia/Shanghai'
    });

    this.isRunning = true;
    console.log('⏰ 纪念日提醒服务已启动 (每天凌晨1:00执行)');

    // 启动时立即执行一次（用于开发和测试）
    if (process.env.NODE_ENV === 'development') {
      setTimeout(() => {
        console.log('🔧 开发环境：立即执行一次提醒生成');
        this.generateDailyReminders();
      }, 5000);
    }
  }

  /**
   * 停止定时任务
   */
  stop() {
    if (this.task) {
      this.task.stop();
      this.isRunning = false;
      console.log('⏹️ 纪念日提醒服务已停止');
    }
  }

  /**
   * 生成每日提醒
   * 为未来7天内需要提醒的事件创建提醒记录
   */
  async generateDailyReminders() {
    try {
      const today = new Date();
      today.setHours(0, 0, 0, 0);

      const sevenDaysLater = new Date(today);
      sevenDaysLater.setDate(sevenDaysLater.getDate() + 7);

      // 获取所有宠物
      const pets = await Pet.find({}).populate('ownerId', 'reminderSettings');

      let createdCount = 0;
      let skippedCount = 0;

      for (const pet of pets) {
        const userSettings = pet.ownerId?.reminderSettings || {};

        // 生成各类提醒
        const reminders = [];

        // 1. 生日提醒
        if (userSettings.birthday?.enabled !== false && pet.birthday) {
          const birthdayReminder = await this.createBirthdayReminder(pet, userSettings.birthday, today, sevenDaysLater);
          if (birthdayReminder) reminders.push(birthdayReminder);
        }

        // 2. 忌日提醒
        if (userSettings.memorial?.enabled !== false && pet.passedDate) {
          const memorialReminder = await this.createMemorialReminder(pet, userSettings.memorial, today, sevenDaysLater);
          if (memorialReminder) reminders.push(memorialReminder);
        }

        // 3. 领养纪念提醒 (如果有领养日期相关的时间线事件)
        if (userSettings.adoption?.enabled !== false) {
          const adoptionEvent = pet.timelineEvents?.find(e => e.eventType === 'adopt');
          if (adoptionEvent) {
            const adoptionReminder = await this.createAdoptionReminder(pet, adoptionEvent, userSettings.adoption, today, sevenDaysLater);
            if (adoptionReminder) reminders.push(adoptionReminder);
          }
        }

        // 4. 百日祭提醒
        if (userSettings.specialAnniversary?.enabled && pet.passedDate) {
          const hundredDayReminder = await this.createHundredDayReminder(pet, today);
          if (hundredDayReminder) reminders.push(hundredDayReminder);
        }

        // 批量保存提醒
        for (const reminderData of reminders) {
          if (reminderData) {
            // 检查是否已存在相同的提醒
            const existing = await Reminder.findOne({
              userId: reminderData.userId,
              petId: reminderData.petId,
              type: reminderData.type,
              relatedDate: reminderData.relatedDate
            });

            if (!existing) {
              await Reminder.create(reminderData);
              createdCount++;
            } else {
              skippedCount++;
            }
          }
        }
      }

      console.log(`📊 提醒生成统计：创建 ${createdCount} 条，跳过 ${skippedCount} 条（已存在）`);
      return { createdCount, skippedCount };

    } catch (error) {
      console.error('❌ 生成提醒时出错:', error);
      throw error;
    }
  }

  /**
   * 创建生日提醒
   */
  async createBirthdayReminder(pet, settings, today, sevenDaysLater) {
    const birthday = new Date(pet.birthday);
    const thisYearBirthday = new Date(today.getFullYear(), birthday.getMonth(), birthday.getDate());

    // 如果今年生日已过，计算明年的
    if (thisYearBirthday < today) {
      thisYearBirthday.setFullYear(thisYearBirthday.getFullYear() + 1);
    }

    // 计算宠物年龄
    const age = thisYearBirthday.getFullYear() - birthday.getFullYear();

    // 计算提前提醒日期
    const advanceDays = settings?.advanceDays ?? 3;
    const reminderDate = new Date(thisYearBirthday);
    reminderDate.setDate(reminderDate.getDate() - advanceDays);

    // 检查提醒日期是否在未来7天内
    if (reminderDate >= today && reminderDate <= sevenDaysLater) {
      const daysUntil = Math.ceil((thisYearBirthday - today) / (1000 * 60 * 60 * 24));

      let title, content;

      if (daysUntil === 0) {
        title = `今天是${pet.name}的${age}岁生日`;
        content = `今天是${pet.name}的${age}岁生日，在彩虹桥的那一端，Ta一定很快乐。写句祝福吧。`;
      } else {
        title = `${pet.name}的${age}岁生日快到了`;
        content = `${daysUntil}天后是${pet.name}的${age}岁生日，写句祝福吧。`;
      }

      return {
        userId: pet.ownerId._id,
        petId: pet._id,
        petName: pet.name,
        type: 'birthday',
        triggerDate: reminderDate,
        relatedDate: thisYearBirthday,
        title,
        content,
        year: age
      };
    }

    return null;
  }

  /**
   * 创建忌日提醒
   */
  async createMemorialReminder(pet, settings, today, sevenDaysLater) {
    const passedDate = new Date(pet.passedDate);
    const thisYearMemorial = new Date(today.getFullYear(), passedDate.getMonth(), passedDate.getDate());

    // 如果今年忌日已过，计算明年的
    if (thisYearMemorial < today) {
      thisYearMemorial.setFullYear(thisYearMemorial.getFullYear() + 1);
    }

    // 计算周年数
    const anniversaryYear = thisYearMemorial.getFullYear() - passedDate.getFullYear();

    // 计算提前提醒日期
    const advanceDays = settings?.advanceDays ?? 7;
    const reminderDate = new Date(thisYearMemorial);
    reminderDate.setDate(reminderDate.getDate() - advanceDays);

    // 检查提醒日期是否在未来7天内
    if (reminderDate >= today && reminderDate <= sevenDaysLater) {
      const daysUntil = Math.ceil((thisYearMemorial - today) / (1000 * 60 * 60 * 24));

      let title, content;

      if (daysUntil === 0) {
        title = `${pet.name}离开${anniversaryYear}周年了`;
        content = `${anniversaryYear}年了，${pet.name}在彩虹桥的那一端一定过得很好。去看看Ta吧。`;
      } else {
        title = `${pet.name}离开${anniversaryYear}周年的日子快到了`;
        content = `${pet.name}离开${anniversaryYear}周年的日子快到了，时间过得真快，去看看Ta吧。`;
      }

      return {
        userId: pet.ownerId._id,
        petId: pet._id,
        petName: pet.name,
        type: anniversaryYear > 0 ? 'anniversary' : 'memorial',
        triggerDate: reminderDate,
        relatedDate: thisYearMemorial,
        title,
        content,
        year: anniversaryYear
      };
    }

    return null;
  }

  /**
   * 创建领养纪念提醒
   */
  async createAdoptionReminder(pet, adoptionEvent, settings, today, sevenDaysLater) {
    const adoptDate = new Date(adoptionEvent.date);
    const thisYearAdoption = new Date(today.getFullYear(), adoptDate.getMonth(), adoptDate.getDate());

    // 如果今年纪念日已过，计算明年的
    if (thisYearAdoption < today) {
      thisYearAdoption.setFullYear(thisYearAdoption.getFullYear() + 1);
    }

    // 计算周年数
    const anniversaryYear = thisYearAdoption.getFullYear() - adoptDate.getFullYear();

    // 计算提前提醒日期
    const advanceDays = settings?.advanceDays ?? 3;
    const reminderDate = new Date(thisYearAdoption);
    reminderDate.setDate(reminderDate.getDate() - advanceDays);

    // 检查提醒日期是否在未来7天内
    if (reminderDate >= today && reminderDate <= sevenDaysLater) {
      const daysUntil = Math.ceil((thisYearAdoption - today) / (1000 * 60 * 60 * 24));

      let title, content;

      if (daysUntil === 0) {
        title = `和${pet.name}相识${anniversaryYear}周年了`;
        content = `${anniversaryYear}年前的今天，你们相遇了。感谢你们彼此陪伴的每一天。`;
      } else {
        title = `${pet.name}的领养纪念日快到了`;
        content = `${daysUntil}天后，是你和${pet.name}相识${anniversaryYear}周年的日子。`;
      }

      return {
        userId: pet.ownerId._id,
        petId: pet._id,
        petName: pet.name,
        type: 'adoption',
        triggerDate: reminderDate,
        relatedDate: thisYearAdoption,
        title,
        content,
        year: anniversaryYear
      };
    }

    return null;
  }

  /**
   * 创建百日祭提醒
   */
  async createHundredDayReminder(pet, today) {
    const passedDate = new Date(pet.passedDate);
    const hundredDayDate = new Date(passedDate);
    hundredDayDate.setDate(hundredDayDate.getDate() + 100);

    // 检查百日祭是否是今天
    if (hundredDayDate.toDateString() === today.toDateString()) {
      return {
        userId: pet.ownerId._id,
        petId: pet._id,
        petName: pet.name,
        type: 'hundredDay',
        triggerDate: today,
        relatedDate: hundredDayDate,
        title: `${pet.name}离开百天了`,
        content: `${pet.name}离开百天了。百日祭，愿${pet.name}安好。`,
        year: 0
      };
    }

    return null;
  }

  /**
   * 手动触发提醒生成（用于测试）
   */
  async triggerManualGeneration() {
    console.log('🔧 手动触发提醒生成...');
    return await this.generateDailyReminders();
  }

  /**
   * 清理过期提醒
   * 清理7天前的已读提醒
   */
  async cleanupExpiredReminders() {
    const sevenDaysAgo = new Date();
    sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);

    const result = await Reminder.deleteMany({
      isRead: true,
      triggerDate: { $lt: sevenDaysAgo }
    });

    console.log(`🧹 清理过期提醒: ${result.deletedCount} 条`);
    return result.deletedCount;
  }
}

// 导出单例实例
module.exports = new ReminderService();
