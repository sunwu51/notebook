# 在文章中使用 Linux Playground

正文和在线预览都已注册 `<LinuxPlayground>`，可以直接在 Markdown 或 MDX 中使用，省略 `import`。

## 终端与高度

终端区域默认显示，读者点工具栏里的 **Start** 后才启动 Linux。下面的示例会安装 `jq` 并输出 `Tom`，随后读者可以在同一个终端中输入命令。

```mdx
<LinuxPlayground
  title="在线试用 jq"
  height={360}
  wisp="wss://wisp.mercurywork.shop/"
  initCommands={[
    'command -v jq >/dev/null || sudo apk add --no-cache jq',
    `echo '{"name":"Tom","age":20}' | jq -r '.name'`,
  ]}
/>
```

`height` 默认是 `420` 像素。`height={360}` 固定为 `360px`，`height="60vh"` 按视口高度计算，`height="clamp(320px, 60vh, 560px)"` 同时设定上下限。高度包含终端工具栏，在文章内和端口映射页面都适用。

## HTTP 和 WebSocket 端口映射

在 `<LinuxPlayground>` 上加 `ports`，文章内的终端就会多一个 **Ports & URLs** 面板。终端和端口预览都嵌在文章里，可以在 [Python HTTP 演示](../26.12/unkernal_demo.md) 中试用端口映射。

```mdx
<LinuxPlayground
  title="试用 HTTP 服务"
  ports
  height={480}
  wisp="wss://wisp.mercurywork.shop/"
  initCommands={[
    'sudo apk add --no-cache python3',
    'mkdir -p /tmp/site',
    'echo hello > /tmp/site/index.html',
    'python3 -m http.server 8080 -d /tmp/site &',
  ]}
/>
```

1. 点击终端的 **Start**，等 Guest 服务开始监听。在 **Ports & URLs** 中找到 `8080`，点击 **Map**。也可以手动输入端口并点 **Map port**。
2. 点击 **Open**，即可在文章里预览映射页面。地址形如 `/playground/vm/<instanceId>-8080/`，上面的例子会返回 `hello`。
3. 点击「返回端口面板」可以继续操作虚拟机。映射由浏览器里的 Service Worker 转发，使用时需要保持文章打开。

### 在新标签页打开完整 URL

当博客和 Playground 使用同一个 origin，或同站点的两个子域名时，端口面板会同时提供完整 URL、**Copy URL** 和文内预览 **Open**。可以点击完整 URL，或把它复制到同一个浏览器的其他标签页。保留原文章标签页和正在运行的虚拟机。这个地址由当前浏览器转发，其他设备无法通过它访问这台虚拟机。

博客和 Playground 跨站点部署时，浏览器会隔离内嵌和独立页面的存储与通信。面板此时显示映射路径，点 **Open** 在当前 Playground 预览。

WebSocket 使用同一个映射地址的路径前缀。例如，Guest 的 `/ws` 端点监听在 `8080`，从该端口映射出来的首页可这样连接，组件会把消息转发到 Guest。

```js
const url = new URL('ws', window.location.href);
url.protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
const socket = new WebSocket(url);
```

### 本地开发

运行 `npm run dev` 后，用 `http://localhost:3000` 打开博客。默认复用当前地址，文内预览和完整映射 URL 都可用。使用其他端口时，将 `3000` 替换成实际端口。

### 生产部署到 Vercel

正常部署博客即可。默认复用当前站点的 origin，无需 Playground 环境变量。构建会发布 `/playground/vm-sw.js`，Service Worker 的作用范围是 `/playground/`。在 `www.xiaogenban1993.com` 打开文章时，端口面板和完整映射 URL 也使用 `www.xiaogenban1993.com`。

同域模式从博客内嵌的 Playground 启动虚拟机。Guest 网页的 JavaScript 与博客页面具有相同的访问权限，适用于受信任的演示。同域端口实例的 ID 带 `ports-` 前缀，例如 `ports-alpine-demo`，使同名的普通终端可以同时运行并分别保存磁盘。

#### 使用独立子域隔离 Guest 网页

需要把 Guest 网页与博客登录态隔离时，可以用现有域名下的 `https://playground.xiaogenban1993.com` 承载端口映射。两个 HTTPS origin 属于同一站点，端口映射链接仍可在同一浏览器中直接访问。

1. 在 Vercel 用同一个仓库创建一个 Playground 专用项目，选择 Node.js 24 或更新版本。这个项目只提供公开演示，省略在线写作的 GitHub App 和会话环境变量。
2. 在 Playground 项目的 **Settings → Domains** 添加 `playground.xiaogenban1993.com`。在 Cloudflare 的 `xiaogenban1993.com` DNS 区域新增一条名为 `playground` 的 CNAME，目标填写 Vercel 为该项目显示的值。等 Vercel 完成域名验证和 HTTPS 证书签发。[Vercel 子域名配置说明](https://vercel.com/docs/domains/working-with-domains/add-a-domain#subdomains)
3. 在博客和 Playground 两个项目的 **Production** 环境变量中设置下面的值，然后重新部署两个项目。

   ```dotenv
   NEXT_PUBLIC_UNKERNEL_PLAYGROUND_ORIGIN=https://playground.xiaogenban1993.com
   ```

4. 部署后，先确认 `https://playground.xiaogenban1993.com/playground/vm-sw.js` 返回 JavaScript。再从 `www.xiaogenban1993.com` 打开 jq 文章，启动 HTTP 示例并映射 `8080`。分别点 **Open** 和完整 URL，两个入口都应能访问 `data.json`。

本地和部署构建使用 Node.js 24 或更新版本。`npm run dev` 和 `npm run build` 会准备 Alpine 镜像和 Service Worker。读者使用支持 WebAssembly JSPI 的浏览器，通过 HTTPS 或本地回环地址访问。

## 组件参数

| 参数 | 默认值 | 用途 |
| --- | --- | --- |
| `title` | `Linux Playground` | 组件标题。 |
| `height` | `420` | 数字按像素计算，也接受 CSS 高度字符串。 |
| `autoStart` | `false` | 加上后，文章内的终端随页面启动。 |
| `ports` | `false` | 在文章内显示 **Ports & URLs**，用于 HTTP 和 WebSocket 映射。 |
| `distro` | `"alpine"` | 可以传 `"alpine"`、`"debian"` 或 `"none"`（BusyBox）。 |
| `distroUrl` | 按发行版选取镜像 | 指定 `.erofs` 镜像的完整 URL。 |
| `memoryMiB` | `128` | Guest 内存大小，单位 MiB。 |
| `wisp` | 无 | Guest 要联网安装软件时，传入 Wisp URL 或 URL 数组。 |
| `initCommands` | 无 | 每项一条 shell 命令，按顺序执行，遇到非零退出码时停止并交还终端。 |
| `initWhen` | `"always"` | 每次启动都执行初始化命令。用 `"new-instance"` 时，只有磁盘新建或导入后才执行，需开启 `persist`。 |
| `persist` | `false` | 启用后把 Guest 磁盘保存到当前浏览器的 OPFS。 |
| `instanceId` | 随机生成 | 需要复用持久磁盘时填写。同一 origin 下，每个独立示例使用不同 ID，同一持久实例一次只能在一个标签页写入。不同 origin 的同名实例各自保存。 |
| `packageUrl` | 无 | 开启 `persist` 时，用 `.unkpkg` 为新实例预置环境。 |

未填写 `instanceId` 时，每次加载文章都会为 Playground 生成新 ID。默认临时模式下，实例磁盘、实例设置和端口映射随页面退出而丢弃。需要跨刷新复用磁盘、设置和端口映射时，同时传入 `persist` 和固定 `instanceId`。

站点默认准备 Alpine 镜像。使用 Debian 或自定义镜像时，可传入 `distroUrl`，也可用 `NEXT_PUBLIC_UNKERNEL_DISTRO_BASE_URL` 为整个站点指定镜像目录。镜像服务器需要支持 HTTP Range，跨域托管时还要允许 Range 请求并暴露 `Content-Range`、`Content-Length` 和 `Accept-Ranges`。
