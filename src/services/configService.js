const fs = require('fs');
const path = require('path');
const logger = require('../utils/logger');

class ConfigService {
  constructor() {
    this.configPath = path.join(__dirname, '..', '..', 'config.json');
    this.config = this.loadConfig();
  }

  loadConfig() {
    try {
      if (fs.existsSync(this.configPath)) {
        const data = fs.readFileSync(this.configPath, 'utf8');
        const config = JSON.parse(data);
        logger.info('配置文件加载成功:', this.configPath);
        return this.validateConfig(config);
      }
    } catch (error) {
      logger.error('加载配置文件失败:', error);
    }
    return this.getDefaultConfig();
  }

  validateConfig(config) {
    const defaults = this.getDefaultConfig();
    return {
      SINGLE_USER_CHAT_ID: config.SINGLE_USER_CHAT_ID || defaults.SINGLE_USER_CHAT_ID,
      FEISHU_APP_ID: config.FEISHU_APP_ID || defaults.FEISHU_APP_ID,
      FEISHU_APP_SECRET: config.FEISHU_APP_SECRET || defaults.FEISHU_APP_SECRET,
      PORT: config.PORT || defaults.PORT,
      MESSAGE_POLL_INTERVAL: config.MESSAGE_POLL_INTERVAL || defaults.MESSAGE_POLL_INTERVAL,
      MESSAGE_TIMEOUT_FIRST: config.MESSAGE_TIMEOUT_FIRST || defaults.MESSAGE_TIMEOUT_FIRST,
      MESSAGE_TIMEOUT_RETRY: config.MESSAGE_TIMEOUT_RETRY || defaults.MESSAGE_TIMEOUT_RETRY,
      TRAE_COMMAND_TIMEOUT: config.TRAE_COMMAND_TIMEOUT || defaults.TRAE_COMMAND_TIMEOUT,
      TRAE_MSG_SUFFIX: config.TRAE_MSG_SUFFIX || defaults.TRAE_MSG_SUFFIX,
      AUTO_SEND_FEISHU: config.AUTO_SEND_FEISHU ?? defaults.AUTO_SEND_FEISHU
    };
  }

  getDefaultConfig() {
    return {
      SINGLE_USER_CHAT_ID: 'oc-test-chat-id-placeholder',
      FEISHU_APP_ID: '',
      FEISHU_APP_SECRET: '',
      PORT: 3000,
      MESSAGE_POLL_INTERVAL: 3000,
      MESSAGE_TIMEOUT_FIRST: 20000,
      MESSAGE_TIMEOUT_RETRY: 20000,
      TRAE_COMMAND_TIMEOUT: 30000,
      TRAE_MSG_SUFFIX: '【并在处理完后，将所有处理过程与处理结果分条分点发送飞书消息，参考API_Documentation.md文档】',
      AUTO_SEND_FEISHU: true
    };
  }

  saveConfig() {
    try {
      fs.writeFileSync(this.configPath, JSON.stringify(this.config, null, 2), 'utf8');
      logger.info('配置文件已保存:', this.configPath);
      return true;
    } catch (error) {
      logger.error('保存配置文件失败:', error);
      return false;
    }
  }

  reload() {
    this.config = this.loadConfig();
    logger.info('配置文件已重新加载');
    return this.config;
  }

  watchFile() {
    let lastMtime = null;
    try {
      const stats = fs.statSync(this.configPath);
      lastMtime = stats.mtimeMs;
    } catch (e) {}

    fs.watch(this.configPath, (eventType) => {
      if (eventType === 'change') {
        setTimeout(() => {
          try {
            const stats = fs.statSync(this.configPath);
            if (lastMtime !== null && stats.mtimeMs !== lastMtime) {
              lastMtime = stats.mtimeMs;
              logger.info('检测到配置文件变化，自动重新加载...');
              this.reload();
            } else if (lastMtime === null) {
              lastMtime = stats.mtimeMs;
            }
          } catch (e) {
            logger.error('自动重新加载配置文件失败:', e.message);
          }
        }, 100);
      }
    });
    logger.info('配置文件监控已启动:', this.configPath);
  }

  get(key) {
    return this.config[key];
  }

  getAll() {
    return { ...this.config };
  }

  set(key, value) {
    if (key in this.config) {
      this.config[key] = value;
      logger.info(`配置更新: ${key} = ${value}`);
      return true;
    }
    return false;
  }

  update(newConfig) {
    const validated = this.validateConfig(newConfig);
    this.config = validated;
    return this.saveConfig();
  }
}

const configService = new ConfigService();
module.exports = configService;

configService.watchFile();