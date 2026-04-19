const { execSync } = require('child_process');
const path = require('path');
const fs = require('fs');
const os = require('os');
const logger = require('../utils/logger');
const configService = require('./configService');

class FeishuService {
  constructor() {
    this.scriptPath = path.join(__dirname, '..', 'scripts', 'send_feishu_message.py');
    this.tempFilePath = path.join(__dirname, '..', '..', 'temp_msg.json');
  }

  sendMessage(filePath = null) {
    try {
      return this.sendMessageFromFile(filePath);
    } catch (error) {
      logger.error('调用飞书服务失败:', error.message);
      return { success: false, error: error.message };
    }
  }

  sendMessageTo(content) {
    const chatId = configService.get('SINGLE_USER_CHAT_ID');
    const jsonFile = path.join(__dirname, '..', '..', `feishu_msg_${Date.now()}.json`);

    const msgData = {
      content: content,
      chat_id: chatId
    };

    fs.writeFileSync(jsonFile, JSON.stringify(msgData, null, 0), 'utf8');

    try {
      logger.info(`发送飞书消息, 长度: ${content.length}`);
      const command = `python "${this.scriptPath}" -j "${jsonFile}"`;
      const output = execSync(command, { encoding: 'utf8', timeout: 30000 });
      const result = JSON.parse(output.trim());
      return result;
    } catch (error) {
      logger.error('调用飞书服务失败:', error.message);
      return { success: false, error: error.message };
    } finally {
      if (fs.existsSync(jsonFile)) {
        fs.unlinkSync(jsonFile);
      }
    }
  }

  sendMessageFromFile(filePath = null) {
    const chatId = configService.get('SINGLE_USER_CHAT_ID');
    const targetFilePath = filePath || this.tempFilePath;
    
    if (!fs.existsSync(targetFilePath)) {
      logger.error('临时消息文件不存在:', targetFilePath);
      return { success: false, error: '临时消息文件不存在' };
    }

    try {
      const msgData = JSON.parse(fs.readFileSync(targetFilePath, 'utf8'));
      const content = msgData.content;

      logger.info(`发送飞书消息, 长度: ${content.length}`);
      const command = `python "${this.scriptPath}" -j "${targetFilePath}"`;
      const output = execSync(command, { encoding: 'utf8', timeout: 30000 });

      const result = JSON.parse(output.trim());
      return result;
    } catch (error) {
      logger.error('调用飞书服务失败:', error.message);
      return { success: false, error: error.message };
    } finally {
      // 只删除默认的临时文件，不删除用户指定的文件
      if (!filePath && fs.existsSync(this.tempFilePath)) {
        fs.unlinkSync(this.tempFilePath);
      }
    }
  }
}

module.exports = new FeishuService();