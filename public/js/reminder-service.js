/**
 * 彼念 - 纪念日提醒服务
 * 负责计算和生成各种纪念日提醒
 */

const ReminderService = {
  // 提醒类型配置
  reminderTypeConfig: {
    birthday: {
      icon: '🎂',
      label: '生日',
      advanceDays: 3,
      messageTemplate: (petName, years) =>
        years > 0
          ? `${petName}的${years}岁生日快到了，为Ta准备一份特别的祝福吧`
          : `${petName}的生日快到了，写句祝福送给Ta吧`
    },
    memorial: {
      icon: '🌈',
      label: '忌日',
      advanceDays: 7,
      messageTemplate: (petName, years) =>
        years > 0
          ? `${petName}离开我们已经${years}年了，去看看Ta吧`
          : `${petName}的忌日快到了，愿Ta在彩虹桥安好`
    },
    adoption: {
      icon: '🏠',
      label: '领养纪念',
      advanceDays: 3,
      messageTemplate: (petName, years) =>
        years > 0
          ? `和${petName}相识${years}周年了，感谢Ta的陪伴`
          : `和${petName}的领养纪念日快到了`
    },
    hundredDay: {
      icon: '💯',
      label: '百日祭',
      advanceDays: 3,
      messageTemplate: (petName) =>
        `${petName}离开百天了，愿Ta在天堂快乐`
    }
  },

  // 获取提醒存储key
  getStorageKey(userId) {
    return `bn_reminders_${userId}`;
  },

  // 获取用户的所有提醒
  getUserReminders(userId) {
    const key = this.getStorageKey(userId);
    const data = localStorage.getItem(key);
    return data ? JSON.parse(data) : [];
  },

  // 保存提醒
  saveReminders(userId, reminders) {
    const key = this.getStorageKey(userId);
    localStorage.setItem(key, JSON.stringify(reminders));
  },

  // 生成唯一ID
  generateId() {
    return 'rem_' + Date.now() + '_' + Math.random().toString(36).substr(2, 9);
  },

  // 计算两个日期之间的年数差
  getYearsDiff(date1, date2) {
    const d1 = new Date(date1);
    const d2 = new Date(date2);
    let years = d2.getFullYear() - d1.getFullYear();

    // 如果今年的纪念日还没到，减一年
    const thisYearDate = new Date(d1);
    thisYearDate.setFullYear(d2.getFullYear());
    if (thisYearDate > d2) {
      years--;
    }

    return years;
  },

  // 计算距离下一个纪念日的天数
  getDaysUntil(dateStr, fromDate = new Date()) {
    const memorialDate = new Date(dateStr);
    const today = new Date(fromDate);
    today.setHours(0, 0, 0, 0);

    // 获取今年的纪念日日期
    const thisYearDate = new Date(memorialDate);
    thisYearDate.setFullYear(today.getFullYear());
    thisYearDate.setHours(0, 0, 0, 0);

    // 如果今年的纪念日已过，计算明年的
    if (thisYearDate < today) {
      thisYearDate.setFullYear(today.getFullYear() + 1);
    }

    const diffTime = thisYearDate - today;
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));

    return diffDays;
  },

  // 计算从某个日期起的天数差
  getDaysSince(dateStr, fromDate = new Date()) {
    const date = new Date(dateStr);
    const today = new Date(fromDate);
    today.setHours(0, 0, 0, 0);
    date.setHours(0, 0, 0, 0);

    const diffTime = today - date;
    return Math.floor(diffTime / (1000 * 60 * 60 * 24));
  },

  // 检查是否应该生成提醒（避免重复）
  shouldGenerateReminder(userId, petId, type, year) {
    const reminders = this.getUserReminders(userId);
    const existing = reminders.find(r =>
      r.petId === petId &&
      r.type === type &&
      r.year === year &&
      !r.isExpired
    );
    return !existing;
  },

  // 生成用户的所有提醒
  async generateReminders(userId) {
    const pets = await DataService.getUserPets(userId);
    const today = new Date();
    const newReminders = [];

    for (const pet of pets) {
      const petId = pet.id;
      const petName = pet.name;

      // 1. 生日提醒
      if (pet.birthday) {
        const birthdayDays = this.getDaysUntil(pet.birthday, today);
        const config = this.reminderTypeConfig.birthday;

        if (birthdayDays <= config.advanceDays && birthdayDays >= 0) {
          const years = this.getYearsDiff(pet.birthday, today);
          const year = today.getFullYear();

          if (this.shouldGenerateReminder(userId, petId, 'birthday', year)) {
            newReminders.push({
              id: this.generateId(),
              type: 'birthday',
              petId,
              petName,
              year,
              title: `🎂 ${petName}的生日提醒`,
              message: config.messageTemplate(petName, years),
              date: this.getNextOccurrence(pet.birthday),
              daysUntil: birthdayDays,
              isRead: false,
              isExpired: false,
              createdAt: today.toISOString()
            });
          }
        }
      }

      // 2. 忌日提醒
      if (pet.passedDate) {
        const memorialDays = this.getDaysUntil(pet.passedDate, today);
        const config = this.reminderTypeConfig.memorial;

        if (memorialDays <= config.advanceDays && memorialDays >= 0) {
          const years = this.getYearsDiff(pet.passedDate, today);
          const year = today.getFullYear();

          if (this.shouldGenerateReminder(userId, petId, 'memorial', year)) {
            newReminders.push({
              id: this.generateId(),
              type: 'memorial',
              petId,
              petName,
              year,
              title: `🌈 ${petName}的忌日提醒`,
              message: config.messageTemplate(petName, years),
              date: this.getNextOccurrence(pet.passedDate),
              daysUntil: memorialDays,
              isRead: false,
              isExpired: false,
              createdAt: today.toISOString()
            });
          }
        }

        // 3. 百日祭提醒
        const daysSincePassing = this.getDaysSince(pet.passedDate, today);
        if (daysSincePassing >= 97 && daysSincePassing <= 103) {
          const config = this.reminderTypeConfig.hundredDay;
          const reminderId = `hundred_${petId}_${today.getFullYear()}`;

          const existingHundredDay = this.getUserReminders(userId).find(r =>
            r.id === reminderId && !r.isExpired
          );

          if (!existingHundredDay) {
            newReminders.push({
              id: reminderId,
              type: 'hundredDay',
              petId,
              petName,
              year: today.getFullYear(),
              title: `💯 ${petName}的百日祭`,
              message: config.messageTemplate(petName),
              date: pet.passedDate,
              daysUntil: 100 - daysSincePassing,
              isRead: false,
              isExpired: false,
              createdAt: today.toISOString()
            });
          }
        }
      }

      // 4. 领养纪念日提醒
      // 从时间线事件中查找领养事件
      const timelineEvents = await DataService.getTimelineEvents(petId);
      const adoptEvent = timelineEvents.find(e => e.eventType === 'adopt');

      if (adoptEvent) {
        const adoptDays = this.getDaysUntil(adoptEvent.date, today);
        const config = this.reminderTypeConfig.adoption;

        if (adoptDays <= config.advanceDays && adoptDays >= 0) {
          const years = this.getYearsDiff(adoptEvent.date, today);
          const year = today.getFullYear();

          if (this.shouldGenerateReminder(userId, petId, 'adoption', year)) {
            newReminders.push({
              id: this.generateId(),
              type: 'adoption',
              petId,
              petName,
              year,
              title: `🏠 ${petName}的领养纪念日`,
              message: config.messageTemplate(petName, years),
              date: this.getNextOccurrence(adoptEvent.date),
              daysUntil: adoptDays,
              isRead: false,
              isExpired: false,
              createdAt: today.toISOString()
            });
          }
        }
      }
    }

    // 保存新提醒
    if (newReminders.length > 0) {
      const existing = this.getUserReminders(userId);
      this.saveReminders(userId, [...newReminders, ...existing]);
    }

    // 清理过期提醒
    this.cleanupExpiredReminders(userId);

    return newReminders.length;
  },

  // 获取下一个纪念日日期
  getNextOccurrence(dateStr) {
    const date = new Date(dateStr);
    const today = new Date();
    const thisYear = today.getFullYear();

    date.setFullYear(thisYear);
    if (date < today) {
      date.setFullYear(thisYear + 1);
    }

    return date.toISOString().split('T')[0];
  },

  // 清理过期提醒（超过7天的已读提醒）
  cleanupExpiredReminders(userId) {
    const reminders = this.getUserReminders(userId);
    const today = new Date();

    const cleaned = reminders.map(r => {
      const createdAt = new Date(r.createdAt);
      const daysSinceCreated = Math.floor((today - createdAt) / (1000 * 60 * 60 * 24));

      // 已读且超过7天的提醒标记为过期
      if (r.isRead && daysSinceCreated > 7) {
        return { ...r, isExpired: true };
      }

      // 已过的纪念日标记为过期
      if (r.daysUntil < 0) {
        return { ...r, isExpired: true };
      }

      return r;
    }).filter(r => !r.isExpired);

    this.saveReminders(userId, cleaned);
  },

  // 标记提醒为已读
  markAsRead(userId, reminderId) {
    const reminders = this.getUserReminders(userId);
    const index = reminders.findIndex(r => r.id === reminderId);

    if (index !== -1) {
      reminders[index].isRead = true;
      reminders[index].readAt = new Date().toISOString();
      this.saveReminders(userId, reminders);
      return true;
    }
    return false;
  },

  // 标记所有提醒为已读
  markAllAsRead(userId) {
    const reminders = this.getUserReminders(userId);
    const now = new Date().toISOString();

    reminders.forEach(r => {
      if (!r.isRead) {
        r.isRead = true;
        r.readAt = now;
      }
    });

    this.saveReminders(userId, reminders);
  },

  // 获取未读提醒数量
  getUnreadCount(userId) {
    const reminders = this.getUserReminders(userId);
    return reminders.filter(r => !r.isRead).length;
  },

  // 获取即将到来的提醒（用于首页展示）
  getUpcomingReminders(userId, limit = 3) {
    const reminders = this.getUserReminders(userId);

    return reminders
      .filter(r => !r.isExpired && r.daysUntil >= 0)
      .sort((a, b) => a.daysUntil - b.daysUntil)
      .slice(0, limit);
  },

  // 检查今天是否有重要的日子（用于首页弹窗提示）
  getTodayReminders(userId) {
    const reminders = this.getUserReminders(userId);
    return reminders.filter(r => r.daysUntil === 0 && !r.isRead);
  },

  // 初始化用户的提醒系统
  async initUserReminders(userId) {
    // 自动生成提醒
    await this.generateReminders(userId);

    // 设置定时检查（如果页面保持打开）
    this.scheduleReminderCheck(userId);
  },

  // 定时检查提醒
  scheduleReminderCheck(userId) {
    // 每小时检查一次是否需要生成新的提醒
    setInterval(async () => {
      await this.generateReminders(userId);
    }, 60 * 60 * 1000); // 1小时

    // 每天清理过期提醒
    setInterval(() => {
      this.cleanupExpiredReminders(userId);
    }, 24 * 60 * 60 * 1000); // 24小时
  }
};

// 导出服务
if (typeof module !== 'undefined' && module.exports) {
  module.exports = ReminderService;
}
