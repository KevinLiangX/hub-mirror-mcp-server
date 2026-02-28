# 操作步骤指南 (Operation Guide)

按照以下顺序操作，即可激活你的全自动镜像加速引擎。

## 第一步：环境初始化
进入项目目录并安装依赖：
```bash
cd hub-mirror
npm install
```

## 第二步：配置文件设置
1. 复制模板文件：
   ```bash
   cp .env.example .env
   ```
2. 编辑 `.env` 文件，填入 [准备工作](./PREREQUISITES.md) 中收集到的所有信息。

## 第三步：编译与启动
1. 编译 TypeScript 代码：
   ```bash
   npm run build
   ```
2. 启动服务：
   - **生产/集成模式 (Stdio)**: 直接运行 `npm start`。这是对接 Cursor, Claude Desktop 或 Electron 插件的默认方式。
   - **调试模式 (SSE)**: 运行 `npm start -- --sse`。启动后可通过浏览器或 SSE 客户端访问 `http://localhost:3000/sse`。

> [!TIP]
> **连通性校验**: 如果 Server 启动后无法正常触发 GitHub Action，请在终端执行 `curl -I https://github.com` 检查代理是否生效。

## 第四步：配置到 MCP 客户端 (如 Cursor / Claude Desktop)

### 1. Stdio 模式 (推荐：常驻运行)
在客户端的 MCP 设置中添加以下配置。注意：**务必使用绝对路径**。

```json
{
  "mcpServers": {
    "hub-mirror": {
      "command": "node",
      "args": ["/Users/你的用户名/路径/to/hub-mirror/hub-mirror/dist/index.js"],
      "env": {
        "GITHUB_TOKEN": "ghp_xxxxxxxx",
        "GITHUB_REPO_OWNER": "您的GitHub用户名",
        "GITHUB_PROXY_REPO": "hub-mirror-engine",
        "DOCKER_NAMESPACE": "您的镜像命令空间",
        "DOCKER_USERNAME": "您的仓库账号",
        "DOCKER_PASSWORD": "您的仓库密码或加速口令",
        "DOCKER_REPOSITORY": "registry.cn-hangzhou.aliyuncs.com",
        "POLLING_INTERVAL": "30",
        "MAX_IMAGES_PER_TASK": "11",
        "MAX_POLLING_RETRIES": "10"
      }
    }
  }
}
```

### 2. SSE 模式 (用于调试)
先在终端启动 `npm start -- --sse`，然后在客户端添加：

```json
{
  "mcpServers": {
    "hub-mirror": {
      "url": "http://localhost:3000/sse"
    }
  }
}
```

## 第五步：使用 MCP 工具 (极简体验)
该 Server 的设计目标是“全自动”。当你在 AI Agent 中发起指令时，逻辑如下：

1. **零配置基建 (Auto-Provision)**:
   无需手动上传代码或配置秘钥。调用 `submit_image_pull_task` 时，Server 会自动：
   - 将搬运工作流推送至你的 GitHub 仓库。
   - 自动加密同步 `.env` 中的 DOCKER 秘钥到 GitHub Secrets。

2. **人工分批确认 (Interactive Batching)**:
   任务提交前，Server 会检查镜像列表。如果超过 `MAX_IMAGES_PER_TASK`：
   - Server 会自动计算分拆方案，并返回一个分阶段列表。
   - **AI 助手会停下来向你请示**，展示分批详情（如“第一部分包含 11 个镜像...”）。
   - **只有在你回复“同意”或“继续”后**，AI 才会正式分步提交请求。这保证了复杂任务的透明度和执行成功率。

3. **一键拉取 (One-Click Pull)**:
   任务 `success` 后，Server 会返回一组完整的命令：
   - 第一条：`docker login` (带账号和仓库名)。
   - 第二条：`docker pull && docker tag` (带加速地址及原始重命名逻辑)。
   - **逻辑规律**: 原始镜像中的 `/` 会被转换为 `.`，但冒号 `:`（版本号）保持不变。

## 常见问题
- **403 Forbidden**: GitHub Token 权限不足。必须具备 `repo` 和 `workflow` 权限。
- **任务失败 (failure)**: 
  - `get_task_status` 会自动抓取失败的步骤名称（如 Docker Login 失败）。
  - 服务器会提供 **直接跳转 GitHub Actions 日志** 的链接。
- **拉取慢或超时**: 建议对于 GB 级别的巨型镜像，将 `.env` 中的 `POLLING_INTERVAL` 调大到 `30-60`。
- **磁盘空间不足**: 如果一次同步太多大镜像导致 GitHub Action 报错，请将 `MAX_IMAGES_PER_TASK` 调小。
