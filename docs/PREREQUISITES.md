# 预置要求与准备工作 (Prerequisites)

> [!IMPORTANT]
> **网络环境提醒**: 由于该 Server 需要高频调用 GitHub API。在运行 Server 之前，请务必确保你的开发环境**已开启网络代理**，能够流畅访问 [github.com](https://github.com)。

在启动镜像加速 MCP Server 之前，请确保你已经准备好以下五项核心信息。

## 1. GitHub 访问令牌 (Personal Access Token)
由于 Server 需要代表你在 GitHub 上创建仓库、上传代码并触发 Action，必须申请一个具有相应权限的 Token。

- **申请地址**: [GitHub Settings - Tokens (classic)](https://github.com/settings/tokens)
- **所需权限 (Scopes)**:
  - `repo` (读写私有仓库)
  - `workflow` (读取和写入 GitHub Actions 工作流)
- **注意**: 请妥善保存此 Token，一旦关闭页面将无法再次查看。

## 2. GitHub 专用中转仓库
你需要手动在 GitHub 上创建一个仓库作为“搬运引擎”。
- **操作**: 直接点击 GitHub 首页的 `New Repository`。
- **配置**:
  - 仓库名建议为 `hub-mirror-engine` (需与 `.env` 中的 `GITHUB_PROXY_REPO` 保持一致)。
  - **建议设为 Private**，以保护你的镜像同步记录。
  - **不需要**初始化 README 或添加任何文件，MCP Server 会在第一次运行时自动“装修”它。

## 3. 国内镜像服务账号 (以阿里云为例)
你需要一个国内的镜像托管地址来接收“搬运”过来的镜像。

- **操作**: 登录阿里云，搜索“容器镜像服务 ACR”，开通**个人版**（免费）。
- **关键点**:
  - 创建一个 **命名空间 (Namespace)** (如: `my-images`)。
  - **设置访问凭证密码**: 这是一个独立的固定密码，用于 Docker 登录，**不是**阿里云的登录密码！

## 4. 汇总信息清单
在开始配置 `.env` 之前，请确认你已手握以下数据：
- `GITHUB_TOKEN`: (gpat_xxxxxx)
- `GITHUB_REPO_OWNER`: (你的 GitHub 用户名)
- `DOCKER_REPOSITORY`: (刚才设置的库名，默认阿里云为 `registry.cn-hangzhou.aliyuncs.com`)
- `POLLING_INTERVAL`: (轮询间隔时间，默认 15 秒，建议在拉取大镜像时调大)
- `MAX_IMAGES_PER_TASK`: (单次任务搬运镜像的上限，默认 11，用于控制任务负载)
- `MAX_POLLING_RETRIES`: (自动轮询检查的最大次数，默认 10，用于防止 AI 客户端被强行熔断卡死)

建议将所有信息记录在 `.env` 文件中，并参考 [操作步骤](./OPERATION_GUIDE.md) 进行部署。
