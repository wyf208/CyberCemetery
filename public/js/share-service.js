/**
 * 彼念 - 社交分享服务
 * 支持生成分享卡片图片、微信分享、保存相册等功能
 * @version 1.0
 * @author Jerry
 */

const ShareService = {
  // 文案模板
  quoteTemplates: [
    { id: 'quote_1', text: '谢谢你曾来过我的生命', emoji: '🌸' },
    { id: 'quote_2', text: '爱是永恒的纪念', emoji: '💕' },
    { id: 'quote_3', text: '每一刻思念都有你的影子', emoji: '💭' },
    { id: 'quote_4', text: '你走后，我心里永远留了一块地方给你', emoji: '🕊️' },
    { id: 'quote_5', text: '在彩虹桥快乐奔跑吧', emoji: '🌈' },
    { id: 'quote_6', text: '只是提前去了彩虹桥，等待再次相见', emoji: '✨' },
    { id: 'quote_7', text: '谢谢你用一生陪伴我', emoji: '🙏' },
    { id: 'quote_8', text: '有幸相遇，不负陪伴', emoji: '🤝' }
  ],

  // 卡片样式配置
  cardStyles: {
    classic: {
      name: '经典温馨',
      emoji: '📜',
      background: 'linear-gradient(135deg, #faf8f5 0%, #f5f0e8 50%, #faf8f5 100%)',
      textColor: '#4a4035',
      accentColor: '#8b7355'
    },
    rainbow: {
      name: '彩虹纪念',
      emoji: '🌈',
      background: 'linear-gradient(135deg, #f5e6e4 0%, #e8d5d0 30%, #d4e5d4 70%, #d4d8e8 100%)',
      textColor: '#4a4035',
      accentColor: '#7a6b5a'
    },
    minimal: {
      name: '简约现代',
      emoji: '✨',
      background: '#ffffff',
      textColor: '#4a4035',
      accentColor: '#8b7355'
    },
    garden: {
      name: '花园纪念',
      emoji: '🌸',
      background: 'linear-gradient(135deg, #f5f0e8 0%, #e8f0e5 100%)',
      textColor: '#4a4035',
      accentColor: '#6b8a5a'
    }
  },

  // 当前配置
  currentConfig: {
    style: 'classic',
    quote: '谢谢你曾来过我的生命',
    petData: null
  },

  /**
   * 初始化分享服务
   * @param {Object} petData - 宠物数据
   */
  init(petData) {
    this.currentConfig.petData = petData;
    this.currentConfig.quote = this.getDefaultQuote(petData);
    return this;
  },

  /**
   * 获取默认文案
   */
  getDefaultQuote(petData) {
    if (!petData) return this.quoteTemplates[0].text;
    // 根据宠物类型推荐文案
    if (petData.type === '猫咪') {
      return '在彩虹桥快乐奔跑吧';
    } else if (petData.type === '狗狗') {
      return '谢谢你用一生陪伴我';
    }
    return this.quoteTemplates[0].text;
  },

  /**
   * 获取文案列表
   */
  getQuoteTemplates() {
    return this.quoteTemplates;
  },

  /**
   * 获取样式列表
   */
  getCardStyles() {
    return this.cardStyles;
  },

  /**
   * 更新配置
   * @param {string} key - 配置项
   * @param {any} value - 配置值
   */
  setConfig(key, value) {
    this.currentConfig[key] = value;
  },

  /**
   * 生成分享卡片HTML
   */
  generateCardHTML() {
    const { petData, style, quote } = this.currentConfig;
    const styleConfig = this.cardStyles[style];

    if (!petData) {
      throw new Error('宠物数据未设置');
    }

    const years = this.formatPetYears(petData);
    const photoUrl = petData.photos && petData.photos[0] ? petData.photos[0] : '';

    return `
      <div class="share-card" style="
        width: 1080px;
        height: 1080px;
        background: ${styleConfig.background};
        position: relative;
        overflow: hidden;
        font-family: 'Noto Serif SC', 'PingFang SC', serif;
        display: flex;
        flex-direction: column;
        align-items: center;
        justify-content: center;
        padding: 80px;
        box-sizing: border-box;
      ">
        <!-- 背景装饰 -->
        <div style="
          position: absolute;
          top: 0;
          left: 0;
          right: 0;
          bottom: 0;
          background-image: url('data:image/svg+xml,%3Csvg width=\\'60\\' height=\\'60\\' viewBox=\\'0 0 60 60\\' xmlns=\\'http://www.w3.org/2000/svg\\'%3E%3Cg fill=\\'none\\' fill-rule=\\'evenodd\\'%3E%3Cg fill=\\'%23d4c4b0\\' fill-opacity=\\'0.1\\'%3E%3Cpath d=\\'M36 34v-4h-2v4h-4v2h4v4h2v-4h4v-2h-4zm0-30V0h-2v4h-4v2h4v4h2V6h4V4h-4zM6 34v-4H4v4H0v2h4v4h2v-4h4v-2H6zM6 4V0H4v4H0v2h4v4h2V6h4V4H6z\\'/%3E%3C/g%3E%3C/g%3E%3C/svg%3E');
          opacity: 0.5;
        "></div>

        <!-- 品牌标识 -->
        <div style="
          position: absolute;
          top: 60px;
          display: flex;
          align-items: center;
          gap: 16px;
          z-index: 1;
        ">
          <span style="font-size: 56px;">🐾</span>
          <span style="
            font-size: 48px;
            font-weight: 600;
            color: ${styleConfig.accentColor};
            letter-spacing: 8px;
          ">彼念</span>
        </div>

        <!-- 宠物照片 -->
        <div style="
          width: 440px;
          height: 440px;
          border-radius: 50%;
          overflow: hidden;
          border: 12px solid #fff;
          box-shadow: 0 16px 60px rgba(139, 115, 85, 0.2);
          margin-top: 60px;
          z-index: 1;
        ">
          ${photoUrl ? `
            <img src="${photoUrl}" style="
              width: 100%;
              height: 100%;
              object-fit: cover;
            " crossorigin="anonymous">
          ` : `
            <div style="
              width: 100%;
              height: 100%;
              background: linear-gradient(135deg, #e8e0d5 0%, #d4c4b0 100%);
              display: flex;
              align-items: center;
              justify-content: center;
              font-size: 120px;
            ">🐾</div>
          `}
        </div>

        <!-- 宠物信息 -->
        <div style="
          text-align: center;
          margin-top: 50px;
          z-index: 1;
        ">
          <div style="
            font-size: 64px;
            font-weight: 600;
            color: ${styleConfig.textColor};
            margin-bottom: 16px;
            letter-spacing: 4px;
          ">${petData.name} 🐾</div>
          <div style="
            font-size: 32px;
            color: ${styleConfig.accentColor};
            font-weight: 400;
          ">${years}</div>
        </div>

        <!-- 文案 -->
        <div style="
          text-align: center;
          margin-top: 40px;
          padding: 0 80px;
          z-index: 1;
        ">
          <p style="
            font-size: 40px;
            color: ${styleConfig.textColor};
            line-height: 1.6;
            font-style: italic;
            margin: 0;
          ">"${quote}"</p>
        </div>

        <!-- 底部二维码区域 -->
        <div style="
          position: absolute;
          bottom: 60px;
          display: flex;
          align-items: center;
          gap: 24px;
          padding: 24px 40px;
          background: rgba(255, 255, 255, 0.8);
          border-radius: 16px;
          z-index: 1;
        ">
          <div style="
            width: 100px;
            height: 100px;
            background: #fff;
            border-radius: 12px;
            display: flex;
            align-items: center;
            justify-content: center;
            font-size: 60px;
            box-shadow: 0 4px 16px rgba(139, 115, 85, 0.1);
          ">📱</div>
          <div style="
            font-size: 28px;
            color: ${styleConfig.accentColor};
            line-height: 1.4;
          ">
            <div>扫码为Ta献花 🌸</div>
            <div style="font-size: 22px; opacity: 0.8; margin-top: 4px;">彼念 - 宠物纪念平台</div>
          </div>
        </div>
      </div>
    `;
  },

  /**
   * 格式化宠物年份
   */
  formatPetYears(petData) {
    if (!petData.birthday) return '';
    const birth = new Date(petData.birthday);
    const birthYear = birth.getFullYear();

    if (petData.passedDate) {
      const passed = new Date(petData.passedDate);
      const passedYear = passed.getFullYear();
      return `${birthYear} - ${passedYear}`;
    }
    return `${birthYear}年至今`;
  },

  /**
   * 生成分享图片
   * @returns {Promise<string>} base64图片数据
   */
  async generateShareImage() {
    // 检查html2canvas是否可用
    if (typeof html2canvas === 'undefined') {
      throw new Error('请先加载html2canvas库');
    }

    // 创建临时容器
    const container = document.createElement('div');
    container.innerHTML = this.generateCardHTML();
    container.style.position = 'fixed';
    container.style.left = '-9999px';
    container.style.top = '0';
    document.body.appendChild(container);

    try {
      const cardElement = container.querySelector('.share-card');

      // 使用html2canvas生成图片
      const canvas = await html2canvas(cardElement, {
        scale: 1,
        useCORS: true,
        allowTaint: true,
        backgroundColor: null,
        logging: false
      });

      // 转换为base64
      const imageData = canvas.toDataURL('image/jpeg', 0.9);
      return imageData;
    } finally {
      // 清理临时容器
      document.body.removeChild(container);
    }
  },

  /**
   * 下载图片
   * @param {string} imageData - base64图片数据
   * @param {string} filename - 文件名
   */
  downloadImage(imageData, filename = 'share-card.jpg') {
    const link = document.createElement('a');
    link.href = imageData;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  },

  /**
   * 调用微信分享（预留接口）
   * @param {Object} options - 分享选项
   */
  async shareToWeChat(options = {}) {
    // 生成图片
    const imageData = await this.generateShareImage();

    // 检查是否支持原生分享API
    if (navigator.share) {
      try {
        // 将base64转换为blob
        const response = await fetch(imageData);
        const blob = await response.blob();
        const file = new File([blob], 'share-card.jpg', { type: 'image/jpeg' });

        await navigator.share({
          title: `纪念${this.currentConfig.petData?.name || '我的宠物'}`,
          text: this.currentConfig.quote,
          files: [file]
        });
        return { success: true, type: 'native' };
      } catch (error) {
        if (error.name !== 'AbortError') {
          console.error('原生分享失败:', error);
        }
      }
    }

    // 返回图片数据供弹窗使用
    return {
      success: true,
      type: 'image',
      imageData: imageData
    };
  },

  /**
   * 分享设置弹窗
   */
  showShareModal() {
    // 创建弹窗
    const modal = document.createElement('div');
    modal.id = 'shareModal';
    modal.className = 'share-modal-overlay';
    modal.innerHTML = this.getShareModalHTML();

    document.body.appendChild(modal);

    // 绑定事件
    this.bindModalEvents(modal);

    // 显示动画
    requestAnimationFrame(() => {
      modal.classList.add('active');
    });

    // 预览初始卡片
    this.updateCardPreview();
  },

  /**
   * 获取弹窗HTML
   */
  getShareModalHTML() {
    const styles = this.getCardStyles();
    const quotes = this.getQuoteTemplates();

    return `
      <div class="share-modal-container">
        <div class="share-modal-header">
          <h3>分享纪念</h3>
          <button class="share-modal-close" onclick="ShareService.closeModal()">&times;</button>
        </div>

        <div class="share-modal-body">
          <!-- 卡片预览 -->
          <div class="share-card-preview-section">
            <p class="preview-label">卡片预览</p>
            <div class="share-card-preview" id="shareCardPreview"></div>
          </div>

          <!-- 选项设置 -->
          <div class="share-options-section">
            <!-- 文案选择 -->
            <div class="share-option-group">
              <label class="option-label">选择文案</label>
              <select class="quote-select" id="quoteSelect">
                ${quotes.map(q => `
                  <option value="${q.text}" ${q.text === this.currentConfig.quote ? 'selected' : ''}>
                    ${q.emoji} ${q.text}
                  </option>
                `).join('')}
              </select>
            </div>

            <!-- 样式选择 -->
            <div class="share-option-group">
              <label class="option-label">选择样式</label>
              <div class="style-options">
                ${Object.entries(styles).map(([key, style]) => `
                  <div class="style-option ${key === this.currentConfig.style ? 'active' : ''}"
                       data-style="${key}" onclick="ShareService.selectStyle('${key}')">
                    <div class="style-icon">${style.emoji}</div>
                    <div class="style-name">${style.name}</div>
                  </div>
                `).join('')}
              </div>
            </div>
          </div>
        </div>

        <!-- 分享按钮 -->
        <div class="share-modal-footer">
          <button class="generate-share-btn" id="generateShareBtn" onclick="ShareService.generateAndShare()">
            <span>📤</span>
            <span>生成并分享</span>
          </button>
        </div>
      </div>

      <!-- 加载状态 -->
      <div class="share-loading-overlay" id="shareLoadingOverlay">
        <div class="loading-spinner"></div>
        <p>正在生成分享卡片...</p>
      </div>

      <!-- 分享结果弹窗 -->
      <div class="share-result-overlay" id="shareResultOverlay" style="display: none;">
        <div class="share-result-panel">
          <h4>长按保存图片</h4>
          <img id="shareResultImage" src="" alt="分享卡片">
          <button class="btn btn-secondary" onclick="ShareService.closeResultPanel()">关闭</button>
        </div>
      </div>
    `;
  },

  /**
   * 绑定弹窗事件
   */
  bindModalEvents(modal) {
    // 文案选择
    const quoteSelect = modal.querySelector('#quoteSelect');
    if (quoteSelect) {
      quoteSelect.addEventListener('change', (e) => {
        this.setConfig('quote', e.target.value);
        this.updateCardPreview();
      });
    }

    // 点击遮罩关闭
    modal.addEventListener('click', (e) => {
      if (e.target === modal) {
        this.closeModal();
      }
    });
  },

  /**
   * 选择样式
   */
  selectStyle(style) {
    this.setConfig('style', style);

    // 更新UI
    document.querySelectorAll('.style-option').forEach(el => {
      el.classList.toggle('active', el.dataset.style === style);
    });

    this.updateCardPreview();
  },

  /**
   * 更新卡片预览
   */
  updateCardPreview() {
    const preview = document.getElementById('shareCardPreview');
    if (preview) {
      preview.innerHTML = this.generateCardHTML();
      // 缩放预览以适应容器
      const card = preview.querySelector('.share-card');
      if (card) {
        card.style.transform = 'scale(0.35)';
        card.style.transformOrigin = 'top center';
        card.style.width = '1080px';
        card.style.height = '1080px';
        preview.style.height = '380px';
      }
    }
  },

  /**
   * 生成并分享
   */
  async generateAndShare() {
    const loadingOverlay = document.getElementById('shareLoadingOverlay');
    const generateBtn = document.getElementById('generateShareBtn');

    try {
      loadingOverlay.classList.add('active');
      generateBtn.disabled = true;
      generateBtn.classList.add('btn-loading');

      const result = await this.shareToWeChat();

      if (result.type === 'image') {
        // 显示结果面板
        const resultOverlay = document.getElementById('shareResultOverlay');
        const resultImage = document.getElementById('shareResultImage');
        resultImage.src = result.imageData;
        resultOverlay.style.display = 'flex';
      }

      // 触发分享成功回调
      if (this.onShareSuccess) {
        this.onShareSuccess();
      }
    } catch (error) {
      console.error('生成分享图片失败:', error);
      alert('生成分享图片失败，请重试');
    } finally {
      loadingOverlay.classList.remove('active');
      generateBtn.disabled = false;
      generateBtn.classList.remove('btn-loading');
    }
  },

  /**
   * 关闭结果面板
   */
  closeResultPanel() {
    const resultOverlay = document.getElementById('shareResultOverlay');
    if (resultOverlay) {
      resultOverlay.style.display = 'none';
    }
  },

  /**
   * 关闭弹窗
   */
  closeModal() {
    const modal = document.getElementById('shareModal');
    if (modal) {
      modal.classList.remove('active');
      setTimeout(() => {
        modal.remove();
      }, 300);
    }
  }
};

// 导出模块
if (typeof module !== 'undefined' && module.exports) {
  module.exports = ShareService;
}
