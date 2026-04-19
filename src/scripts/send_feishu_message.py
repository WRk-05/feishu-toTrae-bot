import sys
import io
sys.stdout = io.TextIOWrapper(sys.stdout.buffer, encoding='utf-8')
sys.stderr = io.TextIOWrapper(sys.stderr.buffer, encoding='utf-8')

import os
import json
import base64
import time
import requests

def get_config():
    config_path = os.path.join(os.path.dirname(__file__), '..', '..', 'config.json')
    try:
        with open(config_path, 'r', encoding='utf-8') as f:
            return json.load(f)
    except Exception as e:
        print(f"读取配置文件失败: {e}", file=sys.stderr)
        return {}

def get_access_token(app_id, app_secret):
    url = "https://open.feishu.cn/open-apis/auth/v3/tenant_access_token/internal"
    headers = {"Content-Type": "application/json"}
    data = {"app_id": app_id, "app_secret": app_secret}
    resp = requests.post(url, headers=headers, json=data, timeout=10)
    result = resp.json()
    if result.get("code") == 0:
        return result.get("tenant_access_token")
    raise Exception(f"获取access_token失败: {result}")

def send_message(token, receive_id, content):
    url = "https://open.feishu.cn/open-apis/im/v1/messages"
    headers = {
        "Authorization": f"Bearer {token}",
        "Content-Type": "application/json"
    }
    params = {"receive_id_type": "chat_id"}
    data = {
        "receive_id": receive_id,
        "msg_type": "text",
        "content": json.dumps({"text": content})
    }
    resp = requests.post(url, headers=headers, params=params, json=data, timeout=10)
    return resp.json()

def main():
    config = get_config()
    app_id = config.get('FEISHU_APP_ID')
    app_secret = config.get('FEISHU_APP_SECRET')
    chat_id = config.get('SINGLE_USER_CHAT_ID')

    args = sys.argv[1:]
    content = None
    target_chat_id = None
    json_file = None

    i = 0
    while i < len(args):
        arg = args[i]
        if arg == '-j' or arg == '--json':
            json_file = args[i + 1] if i + 1 < len(args) else None
            if json_file and os.path.exists(json_file):
                try:
                    with open(json_file, 'r', encoding='utf-8') as f:
                        msg_data = json.load(f)
                        content = msg_data.get('content')
                        target_chat_id = msg_data.get('chat_id') or target_chat_id
                except Exception as e:
                    print(f"读取JSON文件失败: {e}", file=sys.stderr)
                    sys.exit(1)
            i += 2
        elif arg == '-c' or arg == '--chat-id':
            target_chat_id = args[i + 1] if i + 1 < len(args) else None
            i += 2
        elif arg == '-b' or arg == '--base64':
            b64_str = args[i + 1] if i + 1 < len(args) else None
            if b64_str:
                try:
                    content = base64.b64decode(b64_str).decode('utf-8')
                except Exception as e:
                    print(f"Base64解码失败: {e}", file=sys.stderr)
                    sys.exit(1)
            i += 2
        elif arg == '--content':
            content = args[i + 1] if i + 1 < len(args) else None
            i += 2
        elif content is None:
            content = arg
            i += 1
        else:
            i += 1

    if content is None:
        content = sys.stdin.read()

    if not content:
        print(json.dumps({'success': False, 'error': '内容为空'}))
        sys.exit(1)

    if not chat_id and not target_chat_id:
        print(json.dumps({'success': False, 'error': '未配置SINGLE_USER_CHAT_ID'}))
        sys.exit(1)

    receive_id = target_chat_id or chat_id

    try:
        token = get_access_token(app_id, app_secret)
        result = send_message(token, receive_id, content)
        if result.get('code') == 0:
            print(json.dumps({'success': True, 'result': {'success': True}}))
        else:
            print(json.dumps({'success': False, 'error': result}))
    except Exception as e:
        print(json.dumps({'success': False, 'error': str(e)}))

if __name__ == '__main__':
    main()