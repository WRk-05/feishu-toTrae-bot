const { execSync } = require('child_process');
const path = require('path');
const logger = require('../utils/logger');
const configService = require('./configService');

class TraeWindowService {
  constructor() {
    const defaultScriptPath = path.join(__dirname, '..', 'scripts', 'trae_monitor.py');
    this.scriptPath = configService.get('TRAE_SCRIPT_PATH') || defaultScriptPath;
    this.timeout = configService.get('TRAE_COMMAND_TIMEOUT') || 30000;
    this.msgSuffix = configService.get('TRAE_MSG_SUFFIX') || '';
    logger.info(`TRAE窗口服务初始化: msgSuffix=[${this.msgSuffix.substring(0, 50)}...]`);
  }

  async sendToTrae(message) {
    try {
      const defaultScriptPath = path.join(__dirname, '..', 'scripts', 'trae_monitor.py');
      const scriptPath = configService.get('TRAE_SCRIPT_PATH') || defaultScriptPath;
      const timeout = configService.get('TRAE_COMMAND_TIMEOUT') || 30000;
      const msgSuffix = configService.get('TRAE_MSG_SUFFIX') || '';
      const fullMessage = message + msgSuffix;
      logger.info(`向 Trea 发送消息: ${fullMessage.substring(0, 50)}...`);

      const command = `python "${scriptPath}" "${fullMessage.replace(/"/g, '\\"')}"`;

      const output = execSync(command, {
        encoding: 'utf8',
        timeout: timeout
      });

      const result = output.trim();
      logger.info(`Trea 自动化结果: ${result}`);

      const lastLine = result.split('\n').pop();
      if (lastLine.includes('成功') || lastLine.includes('success')) {
        return { success: true, message: '消息已发送到 Trea' };
      } else if (result.includes('window_not_found') || result.includes('窗口')) {
        return { success: false, message: '未找到 Trea 窗口' };
      } else if (result.includes('edit_not_found')) {
        return { success: false, message: '未找到输入框' };
      } else {
        return { success: false, message: `自动化失败: ${lastLine}` };
      }
    } catch (error) {
      logger.error('Trea 窗口操作失败:', error);
      return { success: false, message: `操作失败: ${error.message}` };
    }
  }
}

module.exports = new TraeWindowService();
