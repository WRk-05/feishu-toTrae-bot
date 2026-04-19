# 飞书机器人操作Trae IDE

## 项目简介

本项目实现了一个飞书机器人，可以通过自然语言指令操作Trae IDE，实现远程开发。

## 功能特性

- **远程操作**：通过飞书聊天窗口远程操作Trae IDE
- **消息处理**：接收飞书消息并自动注入到Trae聊天窗口，进行指令解析和执行
- **消息发送**：支持将处理结果自动发送到飞书

## 前置条件

- **Node.js 环境**：需要安装 Node.js 18.x 或更高版本
  - 检查方式：在终端运行 `node -v`
  - 下载地址：<https://nodejs.org/>
- **飞书应用配置**：
  - 拥有飞书开放平台企业自建应用权限
  - 已创建应用并添加机器人能力
  - 已获取 App ID 和 App Secret

## 技术栈

- Node.js 18.x+
- @larksuiteoapi/node-sdk (飞书SDK)

## 快速开始

### 1. 配置飞书应用

1. 访问 [飞书开放平台](https://open.feishu.cn/app)
2. 创建企业自建应用
3. 添加机器人能力
4. 配置权限（参考飞书开放平台文档）
5. 配置事件订阅（使用长连接）
6. 获取App ID和App Secret
7. 获取 SINGLE\_USER\_CHAT\_ID：请在手机飞书APP中，点击机器人进入聊天框，点击右上方三个点，向下滑动屏幕找到对应的会话ID
8. 在使用本项目的时候，请务必将 API\_Documentation.md文件考入当前Trae IDE项目工作空间所在的目录下

### 2. 配置项目

编辑 `config.json` 文件，填写飞书应用凭证：

```json
{
  "FEISHU_APP_ID": "cli_xxxxxxxxxx",
  "FEISHU_APP_SECRET": "xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx",
  "SINGLE_USER_CHAT_ID": "oc_xxxxxxxxxxxx",
  "PORT": 3000,
  "MESSAGE_TIMEOUT_FIRST": 20000,
  "MESSAGE_TIMEOUT_RETRY": 20000,
  "TRAE_MSG_SUFFIX": "【处理完成后，参考说明文档API_Documentation.md将结果分条分点整理成飞书消息格式进行处理】",
  "AUTO_SEND_FEISHU": true
}
```

**配置说明：**

- `MESSAGE_TIMEOUT_FIRST`：首次超时时间（毫秒），默认20000（20秒）
- `MESSAGE_TIMEOUT_RETRY`：重试超时时间（毫秒），默认20000（20秒）

### 3. 安装依赖并启动

**前提条件：已安装 Node.js 18.x 或更高版本**

```powershell
# 方法一：一键启动（推荐）
# 首次使用：运行 setup.bat，会自动安装依赖并引导配置
setup.bat
# 后续启动：直接运行 start.bat
start.bat

# 方法二：手动启动
# 安装依赖
npm install
# 启动应用
node index.js
```

**脚本说明：**

- `setup.bat`：首次配置向导，引导输入飞书应用凭证并启动
- `start.bat`：快速启动脚本（需要先完成配置）

## 项目结构

```
feishu-trae-bot/
├── src/
│   ├── scripts/
│   │   ├── trae_monitor.py      # Trae窗口监控脚本
│   │   └── send_feishu_message.py # 飞书消息发送脚本
│   ├── services/
│   │   ├── configService.js     # 配置服务（加载config.json）
│   │   ├── feishuService.js     # 飞书消息服务
│   │   ├── messageService.js    # 消息处理服务
│   │   └── traeWindowService.js # Trae窗口自动化服务
│   └── utils/
│       └── logger.js             # 日志工具
├── index.js                      # 应用入口
├── config.json                   # 配置文件
├── package.json
├── setup.ps1                     # PowerShell配置向导脚本
├── setup.bat                     # CMD配置向导脚本
├── start.ps1                     # PowerShell启动脚本
├── start.bat                     # CMD启动脚本
└── README.md
```

## API接口

| 接口            | 方法   | 说明     |
| ------------- | ---- | ------ |
| `/health`     | GET  | 健康检查   |
| `/api/config` | GET  | 获取配置   |
| `/api/config` | PUT  | 更新配置   |
| `/api/send`   | POST | 发送飞书消息 |

## 消息处理流程

1. 飞书消息通过长连接接收
2. 消息自动注入到Trae聊天窗口
3. 处理结果自动发送到飞书

## 监控与维护

### 日志查看

```powershell
# 查看日志文件
Get-Content logs/combined.log

# 实时查看日志
Get-Content logs/combined.log -Wait
```


## 许可证

MIT

# feishu-toTrae-bot
飞书消息自动转发 Trae 窗口机器人

<!-- Star 实时数字徽章 -->
![GitHub Stars](https://img.shields.io/github/stars/WRk-05/feishu-toTrae-bot?style=social)
![GitHub Forks](https://img.shields.io/github/forks/WRk-05/feishu-toTrae-bot?style=social)
![GitHub Issues](https://img.shields.io/github/issues/WRk-05/feishu-toTrae-bot?style=social)

> ⭐ 如果项目对你有帮助，麻烦点个 Star 支持一下，感谢！

## 📈 Star 
<a href="https://star-history.com/#WRk-05/feishu-toTrae-bot&Date">
  <picture>
    <!-- 暗黑模式 -->
    <source media="(prefers-color-scheme: dark)" srcset="https://api.star-history.com/svg?repos=WRk-05/feishu-toTrae-bot&type=Date&theme=dark" />
    <!-- 明亮模式 -->
    <source media="(prefers-color-scheme: light)" srcset="https://api.star-history.com/svg?repos=WRk-05/feishu-toTrae-bot&type=Date" />
    <img alt="Star History Chart" src="https://api.star-history.com/svg?repos=WRk-05/feishu-toTrae-bot&type=Date" />
  </picture>
</a>