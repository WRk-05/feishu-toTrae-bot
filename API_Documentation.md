# FeiShu-Trae-Bot API

## AI 发送消息流程

**步骤（你必须将结果分条分点整理成飞书消息格式进行处理并按照第二步调用接口发送消息）：**
### 1、创建对应目录的文件夹，将处理流程与处理结果写入临时文件 `当前目录/temp_msg.json`

**JSON 格式：**
```json
{
    "content": "【处理过程】\n1. 收到用户消息：hihihi\n2. 消息类型：问候语\n3. 处理状态：成功✅\n【处理结果】\n1. 第一项：完成✅\n2. 第二项：成功🎉"
}
```

### 2、临时json文件写完后，调用接口 `POST http://localhost:3000/api/send` 接口发送消息

**接口参数：**

- **自定义路径**：传入 `filePath` 参数指定自定义文件的绝对路径

**请求示例：**
```json

// 使用自定义文件路径
POST http://localhost:3000/api/send
Body: {
    "filePath": "F:\\FeiShu\\custom_message.json"
}
```

**注意事项：**
- 默认临时文件（temp_msg.json）会在发送后自动删除
- 仅支持绝对路径
