const logger = require('../utils/logger');

class MessageService {
  constructor() {
    this.processedMessageIds = new Set();
    this.pendingTimeouts = new Map();
  }

  setTimeoutValues(firstTimeout, retryTimeout) {
    this.timeoutFirst = firstTimeout;
    this.timeoutRetry = retryTimeout;
  }

  generateMessageId() {
    return `ext_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
  }

  isDuplicate(messageId) {
    if (this.processedMessageIds.has(messageId)) {
      logger.info(`消息已存在，跳过: ${messageId}`);
      return true;
    }
    return false;
  }

  markAsProcessed(messageId) {
    this.processedMessageIds.add(messageId);
    if (this.processedMessageIds.size > 10000) {
      const arr = Array.from(this.processedMessageIds);
      this.processedMessageIds = new Set(arr.slice(-5000));
    }
  }

  startTimeoutMonitor(messageId, onTimeout, onRetry) {
    const existing = this.pendingTimeouts.get(messageId);
    if (existing) {
      logger.info(`消息 ${messageId} 已在监控中`);
      return;
    }

    const timeoutFirst = this.timeoutFirst || 20000;
    const timeoutRetry = this.timeoutRetry || 20000;
    logger.info(`启动超时监控: messageId=${messageId}, timeout=${timeoutFirst}ms, retry=${timeoutRetry}ms`);

    const timer = setTimeout(() => {
      if (onTimeout) onTimeout(messageId);
      const retryTimer = setTimeout(() => {
        if (onRetry) onRetry(messageId);
        this.pendingTimeouts.delete(messageId);
      }, timeoutRetry);
      this.pendingTimeouts.set(`${messageId}_retry`, retryTimer);
    }, timeoutFirst);

    this.pendingTimeouts.set(messageId, timer);
  }

  cancelTimeoutMonitor(messageId) {
    const timer = this.pendingTimeouts.get(messageId);
    if (timer) {
      clearTimeout(timer);
      this.pendingTimeouts.delete(messageId);
      logger.info(`取消超时监控: messageId=${messageId}`);
    }
    const retryTimer = this.pendingTimeouts.get(`${messageId}_retry`);
    if (retryTimer) {
      clearTimeout(retryTimer);
      this.pendingTimeouts.delete(`${messageId}_retry`);
    }
  }
}

const messageService = new MessageService();
module.exports = messageService;