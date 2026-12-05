---
title: unkernel
date: 2026-12-05T13:53:00+08:00
tags:
  - webassembly
  - browser
  - linux
---
# 0 简介
最近发现一个新的项目`unkernel`可以实现在浏览器中运行一个linux系统，非常有趣。现在可以通过他的[官网](https://unkernel.dev/)直接打开就能体验一个极速启动的linux系统。
注意，这不是一个假的终端，像一些demo项目那样只支持少数写死的shell命令，这是一个完整的linux内核和debian系统。他也不是运行在服务器端的系统，给你提供一个终端页面，他是真真切切运行在浏览器中的linux系统。

![image](https://i.imgur.com/nsUgH4Y.png)

在这个linux系统中，你可以使用`nodejs` `java` 甚至安装`docker`，或者直接在里面运行`codex` `opencode`等agent。

![image](https://i.imgur.com/ZgEwYEr.png)

我们接下来从三个部分来展开介绍，首先是我们看到了`unkernel`的能力，我们能用它来做什么？其次，介绍他的原理，和其他类似项目的区别与优劣。最后我们介绍他的功能边界，除了能做到什么，更重要的是理解他有什么是做不到的，以及为什么。

# 1 用途
我个人认为，`unkernel`可以用在两类主要场景中
- 第一种，是文章、文档的演示场景，或者教学场景。
- 第二种，是可以AI agent的沙盒运行环境。

## 1.1 演示场景

如果你有一个`cli`的工具，你要演示他在linux如何使用，最方便的方式就是直接在文档中嵌入一个可交互的linux系统，例如在[httpie工具](https://httpie.io/docs/cli/examples)官网中他就是这样设计的，最初看到的时候感觉体验非常好。

![img](https://i.imgur.com/TlEB6gd.png)

httpie使用的工具[termible](https://termible.io/)其原理是运行一个临时的服务端的docker容器，空闲时候就会回收，我一直等他发布正式版，但是他们一直是内测，不公开试用。但现在有了同样启动迅速，且不需要服务端资源的`unkernel`了，也不用等了，比如我直接在当前文章就能嵌入一段httpie使用介绍如下，我将其开发为了一个`React`的组件。

<LinuxPlayground title="试用httpie" instanceId="httpie-demo" persist height={420} 
  persist
  wisp="wss://wisp.mercurywork.shop/"
  initCommands={[
    'command -v python3 >/dev/null || sudo apk add --no-cache python3 py3-pip',
    '( [ -d .venv ] || python3 -m venv .venv ) && . .venv/bin/activate',
    'python -m pip install --upgrade pip wheel',
    '( [ -d .venv ] || python3 -m venv .venv ) && . .venv/bin/activate && ( command -v http >/dev/null 2>&1 || python -m pip install httpie )',
    'http PUT https://pie.dev/put X-API-Token:123 name=John'
  ]}
  />

另外一个例子是，[swapper](https://github.com/sunwu51/swapper)项目中，这是一个java的字节码工具，如果想要让用户快速了解工具的功能，需要用户自己启动一个java的程序，最好是spring的程序，然后attach到jvm进程上，整个准备阶段太麻烦，容易劝退。于是我就在`Readme`中准备了一个[演示的链接](https://sunwu51.github.io/swapper/),点击即可立即启动一个linux，并启动一个spring的服务器，并且用`swapper` attach到jvm进程上，并且直接把WEBUI也展示出来，非常的方便。

![image](https://i.imgur.com/LKmiiS2.png)

## 1.2 沙盒场景

作为agent的执行沙盒，可以使用`unkernel`的`node`版本，他有点像docker，不过在mac和windows上，资源占用更少，启动也更快，不过这还不足以替换拥有更强大生态的docker。而另一个场景就是在浏览器中的agent，比如我有个chrome插件`TabPilot`，是内嵌在chrome浏览器中的agent。这个agent天然的有个弊端，就是无法操作文件系统，也没法执行shell指令，因为浏览器的安全策略，我们无法通过页面来操作宿主机。

现在浏览器内有了自己的linux，我们不需要依托当前电脑了，直接在自己的沙盒linux里来执行agent需要的一些shell指令，进行验证和求值。

![image](https://i.imgur.com/0Zq0Pm1.png)

例如，你可以让agent帮你测试各种东西，比如写一个express的web server，甚至可以直接通过一个url预览沙盒内的端口的服务，是不是很有趣，完全不需要担心损坏或泄漏你自己电脑的数据。这甚至是沙盒中的沙盒（浏览器本身就是一层沙盒了）。

![image](https://i.imgur.com/xhiuu4j.png)

# 2 原理

如果简单的讲就是，`unkernel`项目主要是将linux的内核编译为了`wasm`这个可以运行在浏览器中的格式，然后做了一些适配之后，就可以把linux7内核运行在浏览器中啦，基于这个内核，就能运行`alpine`和`debian`两个优化好的镜像版本了。

其实浏览器中运行`linux`早就有一些探索了，之前最有名的项目应该是`v86`或者`JSLinux`(FFmpege,QEMU作者写的,但是核心部分不开源，使用受限，原理与v86类似，所以后面以v86为例)，他们也能在浏览器运行`linux`，那么他们之间有什么不同呢？

`v86`是做了硬件级别的模拟，他跟你本机安装的`vmware`有点像，是提供了一个模拟了硬件的平台，让操作系统以为自己就是在这样的硬件上，所以他的启动方式是，从操作系统官网下载`iso`系统镜像文件，然后在`v86`上（也就是页面上）点击安装这个系统，有点像`vmware`你安装虚拟机的过程，启动后就可以使用了。

这是一个[实例页面](https://tinyurl.com/y6p6u4dr)，需要到`alpine`官方网站下载其系统镜像，不用下载标准版，只需要虚拟化版本的x86的iso即可，下载完成后加载，看下图，像不像VMware中你启动虚拟机，他们其实都是软件模拟了完整的硬件，比如cpu的指令。你同样可以在这个linux中执行shell，安装nodejs，运行node程序。

![img](https://i.imgur.com/OndQBjz.png)

`v86`的原理描述起来相对简单，它就是完全的硬件虚拟化，对内核和用户程序都是x86版本的二进制文件，然后运行在虚拟化平台上。安装官方的操作系统镜像，这些操作系统启动后认为自己的底层运行环境就是`x86`的硬件设备，所以直接用官方镜像就能直接拿来启动。

`unkernel`则走了一条混合路线，他是对用户程序采用了cpu的硬件模拟，而内核采用了自己编译好的`wasm`格式，即内核不是`x86`版本的，内置了linux内核，是`wasm`版本的。

这种混合架构的初衷是，硬件的模拟会带来大量的损失，而所有的程序包括内核在内，都编译为wasm格式不太可能，主要是用户程序是动态产生和下载的，没办法预编译，考虑到导致运行变慢的主要部分还是内核（系统中最复杂的程序就是内核了），所以解决这个主要矛盾，让内核运行在`wasm`里。而用户程序还是用传统的cpu模拟的方案。

这样用户程序运行的过程是，内核（运行在wasm）给用户程序准备资源进行启动，启动好之后自己直接操作cpu（虚拟的cpu硬件），然后进程中如果用到了`syscall`陷入到内核（再走到wasm），下图是三种架构的运行图。

![image](https://i.imgur.com/6bLVpZi.png)

![img](https://i.imgur.com/cipHjnm.png)

![img](https://i.imgur.com/xC3BOPA.png)

再对比一次简单的文件读函数运行：

![img](https://i.imgur.com/NQIsBOR.png)

再贴一个Gemini给总结的其他浏览器虚拟系统的架构对比：

![img](https://i.imgur.com/qRxXVMO.png)

**对比**：`unkernel`启动更快，需要下载内容更少，更适合教学演示、agent沙盒等场景，而且是64位系统，缺点是内核是内置的，只能运行linux，不能运行其他操作系统，没有bios引导等步骤；`v86`则是更纯粹的硬件模拟，需下载完整镜像，启动和运行略慢，并且只支持`32`位系统，无法安装`docker`(仅64位)等程序。

ok，话说回来，`uk`是如何将`linux`内核编译成`wasm`的呢，这件事为什么具有可行性呢？ 内核中操作文件要访问硬件磁盘，浏览器中不能直接访问文件，怎么做呢？

展开来说的话，内核的代码分为两部分，一部分是纯上层的比如进程、内存管理、tcp/ip协议栈等纯C代码与硬件没有任何交互的，这部分可以原封不动的用llvm编译成`wasm`格式。

比较麻烦的是另一部分，硬件或者说架构相关的，`unkernel`则是抽象出一种不存在的架构，区别于`x86`，叫做`arch/wasm`。

比如在浏览器中是无法直接访问宿主机的文件系统的，在这种架构中，就使用了浏览器中的`indexDB`或者`OPFS`虚拟了文件操作。再比如浏览器中只能发起`http/ws`等请求，无法使用原生`tcp/udp`数据发送和接收，在这个架构（其实v86也是类似的）中，就使用了`wisp`这个网络代理的方式，他的原理是，需要提供一个`wisp`的服务器，这个协议原理是虚拟机与`wisp server`建立`websocket`连接，并把原生的`tcp/udp`的数据包，通过这个`ws`的连接进行传输，然后服务端转成原生`tcp/udp`帮你发送出去，收到返回的数据，同样通过`ws`传回来，收到后再转回原生的包。 （注意：如果是node版本的unkernel，实现方式就是直接用宿主机的文件系统和网络，不受浏览器限制）

网络的实现可以有多种后端，`wisp`是最常见的，看到这种`websocket`里藏`tcp/udp`的思路，有些人可能会想到`vless+ws`的梯子方案，其实是非常类似的，只不过协议内容上有差别，主要用途也不一样，`vless`主要是为了藏的更好而设计的，`wisp`则是为了多路tcp/udp放到一个`ws`连接中，在浏览器场景用的很多。不过他们都能达到类似的效果，比如我(的ai)就写了代码，把`vless+ws`添加为`unkernel`的一种网络后端实现，封装到`react`组件中了，可以在`https://uk.wuyao.org`来体验。

![img](https://uk.wuyao.org/)


# 3 局限
`unkernel`官方有介绍他的局限性：
- 1 多核快照恢复的时候，只能用相同的核心数才能恢复。
- 2 网络因为基于`wsip`，所以只能传`udp/tcp`，对于网络层的`icmp`协议（ping会用）是不支持的
- 3 wisp其他一些局限：dns是解析的fakeip等（实际影响不大，很多tun模式的clash等软件也是fakeip）
- 4 gdb和strace等调试工具不可用，因为没有硬件断点。
- 5 有些大型工具可能运行慢（解释+JIT不一定能优化好，这个倒是无所谓）
- 6 内核有运行时错误，不会报错并回到shell，而是直接系统崩溃

我个人的感觉其实还好，大部分都是可以理解，并且常规场景不会用到的，有一部分是wisp的网络后端自身导致的。另外有一些缺点说着就像，我作为一个自行车没能像保时捷一样跑到200Km/h是我的错一样的，其实是在夸自己甚至能上路。

我个人遇到了2个主要的问题：
- 1 ffmpeg转码有点慢，可能跟gpu加速等有关，没有深入研究了
- 2 hypeframe渲染视频的时候卡在第0帧了，这个我还没研究是为啥，不过即使不卡在0，也会比较慢










