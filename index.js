const express = require('express');
const helmet = require('helmet');
const lark = require('@larksuiteoapi/node-sdk');
const configService = require('./src/services/configService');
const messageService = require('./src/services/messageService');
const traeWindowService = require('./src/services/traeWindowService');
const feishuService = require('./src/services/feishuService');
const logger = require('./src/utils/logger');

function formatFeishuText(content) {
  if (!content) return { text: '' };
  let text = String(content);
  text = text.replace(/\*\*(.+?)\*\*/g, '$1');
  text = text.replace(/\*(.+?)\*/g, '$1');
  text = text.replace(/`(.+?)`/g, '$1');
  text = text.replace(/#+\s*/g, '');
  text = text.replace(/```[\s\S]*?```/g, (match) => match.replace(/```/g, ''));
  text = text.replace(/^\s*[-*+]\s+/gm, '• ');
  text = text.replace(/^\s*\d+\.\s+/gm, (match) => match.trim() + ' ');
  return { text };
}

function splitLongMessage(content, maxLength = 4000) {
  if (content.length <= maxLength) return [content];
  const paragraphs = content.split(/\n\n+/);
  const chunks = [];
  let currentChunk = '';
  for (const para of paragraphs) {
    if ((currentChunk + '\n\n' + para).length <= maxLength) {
      currentChunk = currentChunk ? currentChunk + '\n\n' + para : para;
    } else {
      if (currentChunk) chunks.push(currentChunk);
      if (para.length > maxLength) {
        const lines = para.split('\n');
        currentChunk = '';
        for (const line of lines) {
          if ((currentChunk + '\n' + line).length <= maxLength) {
            currentChunk = currentChunk ? currentChunk + '\n' + line : line;
          } else {
            if (currentChunk) chunks.push(currentChunk);
            if (line.length > maxLength) {
              for (let i = 0; i < line.length; i += maxLength - 100) {
                chunks.push(line.substring(i, i + maxLength - 100));
              }
              currentChunk = '';
            } else {
              currentChunk = line;
            }
          }
        }
      } else {
        currentChunk = para;
      }
    }
  }
  if (currentChunk) chunks.push(currentChunk);
  return chunks;
}

async function sendFeishuMessage(client, receiveId, content, msgType = 'text') {
  const formatted = formatFeishuText(content);
  const chunks = splitLongMessage(formatted.text);
  const results = [];

  for (let i = 0; i < chunks.length; i++) {
    const chunk = chunks[i];
    try {
      const result = feishuService.sendMessageTo(chunk);
      if (result.success) {
        results.push({ success: true, index: i });
      } else {
        results.push({ success: false, index: i, error: result.error });
      }
    } catch (error) {
      logger.error(`发送飞书消息片段 ${i + 1} 失败:`, error);
      results.push({ success: false, index: i, error: error.message });
    }
  }
  return results;
}

const app = express();
const appId = configService.get('FEISHU_APP_ID');
const appSecret = configService.get('FEISHU_APP_SECRET');
const PORT = configService.get('PORT');
const chatId = configService.get('SINGLE_USER_CHAT_ID');

logger.info('飞书配置检查:', {
  appId: appId ? '已配置' : '未配置',
  appSecret: appSecret ? '已配置' : '未配置',
  PORT: PORT,
  chatId: chatId
});

const client = new lark.Client({
  appId: appId,
  appSecret: appSecret,
  logger: logger
});

const wsClient = new lark.WSClient({
  appId: appId,
  appSecret: appSecret,
  loggerLevel: lark.LoggerLevel.info
});

const timeoutFirst = configService.get('MESSAGE_TIMEOUT_FIRST');
const timeoutRetry = configService.get('MESSAGE_TIMEOUT_RETRY');
messageService.setTimeoutValues(timeoutFirst, timeoutRetry);
logger.info(`超时配置已加载: 首次=${timeoutFirst}ms, 重试=${timeoutRetry}ms`);

function getChatId() {
  return configService.get('SINGLE_USER_CHAT_ID');
}

function handleTimeout(messageId) {
  const currentChatId = getChatId();
  logger.warn(`消息 ${messageId} AI响应超时（${timeoutFirst}ms内未入库），发送处理中通知到飞书: ${currentChatId}`);
  const content = `⏳ 正在处理中，请稍候...\n\n您发送的消息已收到，AI正在处理中，预计还需要一些时间。`;
  sendFeishuMessage(client, currentChatId, content);
}

function handleRetryTimeout(messageId) {
  const currentChatId = getChatId();
  const totalTimeout = timeoutFirst + timeoutRetry;
  logger.warn(`消息 ${messageId} AI响应再次超时（${totalTimeout}ms），发送处理失败通知到飞书: ${currentChatId}`);
  const content = `❌ 消息处理失败\n\n很抱歉，您的请求处理超时（${totalTimeout}ms内未收到AI响应）。\n\n可能的原因：\n• Trae IDE未启动或未响应\n• 网络连接问题\n• AI服务暂时不可用\n\n请稍后重试，或检查Trae IDE状态。`;
  sendFeishuMessage(client, currentChatId, content);
}

wsClient.start({
  eventDispatcher: new lark.EventDispatcher({}).register({
    'im.message.receive_v1': async (data) => {
      try {
        logger.info('收到飞书消息:', JSON.stringify(data));
        const message = data.message || {};
        const sender = data.sender || {};
        const senderId = sender.sender_id || {};
        const messageId = message.message_id || messageService.generateMessageId();
        const content = message.content ? JSON.parse(message.content).text || '' : '';

        if (messageService.isDuplicate(messageId)) {
          return;
        }
        messageService.markAsProcessed(messageId);

        logger.info(`收到用户消息: ${content.substring(0, 50)}...`);

        messageService.startTimeoutMonitor(messageId, handleTimeout, handleRetryTimeout);

        traeWindowService.sendToTrae(content).then(result => {
          if (result.success) {
            logger.info(`已成功注入 TRAE 聊天窗口: ${messageId}`);
          } else {
            logger.warn(`窗口自动化注入失败: ${result.message}`);
            messageService.cancelTimeoutMonitor(messageId);
            sendFeishuMessage(client, getChatId(), `❌ 消息处理失败: ${result.message}`);
          }
        }).catch(error => {
          logger.error('调用窗口自动化服务失败:', error);
          messageService.cancelTimeoutMonitor(messageId);
          sendFeishuMessage(client, getChatId(), `❌ 消息处理失败: ${error.message}`);
        });
      } catch (error) {
        logger.error('处理消息失败:', error);
      }
    }
  })
});

app.use(express.json());
app.use(helmet());

app.get('/health', (req, res) => {
  res.json({ status: 'ok' });
});

app.get('/api/config', (req, res) => {
  const config = configService.getAll();
  delete config.FEISHU_APP_SECRET;
  res.json(config);
});

app.put('/api/config', (req, res) => {
  try {
    const { key, value } = req.body;
    if (key && value !== undefined) {
      if (configService.set(key, value)) {
        return res.json({ success: true, message: `配置 ${key} 已更新` });
      }
      return res.status(400).json({ success: false, error: '无效的配置项' });
    }
    if (req.body.config) {
      configService.update(req.body.config);
      return res.json({ success: true, message: '配置已更新' });
    }
    res.status(400).json({ success: false, error: '请提供 key/value 或 config 对象' });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

app.post('/api/send', async (req, res) => {
  try {
    const { filePath } = req.body;
    const result = feishuService.sendMessage(filePath);
    if (result.success) {
      res.json({ success: true, message: '消息已发送' });
    } else {
      res.status(500).json({ success: false, error: result.error });
    }
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

app.post('/api/ai-responses', async (req, res) => {
  try {
    const { user_message_id, content, source } = req.body;
    if (!content) {
      return res.status(400).json({ error: 'content is required' });
    }
    messageService.cancelTimeoutMonitor(user_message_id);

    const autoSendFeishu = configService.get('AUTO_SEND_FEISHU');
    if (autoSendFeishu) {
      const result = feishuService.sendMessage(content);
      if (result.success) {
        logger.info('AI响应已发送至飞书');
      } else {
        logger.warn('AI响应发送失败:', result.error);
      }
    }
    res.json({ success: true });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

app.listen(PORT, () => {
  logger.info(`HTTP服务运行在 http://localhost:${PORT}`);
  logger.info(`飞书机器人服务已启动（单用户模式, chatId: ${chatId}）`);
});

module.exports = app;