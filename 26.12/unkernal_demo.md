---
title: 在博客中嵌入 Linux Playground
date: 2026-12-03T01:11:55+08:00
tags:
  - linux
  - webassembly
  - mdx
---

`unkernel-linux-react` 可以在浏览器里运行 Linux。我把它封装成了博客里的 `<LinuxPlayground>`，读者可以直接在文章里运行命令、安装软件，也可以预览 Linux 中启动的 HTTP 或 WebSocket 服务。

## 在文章中使用

在 Markdown 或 MDX 里直接写组件，读者点击 **Start** 后就会启动 Alpine。

```mdx
<LinuxPlayground title="试用 Alpine" instanceId="alpine-demo" persist height={420} />
```

- `instanceId` 配合 `persist`，可以在刷新后复用磁盘和已安装的软件。
- `height` 可以填像素数，也可以填 `"60vh"` 这样的 CSS 长度。
- `wisp` 用来为 Linux 提供网络。`initCommands` 可以传入启动后顺序执行的 shell 命令。
- `ports` 会显示 **Ports & URLs** 面板，可映射 Linux 内的 HTTP 和 WebSocket 端口。

## Python HTTP 服务演示

点击下方的 **Start**。虚拟机会按需安装 Python，然后在 `8080` 上启动 HTTP 服务。

1. 等 **Ports & URLs** 面板列出正在监听的 `8080`，点这一行的 **Map**。
2. 点 **Open**，再打开 `data.json`，即可在文章里看到 `{"name":"Tom","age":20}`。
3. 也可以点完整映射 URL，在同一浏览器的另一个标签页打开。访问期间请保持原文章标签页和虚拟机运行。

<LinuxPlayground
  title="Python HTTP 服务"
  instanceId="alpine-demo"
  persist
  ports
  wisp="wss://wisp.mercurywork.shop/"
  initCommands={[
    'command -v python3 >/dev/null || sudo apk add --no-cache python3',
    'mkdir -p /tmp/json-demo',
    `echo '{"name":"Tom","age":20}' > /tmp/json-demo/data.json`,
    'python3 -m http.server 8080 -d /tmp/json-demo &',
  ]}
/>
