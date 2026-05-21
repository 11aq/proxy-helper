# Intranet Proxy Helper | 内网代理拓扑与指令生成器

[English](#english) | [中文](#chinese)

---

<a name="english"></a>
## English

**Intranet Proxy Helper** is a modern, web-based interactive topology designer and command generator tailored for red team operations, penetration testers, and network security engineers. It simplifies the design of multi-layer pivot networks (intranet proxies) and automatically generates command configurations for popular tunnel tools (Chisel, FRP, Gost, Neo-reGeorg, SSH).

### 🚀 Key Features

*   **100% Offline Capable**: Zero NPM/Node.js or external script CDN dependencies. It runs completely client-side in sandboxed or isolated offline environments.
*   **Infinite Interactive Canvas**: Smooth zoom (mouse wheel) and pan (drag-to-pan) capabilities to support large, complex network diagrams. Includes zoom controls (+, -, 1:1).
*   **Canvas Locking Mechanism**: Lock the canvas view to prevent accidental clicks, drags, or zooms while viewing, keeping text configurations selectable and copyable.
*   **Batch Topology Import**: Copy-paste host tables (Markdown, CSV, TSV) directly into the tool. The parsing engine automatically calculates overlapping subnets and builds hierarchical routing topologies using a BFS subnet-linking algorithm.
*   **Visual Port Conflict Detection**: Automatically checks for local and remote port collisions across the topology and highlights conflicting nodes/paths in red.
*   **Interactive Command Timeline**: Hovering over generated terminal commands dynamically highlights the corresponding nodes and links on the canvas.
*   **High-DPI Export**: Export crisp, high-resolution PNG topology diagrams with 2x scaling and preserved styling.

### 🛠️ Quick Start

1.  **Direct Open**: Simply open `index.html` in your favorite web browser.
2.  **Local HTTP Server**:
    ```bash
    python3 -m http.server 8000
    ```
    Then open `http://localhost:8000` in your browser.

### 🔗 Supported Proxy Tools
*   **Chisel**: HTTP tunnels with port negotiation (SOCKS5 reverse/forward).
*   **FRP**: High-performance reverse SOCKS5 proxying.
*   **Gost**: Multi-layer forwarding chain proxy.
*   **Neo-reGeorg**: WebShell HTTP tunnel proxy.
*   **SSH**: Traditional SSH port forwarding and dynamic tunnels.

---

<a name="chinese"></a>
## 中文

**Intranet Proxy Helper** 是一款专为红队渗透测试人员和网络安全工程师打造的现代化交互式内网代理拓扑设计器与指令生成器。它极大地简化了多层跳板网络（内网代理）的设计流程，并能根据图形拓扑自动生成常用隧道工具（Chisel、FRP、Gost、Neo-reGeorg、SSH）的命令行配置。

### 🚀 核心功能

*   **100% 离线运行**：零 Node.js / NPM 以及外部 CDN 依赖，在物理隔离的离线测试环境中也能完美渲染与运行。
*   **无限画布拖拽与缩放**：支持滚轮无缝缩放、画布任意拖拽（Pan），便于查看和编辑包含大量主机的复杂网络结构。
*   **画布锁定机制**：支持一键“锁定画布”，锁定后可防止误触修改节点位置或视口大小，且右侧表单中的 IP 和生成指令依然支持鼠标划选和复制。
*   **批量数据一键导入**：支持将 Markdown 表格、CSV 或分隔符文本直接粘贴导入。内置的子网路由解析引擎会自动计算共享 `/24` 网段的多网卡主机，并通过 BFS 拓扑建链算法自动生成拓扑关系及层级分布。
*   **端口冲突视觉告警**：自动检测整个拓扑中是否存在本地或远端监听端口冲突，并在生成步骤中展示冲突告警卡片，同时在画布上将冲突节点/链路高亮为红色。
*   **交互式步骤联动**：当鼠标悬停在右侧生成的命令步骤卡片上时，画布上对应的通信路径和节点会动态亮起蓝色高亮，极大提升拓扑可读性。
*   **高清图片导出**：支持 2x High-DPI 的高清 PNG 拓扑图导出，且完美保留画布主题和各节点类型色彩，方便报告撰写与记录。

### 🛠️ 快速使用

1.  **直接打开**：直接在浏览器中双击打开 `index.html` 即可。
2.  **本地 Python 服务**：
    ```bash
    python3 -m http.server 8000
    ```
    在浏览器中访问 `http://localhost:8000`。

### 🔗 支持的代理工具
*   **Chisel**：基于 HTTP 的端口协商隧道（支持正向/反向 SOCKS5）。
*   **FRP**：高性能的稳定内网穿透（支持反向 SOCKS5）。
*   **Gost**：多层转发链代理（支持快速逆向加密隧道）。
*   **Neo-reGeorg**：针对单向出网环境的 WebShell HTTP 代理。
*   **SSH**：传统的 SSH 端口转发与动态转发通道。
