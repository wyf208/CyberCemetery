/**
 * 彼念 - 温馨背景音乐播放器
 * 自动播放神秘园 Secret Garden 风格的治愈系音乐
 * @version 3.0 - 更换为神秘园风格音乐，更温馨静谧
 * @update 2026-03-14 - 根据总裁要求更换背景音乐
 */

const MusicPlayer = {
  // 治愈系背景音乐 - Secret Garden 神秘园风格 + Bandari 班得瑞
  // 使用本地音乐文件，契合宠物缅怀主题
  playlist: [
    {
      title: 'Papillon',
      artist: 'Secret Garden',
      url: '/music/Secret Garden - Papillon.flac',
      duration: 213
    },
    {
      title: 'The First Snowflakes',
      artist: 'Bandari',
      url: '/music/Bandari - The First Snowflakes.mp3',
      duration: 245
    }
  ],

  // 预加载配置
  preloadConfig: {
    enabled: true,
    maxConcurrent: 2,  // 最多同时预加载2首
    preloadNext: true  // 自动预加载下一首
  },

  currentTrack: 0,
  isPlaying: false,
  audio: null,
  volume: 0.3, // 默认音量 30%，轻柔背景
  bufferedTracks: new Map(), // 缓存已加载的音频
  isLoading: false,

  // SPA 模式下的持久化容器
  persistentContainer: null,
  initialized: false,

  init() {
    // 防止重复初始化（SPA 模式下可能多次调用）
    if (this.initialized) {
      console.log('[MusicPlayer] 已经初始化，跳过');
      return;
    }
    this.initialized = true;

    // 检查用户之前的选择
    const savedState = localStorage.getItem('bn_musicState');
    if (savedState) {
      const state = JSON.parse(savedState);
      this.currentTrack = state.track || 0;
      this.volume = state.volume || 0.3;
      this.hasUserStopped = state.hasUserStopped || false;
    }

    // 创建持久化容器（SPA 模式下不会被替换）
    this.createPersistentContainer();

    // 检查是否已存在音频实例（SPA 导航后）
    const existingAudio = document.getElementById('bn-persistent-audio');
    if (existingAudio && existingAudio.bnMusicPlayer) {
      console.log('[MusicPlayer] 恢复已存在的音频实例');
      this.audio = existingAudio;
      this.restoreFromExisting();
    } else {
      this.createPlayer();
    }

    this.createControls();
    this.setupPreload();

    // 尝试自动播放（需要用户交互后才能播放）
    document.addEventListener('click', () => {
      if (!this.isPlaying && !this.hasUserStopped) {
        this.play();
      }
    }, { once: true });

    // 监听网络状态，恢复播放
    window.addEventListener('online', () => {
      if (this.isPlaying && this.audio && this.audio.paused) {
        this.audio.play().catch(() => {});
      }
    });

    // SPA 页面切换事件监听
    document.addEventListener('spa:pageload', () => {
      // 页面切换后确保控制面板存在
      this.ensureControlsExist();
    });

    console.log('[MusicPlayer] 初始化完成，SPA 模式就绪');
  },

  // 创建持久化容器（挂载到 documentElement，不受 body 替换影响）
  createPersistentContainer() {
    if (this.persistentContainer) return;

    this.persistentContainer = document.createElement('div');
    this.persistentContainer.id = 'bn-music-persistent-container';
    this.persistentContainer.style.cssText = `
      position: fixed;
      z-index: 99999;
      pointer-events: none;
    `;

    // 挂载到 documentElement 而不是 body
    document.documentElement.appendChild(this.persistentContainer);
  },

  // 从已存在的音频实例恢复状态
  restoreFromExisting() {
    // 恢复播放状态
    this.isPlaying = !this.audio.paused;
    this.currentTrack = parseInt(this.audio.dataset.trackIndex || '0');
    this.volume = parseFloat(this.audio.dataset.volume || '0.3');

    // 重新绑定事件
    this.bindAudioEvents();

    // 更新 UI
    this.updatePlayButton();
    this.updateControlIcon();
  },

  // 确保控制面板存在
  ensureControlsExist() {
    // 检查控制按钮是否存在
    if (!document.getElementById('musicControl')) {
      this.createControls();
    }

    // 确保持久化容器挂载
    if (!document.getElementById('bn-music-persistent-container')) {
      document.documentElement.appendChild(this.persistentContainer);
    }
  },

  // 绑定音频事件
  bindAudioEvents() {
    if (!this.audio) return;

    this.audio.addEventListener('ended', () => this.next());

    this.audio.addEventListener('error', (e) => {
      const errorCode = this.audio.error ? this.audio.error.code : 'unknown';
      console.error('[MusicPlayer] 音乐加载失败:', errorCode);
      this.errorCount = (this.errorCount || 0) + 1;
      if (this.errorCount < this.playlist.length) {
        setTimeout(() => this.next(), 2000);
      }
    });

    this.audio.addEventListener('canplay', () => {
      this.errorCount = 0;
    });
  },

  // 设置预加载
  setupPreload() {
    if (!this.preloadConfig.enabled) return;

    // 预加载当前曲目
    this.preloadTrack(this.currentTrack);

    // 预加载下一首
    if (this.preloadConfig.preloadNext) {
      const nextTrack = (this.currentTrack + 1) % this.playlist.length;
      setTimeout(() => this.preloadTrack(nextTrack), 5000);
    }
  },

  // 预加载指定曲目
  preloadTrack(index) {
    const track = this.playlist[index];
    if (!track || this.bufferedTracks.has(index)) return;

    const audio = new Audio();
    audio.preload = 'metadata';
    audio.src = track.url;

    // 加载完成后缓存
    audio.addEventListener('canplaythrough', () => {
      this.bufferedTracks.set(index, true);
      console.log(`[MusicPlayer] 预加载完成: ${track.title}`);
    }, { once: true });

    // 错误处理
    audio.addEventListener('error', () => {
      console.warn(`[MusicPlayer] 预加载失败: ${track.title}`);
    }, { once: true });

    audio.load();
  },

  createPlayer() {
    // 创建持久化的音频元素
    this.audio = document.createElement('audio');
    this.audio.id = 'bn-persistent-audio';
    this.audio.preload = 'auto';
    this.audio.src = this.playlist[this.currentTrack].url;
    this.audio.volume = this.volume;
    this.audio.loop = false;

    // 添加标记以便 SPA 导航后识别
    this.audio.bnMusicPlayer = true;
    this.audio.dataset.trackIndex = this.currentTrack;
    this.audio.dataset.volume = this.volume;

    // 挂载到持久化容器
    if (this.persistentContainer) {
      this.persistentContainer.appendChild(this.audio);
    } else {
      document.body.appendChild(this.audio);
    }

    // 绑定音频事件
    this.bindAudioEvents();

    // 加载状态监听
    this.audio.addEventListener('loadstart', () => {
      this.isLoading = true;
      this.updateLoadingState();
    });

    this.audio.addEventListener('canplay', () => {
      this.isLoading = false;
      this.updateLoadingState();
    });

    this.audio.addEventListener('waiting', () => {
      this.isLoading = true;
      this.updateLoadingState();
    });

    this.audio.addEventListener('playing', () => {
      this.isLoading = false;
      this.updateLoadingState();
    });

    // 进度更新
    this.audio.addEventListener('timeupdate', () => {
      if (this.audio.duration && isFinite(this.audio.duration)) {
        const progress = (this.audio.currentTime / this.audio.duration) * 100;
        const bar = document.getElementById('musicProgressBar');
        if (bar) bar.style.width = progress + '%';
      }
    });
  },

  // 更新加载状态显示
  updateLoadingState() {
    const playBtn = document.getElementById('musicPlayBtn');
    if (playBtn && this.isLoading) {
      playBtn.innerHTML = '<span class="loading-spinner"></span>';
      playBtn.style.pointerEvents = 'none';
    } else if (playBtn) {
      this.updatePlayButton();
      playBtn.style.pointerEvents = 'auto';
    }
  },

  createControls() {
    // 检查是否已存在控制按钮
    if (document.getElementById('musicControl')) return;

    // 创建音乐控制按钮
    const controlBtn = document.createElement('button');
    controlBtn.id = 'musicControl';
    controlBtn.className = 'music-control';
    controlBtn.innerHTML = '🎵';
    controlBtn.title = '点击播放/暂停背景音乐';

    // 创建音乐面板
    const panel = document.createElement('div');
    panel.id = 'musicPanel';
    panel.className = 'music-panel';
    panel.innerHTML = `
      <div class="music-panel-header">
        <span class="music-icon">🎵</span>
        <span class="music-title">背景音乐</span>
        <button class="music-close" onclick="MusicPlayer.togglePanel()">×</button>
      </div>
      <div class="music-info">
        <div class="music-track-name">${this.playlist[this.currentTrack].title}</div>
        <div class="music-track-artist">${this.playlist[this.currentTrack].artist}</div>
      </div>
      <div class="music-progress">
        <div class="music-progress-bar" id="musicProgressBar"></div>
      </div>
      <div class="music-controls">
        <button onclick="MusicPlayer.prev()" title="上一首">⏮</button>
        <button onclick="MusicPlayer.toggle()" id="musicPlayBtn" title="播放/暂停">▶</button>
        <button onclick="MusicPlayer.next()" title="下一首">⏭</button>
      </div>
      <div class="music-volume">
        <span>🔊</span>
        <input type="range" min="0" max="100" value="${this.volume * 100}"
               onchange="MusicPlayer.setVolume(this.value)">
      </div>
    `;

    // 挂载到持久化容器
    if (this.persistentContainer) {
      // 控制按钮需要可见，所以使用 fixed 定位
      controlBtn.style.cssText = `
        position: fixed;
        bottom: 30px;
        right: 30px;
        width: 50px;
        height: 50px;
        border-radius: 50%;
        background: linear-gradient(135deg, #8b7355 0%, #6b5a45 100%);
        border: none;
        color: white;
        font-size: 1.5rem;
        cursor: pointer;
        box-shadow: 0 4px 15px rgba(139, 115, 85, 0.3);
        transition: all 0.3s ease;
        z-index: 1000;
        pointer-events: auto;
      `;

      panel.style.cssText = `
        position: fixed;
        bottom: 90px;
        right: 30px;
        width: 280px;
        background: rgba(255, 255, 255, 0.98);
        border-radius: 16px;
        box-shadow: 0 8px 32px rgba(0, 0, 0, 0.15);
        padding: 20px;
        opacity: 0;
        visibility: hidden;
        transform: translateY(10px);
        transition: all 0.3s ease;
        z-index: 1000;
        pointer-events: auto;
      `;

      document.body.appendChild(controlBtn);
      document.body.appendChild(panel);
    } else {
      document.body.appendChild(controlBtn);
      document.body.appendChild(panel);
    }

    // 点击控制按钮展开/收起面板
    controlBtn.addEventListener('click', () => this.togglePanel());

    // 点击面板外部关闭
    document.addEventListener('click', (e) => {
      if (!panel.contains(e.target) && e.target !== controlBtn) {
        panel.classList.remove('show');
      }
    });
  },

  togglePanel() {
    const panel = document.getElementById('musicPanel');
    panel.classList.toggle('show');
  },

  play() {
    if (!this.audio) this.createPlayer();

    // 确保音频已加载完成再播放
    const tryPlay = () => {
      this.audio.play().then(() => {
        this.isPlaying = true;
        this.hasUserStopped = false;
        this.updatePlayButton();
        this.updateControlIcon();
        this.saveState();
      }).catch(err => {
        console.log('[MusicPlayer] 播放被阻止:', err.message);
        // 如果是用户交互问题，保持暂停状态
        if (err.name === 'NotAllowedError') {
          console.log('[MusicPlayer] 需要用户交互才能播放');
        }
      });
    };

    // 如果音频还没准备好，等待 loadedmetadata 事件
    if (this.audio.readyState < 2) { // HAVE_CURRENT_DATA = 2
      console.log('[MusicPlayer] 等待音频加载...');
      this.isLoading = true;
      this.updateLoadingState();

      const onCanPlay = () => {
        this.isLoading = false;
        this.updateLoadingState();
        tryPlay();
        this.audio.removeEventListener('canplay', onCanPlay);
      };
      this.audio.addEventListener('canplay', onCanPlay, { once: true });

      // 超时处理
      setTimeout(() => {
        if (this.isLoading) {
          this.isLoading = false;
          this.updateLoadingState();
          console.warn('[MusicPlayer] 音频加载超时，尝试播放');
          tryPlay();
        }
      }, 5000);
    } else {
      tryPlay();
    }
  },

  pause() {
    if (this.audio) {
      this.audio.pause();
      this.isPlaying = false;
      this.hasUserStopped = true;
      this.updatePlayButton();
      this.updateControlIcon();
    }
  },

  toggle() {
    if (this.isPlaying) {
      this.pause();
    } else {
      this.play();
    }
  },

  next() {
    this.currentTrack = (this.currentTrack + 1) % this.playlist.length;
    this.errorCount = 0; // 重置错误计数
    this.loadTrack();
    if (this.isPlaying) this.play();
  },

  prev() {
    this.currentTrack = (this.currentTrack - 1 + this.playlist.length) % this.playlist.length;
    this.errorCount = 0; // 重置错误计数
    this.loadTrack();
    if (this.isPlaying) this.play();
  },

  loadTrack() {
    if (!this.audio) return;

    const track = this.playlist[this.currentTrack];
    console.log(`[MusicPlayer] 加载音轨: ${track.title} - ${track.url}`);

    // 重置音频状态和进度
    this.audio.pause();
    this.audio.currentTime = 0;
    this.isLoading = true;
    this.updateLoadingState();

    // 重置进度条显示
    const bar = document.getElementById('musicProgressBar');
    if (bar) bar.style.width = '0%';

    // 检查是否支持快速切换
    if (this.bufferedTracks.has(this.currentTrack)) {
      console.log(`[MusicPlayer] 快速切换: ${track.title}`);
    }

    // 设置新的音频源
    this.audio.src = track.url;
    this.audio.load(); // 强制重新加载

    // 更新面板显示
    const nameEl = document.querySelector('.music-track-name');
    const artistEl = document.querySelector('.music-track-artist');
    if (nameEl) nameEl.textContent = track.title;
    if (artistEl) artistEl.textContent = track.artist;

    // 预加载下一首
    if (this.preloadConfig.preloadNext) {
      const nextTrack = (this.currentTrack + 1) % this.playlist.length;
      this.preloadTrack(nextTrack);
    }
  },

  // 预加载下一首（在适当时机调用）
  preloadNextTrack() {
    if (!this.preloadConfig.preloadNext) return;
    const nextIndex = (this.currentTrack + 1) % this.playlist.length;
    this.preloadTrack(nextIndex);
  },

  setVolume(value) {
    this.volume = value / 100;
    if (this.audio) {
      this.audio.volume = this.volume;
    }
    this.saveState();
  },

  updatePlayButton() {
    const btn = document.getElementById('musicPlayBtn');
    if (btn) {
      btn.innerHTML = this.isPlaying ? '⏸' : '▶';
    }
  },

  updateControlIcon() {
    const btn = document.getElementById('musicControl');
    if (btn) {
      btn.innerHTML = this.isPlaying ? '🎵' : '🔇';
      btn.classList.toggle('playing', this.isPlaying);
    }
  },

  saveState() {
    localStorage.setItem('bn_musicState', JSON.stringify({
      track: this.currentTrack,
      volume: this.volume,
      isPlaying: this.isPlaying
    }));

    // 同步到音频元素的 dataset（SPA 导航后恢复用）
    if (this.audio) {
      this.audio.dataset.trackIndex = this.currentTrack;
      this.audio.dataset.volume = this.volume;
      this.audio.dataset.isPlaying = this.isPlaying;
    }
  }
};

// SPA 兼容的初始化
function initMusicPlayer() {
  // 检查是否已有全局实例
  if (window.MusicPlayer && window.MusicPlayer.initialized) {
    console.log('[MusicPlayer] 全局实例已存在，恢复控制面板');
    window.MusicPlayer.ensureControlsExist();
    return;
  }

  // 检查是否已有持久化的音频元素（SPA 导航后）
  const existingAudio = document.getElementById('bn-persistent-audio');
  if (existingAudio && existingAudio.bnMusicPlayer) {
    console.log('[MusicPlayer] 发现持久化音频，恢复实例');
    // 音频在播放，恢复 UI
    MusicPlayer.restoreFromExisting();
    MusicPlayer.ensureControlsExist();
    return;
  }

  // 全新初始化
  MusicPlayer.init();
}

// 页面加载完成后初始化（支持 SPA）
if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', initMusicPlayer);
} else {
  initMusicPlayer();
}

// 监听 SPA 页面切换事件
document.addEventListener('spa:pageload', () => {
  console.log('[MusicPlayer] SPA 页面切换，确保控制面板存在');
  setTimeout(() => {
    MusicPlayer.ensureControlsExist();
    MusicPlayer.updatePlayButton();
    MusicPlayer.updateControlIcon();
  }, 100);
});
