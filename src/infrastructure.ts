import Buffer from 'node:buffer';
import sodium from 'libsodium-wrappers';

export class InfrastructureManager {
    private token: string;
    private owner: string;
    private repo: string;

    constructor(token: string, owner: string, repo: string) {
        this.token = token;
        this.owner = owner;
        this.repo = repo;
    }

    private async request(path: string, options: any = {}) {
        const url = `https://api.github.com/repos/${this.owner}/${this.repo}${path}`;
        const resp = await fetch(url, {
            ...options,
            headers: {
                'Authorization': `Bearer ${this.token}`,
                'Accept': 'application/vnd.github.v3+json',
                'Content-Type': 'application/json',
                ...options.headers,
            },
        });
        if (!resp.ok && resp.status !== 404) {
            const err = await resp.text();
            throw new Error(`GitHub API Error (${path}): ${resp.status} ${err}`);
        }
        return resp;
    }

    async ensureRepoExists() {
        const resp = await this.request('');
        if (resp.status === 404) {
            throw new Error(`仓库 ${this.owner}/${this.repo} 不存在，请先在 GitHub 上创建一个空仓库。`);
        }
    }

    async syncSecrets(secrets: Record<string, string>) {
        // 1. 获取公钥
        const pubKeyResp = await this.request('/actions/secrets/public-key');
        const { key_id, key } = await pubKeyResp.json();

        await sodium.ready;
        const binKey = sodium.from_base64(key, sodium.base64_variants.ORIGINAL);

        for (const [name, value] of Object.entries(secrets)) {
            // 2. 加密 Secret
            const binValue = sodium.from_string(value);
            const encryptedBytes = sodium.crypto_box_seal(binValue, binKey);
            const encryptedValue = sodium.to_base64(encryptedBytes, sodium.base64_variants.ORIGINAL);

            // 3. 写入 Secret
            await this.request(`/actions/secrets/${name}`, {
                method: 'PUT',
                body: JSON.stringify({
                    encrypted_value: encryptedValue,
                    key_id: key_id,
                }),
            });
            console.error(`[Infra] Secret ${name} 同步成功`);
        }
    }

    async syncWorkflow(maxImages: string = '11') {
        const workflowPath = '.github/workflows/mirror.yml';
        const content = `name: hub-mirror
on:
  workflow_dispatch:
    inputs:
      mirrors:
        description: '镜像列表 JSON'
        required: true
      platform:
        description: '架构'
        required: false
        default: 'linux/amd64,linux/arm64'
jobs:
  mirror:
    runs-on: ubuntu-latest
    steps:
      - name: Checkout
        uses: actions/checkout@v4
        with:
          repository: 'togettoyou/hub-mirror'
      - name: Setup Go
        uses: actions/setup-go@v4
        with:
          go-version: '1.20'
      - name: Run Mirror
        run: |
          go run main.go --username="\${{ secrets.DOCKER_USERNAME }}" --password="\${{ secrets.DOCKER_PASSWORD }}" --repository="\${{ secrets.DOCKER_REPOSITORY }}" --content='\${{ github.event.inputs.mirrors }}' --maxContent=${maxImages} --outputPath=output.md
`;

        // 检查文件是否存在
        const checkResp = await this.request(`/contents/${workflowPath}`);
        let sha: string | undefined;
        if (checkResp.ok) {
            const data = await checkResp.json();
            sha = data.sha;
        }

        // 上传或更新
        await this.request(`/contents/${workflowPath}`, {
            method: 'PUT',
            body: JSON.stringify({
                message: 'Update hub-mirror workflow by MCP Server',
                content: Buffer.Buffer.from(content).toString('base64'),
                sha: sha,
            }),
        });
        console.error(`[Infra] Workflow mirror.yml 同步成功 (maxContent=${maxImages})`);
    }
}
