import { spawn } from 'child_process';
import path from 'path';

const serverPath = path.join(process.cwd(), 'dist', 'index.js');
console.log(`正在启动服务端测试: node ${serverPath}`);

const child = spawn('node', [serverPath], {
    env: {
        ...process.env,
        GITHUB_TOKEN: 'test',
        GITHUB_REPO_OWNER: 'test',
        GITHUB_PROXY_REPO: 'test',
        DOCKER_USERNAME: 'test',
        DOCKER_PASSWORD: 'test'
    }
});

// 准备一个标准的 MCP Initialize 请求
const initRequest = {
    jsonrpc: "2.0",
    id: 1,
    method: "initialize",
    params: {
        protocolVersion: "2024-11-05",
        capabilities: {},
        clientInfo: {
            name: "Stdio-Tester",
            version: "1.0.0"
        }
    }
};

let output = '';

child.stdout.on('data', (data) => {
    output += data.toString();
    console.log('收到服务端响应:', data.toString());
    if (output.includes('result')) {
        console.log('✅ Stdio 握手成功！');
        process.exit(0);
    }
});

child.stderr.on('data', (data) => {
    console.error('服务端错误输出:', data.toString());
});

child.on('close', (code) => {
    if (code !== 0 && code !== null) {
        console.error(`服务端退出，退出码: ${code}`);
        process.exit(1);
    }
});

// 发送初始化请求
console.log('正在发送 Initialize 请求...');
child.stdin.write(JSON.stringify(initRequest) + '\n');

// 5秒后超时
setTimeout(() => {
    console.error('❌ 测试超时：服务端未在5秒内响应。');
    child.kill();
    process.exit(1);
}, 5000);
