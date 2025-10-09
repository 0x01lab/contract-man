# Contract Man 技术设计文档

> 本文档整理自原 PRD 中的技术实现章节，详细描述系统架构、界面布局和扩展机制。产品需求请参阅 `prd.md`。

## 🧱 技术架构建议

| 模块         | 技术栈 / 库                                     | 描述                                                                                                                                                   |
| :----------- | :---------------------------------------------- | :----------------------------------------------------------------------------------------------------------------------------------------------------- |
| **前端**     | React + Vite                                    | 负责构建用户界面和客户端逻辑，利用框架特性提供良好的开发体验。                                                                                         |
| **状态管理** | Zustand                                         | 高效管理应用状态，确保数据流清晰可维护。                                                                                                               |
| **Web3 SDK** | viem + wagmi + ethers.js                        | 用于与区块链进行交互，包括合约调用、钱包连接、交易签名等。 `viem` 提供更现代的类型安全和更小的包体积，`wagmi` 提供 React Hooks，`ethers.js` 兼容性强。 |
| **UI 框架**  | shadcn/ui + TailwindCSS                         | 提供美观、响应式且可定制的 UI 组件，加速界面开发。                                                                                                     |
| **持久化**   | IndexedDB / localStorage                        | 在客户端存储用户配置、历史记录和收藏数据。                                                                                                             |
| **ABI 解析** | `@ethersproject/abi` / 自定义解析器             | 用于解析合约 ABI JSON，提取函数、事件等信息。                                                                                                          |
| **网络层**   | 可插拔 RPC Provider (Alchemy / Infura / 自定义) | 封装 RPC 调用逻辑，支持用户自定义和切换 RPC 服务。                                                                                                     |
| **类型校验** | Zod                                             | 对用户输入参数进行运行时类型校验。                                                                                                                     |
| **链适配器** | 抽象接口 + 多链实现 (EVM / Solana / 其他)       | 提供统一的链交互接口，封装不同链的差异（地址格式、交易签名、ABI/IDL 解析等），实现可插拔的多链支持架构。                                               |

---

## 🌐 多链架构设计（支持非 EVM 链）

为了支持 Solana 等非 EVM 链，Contract Man 将采用 **链适配器模式 (Chain Adapter Pattern)**，通过抽象接口统一不同链的交互逻辑，实现真正的多链支持。

### 🏗️ 核心架构设计

```typescript
/**
 * 链适配器抽象接口
 * 所有链的实现都必须遵循此接口，确保UI层的统一性
 */
interface ChainAdapter {
  // ========== 基础信息 ==========
  chainType: "EVM" | "SOLANA" | "COSMOS" | "OTHER"; // 链类型
  chainId: string; // 链 ID (EVM: number, Solana: mainnet-beta / devnet 等)
  chainName: string; // 链名称
  nativeCurrency: { name: string; symbol: string; decimals: number }; // 原生代币信息

  // ========== 合约/程序解析 ==========
  /**
   * 验证地址格式是否合法
   * @param address - 合约地址或程序地址
   * @returns 是否合法
   */
  validateAddress(address: string): boolean;

  /**
   * 获取合约/程序的接口定义 (ABI / IDL)
   * @param address - 合约/程序地址
   * @returns 接口定义 (EVM: ABI JSON, Solana: IDL JSON)
   */
  fetchContractInterface(address: string): Promise<ContractInterface>;

  /**
   * 解析接口定义，提取函数/指令列表
   * @param contractInterface - 合约接口定义
   * @returns 标准化的函数列表
   */
  parseContractInterface(
    contractInterface: ContractInterface
  ): FunctionDefinition[];

  // ========== 钱包连接 ==========
  /**
   * 连接钱包
   * @returns 连接的账户地址
   */
  connectWallet(): Promise<string>;

  /**
   * 断开钱包连接
   */
  disconnectWallet(): Promise<void>;

  /**
   * 获取当前连接的账户
   */
  getConnectedAccount(): Promise<string | null>;

  // ========== 合约/程序调用 ==========
  /**
   * 执行只读调用 (EVM: view/pure 函数, Solana: 模拟交易或查询账户)
   * @param params - 调用参数
   * @returns 调用结果
   */
  executeReadCall(params: ReadCallParams): Promise<CallResult>;

  /**
   * 执行写入调用 (需要签名并上链)
   * @param params - 调用参数
   * @returns 交易结果 (包含交易哈希、Gas/费用等)
   */
  executeWriteCall(params: WriteCallParams): Promise<TransactionResult>;

  /**
   * 模拟交易执行 (Dry Run)
   * @param params - 调用参数
   * @returns 模拟结果
   */
  simulateTransaction(params: WriteCallParams): Promise<SimulationResult>;

  // ========== 交易查询 ==========
  /**
   * 根据交易哈希查询交易详情
   * @param txHash - 交易哈希或签名
   * @returns 交易详情
   */
  getTransaction(txHash: string): Promise<TransactionDetail>;

  // ========== 代码生成 ==========
  /**
   * 生成前端调用代码
   * @param params - 代码生成参数
   * @returns 生成的代码字符串
   */
  generateCode(params: CodeGenParams): string;
}

/**
 * 标准化的函数定义接口
 * 统一 EVM 和 Solana 的函数/指令表示
 */
interface FunctionDefinition {
  name: string; // 函数/指令名称
  type: "read" | "write"; // 类型: read (只读) / write (写入)
  inputs: Array<{
    name: string; // 参数名
    type: string; // 类型 (标准化后的类型字符串)
    internalType?: string; // 原始类型 (可选)
    description?: string; // 参数描述 (可选)
  }>;
  outputs?: Array<{
    name?: string;
    type: string;
  }>;
  stateMutability?: "pure" | "view" | "nonpayable" | "payable"; // EVM 状态可变性
  description?: string; // 函数描述 (从 NatSpec 或 IDL 文档提取)
}
```

### ABI / IDL 获取与缓存

- **EVM 链：**
  - 通过对应区块浏览器 API（例如 `https://api.etherscan.io/api?module=contract&action=getabi&address=...`）获取 ABI。
  - API Key 存放于受信任的边缘服务（Cloudflare Worker / Serverless BFF），前端调用内部 `/api/abi?chainId=&address=` 进行代理，避免泄露密钥。
  - 对响应结果进行 1 小时（可配置）内存 + IndexedDB 缓存，命中后直接返回；对失败结果（未验证、限流）缓存短生命周期（如 5 分钟），避免不断重试。
  - 一旦返回状态 `Contract source code not verified` 或访问量超限，立即提示前端切换到手动上传流程。

- **Solana 链：**
  - 优先通过 RPC 查询 Anchor IDL Account；若不存在则调用 Solana Program Registry API。
  - IDL 请求结果同样在 IndexedDB 缓存，Key 由 `(programId, network)` 组成；同步记录版本号用于变更检测。
  - 若自动拉取失败，回退到用户手动上传 IDL；上传后存入缓存并标记为“用户提供”来源。

- **通用策略：**
  - 所有接口获取逻辑统一封装在 `ContractInterfaceService`，对 UI 层暴露 `getInterface(chainId, address)`。
  - 失败时返回结构化错误（`reason`, `suggestion`），供调用过程可视化模块展示。
- 缓存清理与刷新通过设置面板触发，便于开发者在合约更新后重载最新 ABI/IDL。

### 客户端持久化实现

- **存储方案**：基于 IndexedDB，选用 Dexie.js 作为封装层，引入 `dexie-observable` 以支持实时监听；浏览器不支持 IndexedDB 时降级为 localStorage，仅保留基础配置。
- **数据库结构：**
  - `contracts`：存储合约/程序元信息与 ABI/IDL 缓存，字段含 `chainId`, `address`, `source`, `cachedAt`。
  - `callHistory`：记录调用历史（`id`, `chainId`, `functionName`, `args`, `resultSummary`, `timestamp`, `traceId`），索引支持按合约或时间查询。
  - `favorites`：保存收藏的请求模板，包括参数预设与关联链信息。
  - `userSettings`：存储主题、布局、默认 RPC、Trace 记录开关等个性化配置。
  - `traces`（可选）：持久化最近调用的 Trace 数据，默认保留最近 N 条供排查复用。
- **封装服务**：在 `src/storage/` 建立 `db.ts` 定义 Dexie 实例与版本迁移；分别实现 `historyRepository`, `settingsRepository`, `contractsRepository`，向业务层提供 Promise 化 CRUD API。
- **状态同步**：应用启动时加载用户设置与最近历史写入 Zustand；利用 `dexie-observable` 监听变更，支持多标签页同步更新。
- **备份导出**：通过 `exportData()` / `importData()` 接口批量读取或写入各表内容；导出时剔除或脱敏签名等敏感字段。

### 钱包与网络管理

- **EVM**：使用 wagmi + viem 构建钱包管理层，默认集成 MetaMask（BrowserProvider）、WalletConnect v2，遵循 EIP-1193 接口；所有写操作通过 `walletClient` 完成签名。
- **Solana**：使用 `@solana/wallet-adapter` 提供 Phantom、Solflare 等主流钱包支持，包装成与链适配器一致的 `connectWallet` / `disconnectWallet` / `sign` API。
- **网络切换**：EVM 侧复用 wagmi `configureChains` 方案并允许自定义 RPC；Solana 侧通过 context 提供 mainnet-beta / devnet 以及自定义 RPC。
- **状态暴露**：通过 Zustand store 聚合当前钱包地址、网络、连接状态，为顶部导航与 Trace 记录提供上下文。
- **安全策略**：仅调用外部钱包进行签名，不在客户端存储私钥；敏感数据（签名、原始交易）仅用于即时展示与导出时脱敏。
- **RPC 来源**：优先调用 Chainlist API (`https://chainid.network/chains.json`) 获取链的默认 RPC；若请求失败或用户需要自定义，则允许在 UI 中手动输入，并将其持久化至 `userSettings`。

### 🔄 EVM 链 vs Solana 链的核心差异对比

| 维度                    | **EVM 链** (Ethereum, BSC, Polygon 等)                             | **Solana 链**                                                                | **适配器处理策略**                                    |
| :---------------------- | :----------------------------------------------------------------- | :--------------------------------------------------------------------------- | :---------------------------------------------------- |
| **合约表示**            | 合约地址 (Contract Address) - 0x 开头的 20 字节十六进制            | 程序 ID (Program ID) - Base58 编码的公钥                                     | 统一为 `address` 字段，验证时根据链类型适配格式规则   |
| **接口定义**            | ABI (Application Binary Interface) - JSON 格式                     | IDL (Interface Definition Language) - JSON 格式 (类似 ABI)                   | 统一解析为 `FunctionDefinition[]`，抹平差异           |
| **函数分类**            | `view` / `pure` (只读), `payable` / `nonpayable` (写入)            | 无明确 read/write 区分，通过指令是否修改账户状态判断                         | 适配器内部自动分类为 `read` / `write`                 |
| **参数类型**            | Solidity 类型: `uint256`, `address`, `bytes`, `struct`, `array` 等 | Rust 类型映射: `u64`, `Pubkey`, `Vec<u8>`, 自定义 `struct` 等                | 映射为统一的类型系统，UI 层根据类型动态生成输入框     |
| **账户模型**            | 基于账户余额 (Account-based Model)                                 | 基于账户数据 (Account-based, 但合约调用需指定多个关联账户)                   | Solana 适配器需要支持多账户输入 (Accounts 参数)       |
| **交易签名**            | 使用 MetaMask / WalletConnect (EIP-1193)                           | 使用 Phantom / Solflare / Ledger (Wallet Adapter)                            | 各适配器封装各自的钱包连接逻辑                        |
| **Gas / 费用**          | Gas Price, Gas Limit, Max Fee Per Gas                              | Lamports (固定费用，由交易签名数决定)                                        | 统一抽象为 `feeEstimate` 字段，展示时根据链类型格式化 |
| **交易哈希**            | 0x 开头的 32 字节十六进制                                          | Base58 编码的签名                                                            | 统一为 `txHash` 或 `signature` 字段                   |
| **事件/日志**           | Event Logs (通过 `topics` 和 `data` 编码)                          | 程序日志 (Program Logs, 字符串形式) 和账户状态变化                           | 适配器解析后统一为结构化的日志格式                    |
| **前端 SDK**            | ethers.js, viem, wagmi, web3.js                                    | @solana/web3.js, @project-serum/anchor                                       | 各适配器独立实现代码生成器                            |
| **RPC 调用**            | `eth_call`, `eth_sendTransaction`, `eth_getTransactionReceipt`     | `getAccountInfo`, `simulateTransaction`, `sendTransaction`, `getTransaction` | 适配器封装各自的 RPC 方法                             |
| **只读调用成本**        | 免费 (通过 `eth_call`)                                             | 免费 (通过 `simulateTransaction` 或读取账户数据)                             | 统一为免费的只读操作                                  |
| **合约状态查询**        | 调用 `view` 函数获取返回值                                         | 读取账户数据 (Account Data) 并反序列化                                       | Solana 需要提供 "查询账户数据" 的独立功能模块         |
| **调试工具集成**        | Tenderly, Etherscan, Hardhat Fork                                  | Solana Explorer, Anchor Test Framework                                       | 适配器提供各自的调试工具链接                          |
| **Calldata / 指令数据** | Calldata (函数选择器 + ABI 编码的参数)                             | Instruction Data (序列化的 Borsh/Bincode 数据)                               | 适配器展示各自的原始数据格式                          |

### 🛠️ Solana 链适配器实现要点

**1. IDL 自动获取与解析**

- 优先从链上查询 IDL Account (Anchor 框架部署的程序)
- 支持用户手动上传 IDL JSON 文件
- 解析 IDL 的 `instructions` 为函数列表，`accounts` 为账户定义，`types` 为自定义类型

**2. 账户参数处理**

- Solana 程序调用需要传入多个账户 (Accounts)，包括：
  - 程序 ID (Program ID)
  - 签名者账户 (Signer)
  - 读写账户 (Writable Accounts)
  - 只读账户 (Readonly Accounts)
  - 系统程序账户等
- UI 需要提供 **动态账户输入区**，根据 IDL 的 `accounts` 定义自动生成输入框
- 支持从钱包自动填充签名者地址

**3. 指令分类策略**

- **Read 类型：** 通过 `simulateTransaction` 模拟指令执行，或直接读取账户数据反序列化
- **Write 类型：** 构建交易并通过钱包签名发送

**4. 代码生成示例**

```typescript
// Solana 代码生成模板 (@solana/web3.js)
import { Connection, PublicKey, Transaction } from "@solana/web3.js";
import { Program, AnchorProvider } from "@project-serum/anchor";
import idl from "./your_program.json"; // IDL 文件

const connection = new Connection("https://api.mainnet-beta.solana.com");
const programId = new PublicKey("YourProgramIDHere");

// 假设使用 Anchor 框架
const provider = AnchorProvider.env(); // 或者使用 wallet adapter
const program = new Program(idl, programId, provider);

// 调用指令 (Write)
async function callInstruction() {
  const tx = await program.methods
    .yourInstructionName(arg1, arg2) // 根据 IDL 生成
    .accounts({
      account1: new PublicKey("Account1AddressHere"),
      account2: new PublicKey("Account2AddressHere"),
      signer: provider.wallet.publicKey,
    })
    .rpc();
  console.log("Transaction Signature:", tx);
}

// 查询账户数据 (Read)
async function fetchAccountData() {
  const accountData = await program.account.yourAccountType.fetch(
    new PublicKey("AccountAddressHere")
  );
  console.log("Account Data:", accountData);
}
```

**5. 钱包集成**

- 集成 Solana Wallet Adapter (`@solana/wallet-adapter-react`)
- 支持主流 Solana 钱包: Phantom, Solflare, Ledger, Trezor, Sollet

**6. 交易费用展示**

- 以 **SOL** 为单位展示 (转换自 Lamports: 1 SOL = 10^9 Lamports)
- 显示预估费用 (通常为固定值，约 0.000005 SOL/签名)

### 📊 UI/UX 适配建议

| UI 组件                      | EVM 链                                        | Solana 链                                    | 统一方案                                          |
| :--------------------------- | :-------------------------------------------- | :------------------------------------------- | :------------------------------------------------ |
| **地址输入框**               | 提示格式: `0x...` (42 字符)                   | 提示格式: Base58 (32-44 字符)                | 根据选中的链自动切换地址格式提示和校验规则        |
| **函数/指令选择器**          | 显示函数签名，如 `transfer(address, uint256)` | 显示指令名，如 `initialize`, `swap`          | 统一为 `name(params)` 格式，参数可折叠查看        |
| **参数输入区**               | 按 Solidity 类型生成输入框                    | 按 Rust 类型映射生成输入框                   | 统一类型映射表，动态生成输入组件                  |
| **账户参数区 (Solana 独有)** | 无                                            | 需要额外显示 Accounts 参数输入区             | Solana 链显示独立的 "Accounts" Tab 或折叠区域     |
| **执行按钮**                 | "Execute Read" / "Execute Write"              | "Simulate Instruction" / "Send Transaction"  | 根据链类型动态显示按钮文案                        |
| **返回结果展示**             | JSON Viewer + Event Logs                      | JSON Viewer + Program Logs + Account Changes | 统一 JSON Viewer，日志区根据链类型展示不同内容    |
| **Gas/费用显示**             | Gas Used, Gas Price, Total Fee (ETH)          | Transaction Fee (SOL)                        | 统一为 "Transaction Fee" 字段，单位根据链动态显示 |
| **交易哈希/签名**            | 链接到 Etherscan                              | 链接到 Solana Explorer                       | 根据链类型生成对应的浏览器链接                    |

### 🔌 插件化多链扩展流程

1. **定义链适配器插件**

   ```typescript
   // solana-adapter-plugin.ts
   import { ChainAdapter } from "@contract-man/core";

   export class SolanaAdapter implements ChainAdapter {
     chainType = "SOLANA" as const;
     chainId = "mainnet-beta";
     chainName = "Solana Mainnet";

     // 实现所有接口方法...
   }

   // 注册插件
   import { registerChainAdapter } from "@contract-man/core";
   registerChainAdapter(new SolanaAdapter());
   ```

2. **UI 自动适配**

   - 用户选择链时,系统自动加载对应的适配器
   - UI 组件根据适配器的 `chainType` 动态调整展示内容
   - 参数输入、结果展示、代码生成均通过适配器接口调用

3. **代码生成扩展**
   - 每个适配器实现自己的 `generateCode()` 方法
   - 支持多框架代码生成 (Solana: `@solana/web3.js`, `@project-serum/anchor`)

---

## 🎨 界面布局与交互设计

```mermaid
graph TD
    A[顶部导航栏] --> B[左侧合约面板];
    A --> C[主编辑区];
    A --> D[右侧结果面板];
    A --> E[底部工具栏];

    subgraph 顶部导航栏功能
        A --> A1[网络选择];
        A --> A2[钱包连接];
        A --> A3[RPC 配置];
        A1 & A2 & A3 --> A4[显示当前网络、钱包地址和连接状态];
    end

    subgraph 左侧合约面板
        B --> B1[输入合约地址 / 上传 ABI];
        B --> B2[合约函数列表 (Read / Write Tabs，支持搜索)];
        B --> B3[历史调用记录 / 收藏函数列表];
        B1 --> B4[自动解析 ABI 并显示函数分类，加载历史];
    end

    subgraph 主编辑区上半部分 - 参数输入与执行
        C --> C1[函数信息栏 (函数名, 签名, 类型)];
        C --> C2[参数输入表单 (动态生成，含类型校验)];
        C --> C3[执行按钮区域 (Read / Write 按钮，Gas 预估)];
        C3 --> C4[调用后将结果发送至下半部分];
    end

    subgraph 主编辑区下半部分 - 调用结果展示与调试
        C4 --> C5[调用结果 JSON Viewer (支持格式化、复制)];
        C4 --> C6[Transaction Logs / Event Decoder (显示原始和解码后的事件)];
        C4 --> C7[Gas 分析 & Calldata 查看 (原始 Calldata 和解码预览)];
        C4 --> C8[错误/警告信息显示];
    end

    subgraph 右侧结果面板 - 合约信息与代码生成
        D --> D1[合约信息展示 (地址、链、ABI 摘要)];
        D --> D2[前端代码生成 Tabs (ethers / viem / wagmi / web3)];
        D --> D3[选择不同前端框架生成对应调用代码];
    end

    subgraph 底部工具栏 - 状态栏
        E --> E1[连接状态实时显示];
        E --> E2[错误信息提示];
        E --> E3[当前操作进度];
    end
```

### 🧠 交互层说明

| 区域             | 功能说明                     | 用户操作                          | 系统反馈                                 |
| :--------------- | :--------------------------- | :-------------------------------- | :--------------------------------------- |
| 顶部导航栏       | 网络选择、钱包连接、RPC 配置 | 切换网络 / 连接钱包 / 配置 RPC    | 显示当前网络、钱包地址和连接状态         |
| 左侧合约面板     | 合约与函数列表、历史记录     | 输入合约地址、上传 ABI、选择函数  | 自动解析 ABI 并显示函数分类，加载历史    |
| 主编辑区上半部分 | 参数输入与执行、代码生成     | 填写参数、点击「Read」或「Write」 | 调用后将结果发送至下半部分               |
| 主编辑区下半部分 | 调用结果展示、调试信息       | 查看返回 JSON、Gas、Logs          | 支持格式化 / 复制结果、解码事件          |
| 右侧结果面板     | 合约信息，生成调用代码       | 查看合约信息，生成调用代码        | 部署的合约信息，选择不同前端框架生成代码 |
| 底部工具栏       | 状态栏                       | -                                 | 状态实时显示 (如连接状态, 错误信息)      |

---

## 🏗️ 响应式布局技术设计

### 核心组件：shadcn/ui Resizable

Contract Man 采用 **shadcn/ui 的 Resizable 组件**实现可调整大小的三栏布局，提供类似 VS Code 和 Postman 的专业开发工具体验。

#### 📐 布局架构

```typescript
/**
 * 主布局组件结构
 * 基于 react-resizable-panels 实现
 */
import {
  ResizableHandle,
  ResizablePanel,
  ResizablePanelGroup,
} from "@/components/ui/resizable";

export function ContractManLayout() {
  return (
    <div className="flex h-screen flex-col">
      {/* 顶部导航栏 - 固定高度 */}
      <Header className="h-16 border-b" />

      {/* 主内容区 - 可调整大小的三栏布局 */}
      <ResizablePanelGroup
        direction="horizontal"
        className="flex-1"
        onLayout={(sizes) => {
          // 保存布局配置到 localStorage
          saveLayoutPreference("main-layout", sizes);
        }}
      >
        {/* 左侧面板 - 合约与函数列表 */}
        <ResizablePanel
          defaultSize={20} // 默认占 20% 宽度
          minSize={15} // 最小 15%
          maxSize={35} // 最大 35%
          collapsible={true} // 支持折叠
          collapsedSize={4} // 折叠后占 4%
        >
          <ContractSidebar />
        </ResizablePanel>

        {/* 左侧拖拽手柄 */}
        <ResizableHandle withHandle />

        {/* 主编辑区 - 参数输入与结果展示 */}
        <ResizablePanel defaultSize={50} minSize={30}>
          <ResizablePanelGroup direction="vertical">
            {/* 上半部分 - 参数输入与执行 */}
            <ResizablePanel defaultSize={40} minSize={20} maxSize={80}>
              <FunctionInputPanel />
            </ResizablePanel>

            {/* 垂直拖拽手柄 */}
            <ResizableHandle />

            {/* 下半部分 - 调用结果展示 */}
            <ResizablePanel defaultSize={60} minSize={20}>
              <ResultPanel />
            </ResizablePanel>
          </ResizablePanelGroup>
        </ResizablePanel>

        {/* 右侧拖拽手柄 */}
        <ResizableHandle withHandle />

        {/* 右侧面板 - 合约信息与代码生成 */}
        <ResizablePanel
          defaultSize={30}
          minSize={20}
          maxSize={50}
          collapsible={true}
          collapsedSize={4}
        >
          <CodeGeneratorPanel />
        </ResizablePanel>
      </ResizablePanelGroup>

      {/* 底部状态栏 - 固定高度 */}
      <StatusBar className="h-8 border-t" />
    </div>
  );
}
```

### 🎨 组件实现细节

#### 1️⃣ **左侧合约面板 (ContractSidebar)**

```typescript
/**
 * 左侧合约面板组件
 * 包含合约地址输入、函数列表、历史记录等
 */
function ContractSidebar() {
  return (
    <div className="flex h-full flex-col">
      {/* 面板头部 */}
      <div className="border-b p-4">
        <h2 className="text-lg font-semibold">Contracts</h2>
      </div>

      {/* 可滚动内容区 */}
      <ScrollArea className="flex-1">
        <div className="space-y-4 p-4">
          {/* 合约地址输入区 */}
          <ContractAddressInput />

          {/* 链选择器 */}
          <ChainSelector />

          {/* Tabs: 函数列表 / 历史记录 / 收藏 */}
          <Tabs defaultValue="functions" className="w-full">
            <TabsList className="grid w-full grid-cols-3">
              <TabsTrigger value="functions">Functions</TabsTrigger>
              <TabsTrigger value="history">History</TabsTrigger>
              <TabsTrigger value="favorites">Favorites</TabsTrigger>
            </TabsList>

            <TabsContent value="functions">
              {/* Read/Write 函数分组 */}
              <FunctionList />
            </TabsContent>

            <TabsContent value="history">
              <CallHistoryList />
            </TabsContent>

            <TabsContent value="favorites">
              <FavoritesList />
            </TabsContent>
          </Tabs>
        </div>
      </ScrollArea>
    </div>
  );
}
```

#### 2️⃣ **主编辑区上半部分 (FunctionInputPanel)**

```typescript
/**
 * 函数参数输入面板
 * 动态生成参数输入表单
 */
function FunctionInputPanel() {
  const selectedFunction = useContractStore((s) => s.selectedFunction);

  return (
    <div className="flex h-full flex-col">
      {/* 函数信息栏 */}
      <div className="border-b bg-muted/50 p-4">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="font-mono text-lg font-semibold">
              {selectedFunction?.name}
            </h3>
            <p className="text-sm text-muted-foreground">
              {selectedFunction?.signature}
            </p>
          </div>
          <Badge
            variant={
              selectedFunction?.type === "read" ? "secondary" : "default"
            }
          >
            {selectedFunction?.type}
          </Badge>
        </div>
      </div>

      {/* 参数输入区 - 可滚动 */}
      <ScrollArea className="flex-1 p-4">
        <DynamicParameterForm function={selectedFunction} />
      </ScrollArea>

      {/* 执行按钮区 - 固定底部 */}
      <div className="border-t p-4">
        <div className="flex items-center justify-between">
          {/* Gas 预估显示 (仅 Write 函数) */}
          {selectedFunction?.type === "write" && (
            <div className="text-sm text-muted-foreground">
              Est. Gas: <span className="font-mono">~21,000</span>
            </div>
          )}

          {/* 执行按钮 */}
          <Button size="lg" className="ml-auto" onClick={handleExecute}>
            {selectedFunction?.type === "read"
              ? "Execute Read"
              : "Execute Write"}
          </Button>
        </div>
      </div>
    </div>
  );
}
```

#### 3️⃣ **主编辑区下半部分 (ResultPanel)**

```typescript
/**
 * 调用结果展示面板
 * 支持多种格式展示：JSON、Logs、Calldata
 */
function ResultPanel() {
  const result = useContractStore((s) => s.callResult);

  return (
    <div className="flex h-full flex-col">
      {/* 结果类型 Tabs */}
      <Tabs defaultValue="result" className="flex h-full flex-col">
        <TabsList className="border-b px-4">
          <TabsTrigger value="result">Result</TabsTrigger>
          <TabsTrigger value="logs">Logs</TabsTrigger>
          <TabsTrigger value="calldata">Calldata</TabsTrigger>
          <TabsTrigger value="gas">Gas Analysis</TabsTrigger>
        </TabsList>

        {/* JSON Viewer */}
        <TabsContent value="result" className="flex-1 overflow-auto">
          <div className="p-4">
            <JsonViewer
              data={result?.data}
              collapsed={2}
              copyable
              downloadable
            />
          </div>
        </TabsContent>

        {/* Event Logs */}
        <TabsContent value="logs" className="flex-1 overflow-auto">
          <EventLogsList logs={result?.logs} />
        </TabsContent>

        {/* Calldata 查看器 */}
        <TabsContent value="calldata" className="flex-1 overflow-auto">
          <CalldataViewer calldata={result?.calldata} />
        </TabsContent>

        {/* Gas 分析 */}
        <TabsContent value="gas" className="flex-1 overflow-auto">
          <GasAnalysis gasData={result?.gasData} />
        </TabsContent>
      </Tabs>
    </div>
  );
}
```

#### 4️⃣ **右侧代码生成面板 (CodeGeneratorPanel)**

```typescript
/**
 * 代码生成面板
 * 支持多框架代码生成
 */
function CodeGeneratorPanel() {
  const [selectedFramework, setSelectedFramework] = useState("ethers");
  const chainAdapter = useChainAdapter();

  return (
    <div className="flex h-full flex-col">
      {/* 面板头部 */}
      <div className="border-b p-4">
        <h2 className="text-lg font-semibold">Code Generator</h2>
      </div>

      {/* 合约信息摘要 */}
      <div className="border-b bg-muted/30 p-4">
        <ContractInfoSummary />
      </div>

      {/* 框架选择器 */}
      <div className="border-b p-4">
        <Select value={selectedFramework} onValueChange={setSelectedFramework}>
          <SelectTrigger>
            <SelectValue placeholder="Select framework" />
          </SelectTrigger>
          <SelectContent>
            {/* 根据链类型动态显示框架选项 */}
            {chainAdapter.chainType === "EVM" ? (
              <>
                <SelectItem value="ethers">ethers.js</SelectItem>
                <SelectItem value="viem">viem</SelectItem>
                <SelectItem value="wagmi">wagmi</SelectItem>
                <SelectItem value="web3js">web3.js</SelectItem>
              </>
            ) : (
              <>
                <SelectItem value="solana-web3">@solana/web3.js</SelectItem>
                <SelectItem value="anchor">@project-serum/anchor</SelectItem>
                <SelectItem value="wallet-adapter">
                  @solana/wallet-adapter
                </SelectItem>
              </>
            )}
          </SelectContent>
        </Select>
      </div>

      {/* 生成的代码 - 可滚动 */}
      <ScrollArea className="flex-1">
        <div className="p-4">
          <CodeBlock
            language="typescript"
            code={generateCode(selectedFramework)}
            showLineNumbers
            copyable
          />
        </div>
      </ScrollArea>

      {/* 操作按钮 */}
      <div className="border-t p-4">
        <div className="flex gap-2">
          <Button variant="outline" size="sm" onClick={handleCopy}>
            <Copy className="mr-2 h-4 w-4" />
            Copy Code
          </Button>
          <Button variant="outline" size="sm" onClick={handleDownload}>
            <Download className="mr-2 h-4 w-4" />
            Download
          </Button>
        </div>
      </div>
    </div>
  );
}
```

### 💾 布局状态持久化

```typescript
/**
 * 布局偏好设置管理
 * 使用 localStorage 持久化用户的布局配置
 */
import { create } from "zustand";
import { persist } from "zustand/middleware";

interface LayoutState {
  // 主布局尺寸 [左侧, 中间, 右侧]
  mainLayoutSizes: number[];
  // 主编辑区垂直布局尺寸 [上半部分, 下半部分]
  editorLayoutSizes: number[];
  // 面板折叠状态
  leftPanelCollapsed: boolean;
  rightPanelCollapsed: boolean;

  // 操作方法
  setMainLayoutSizes: (sizes: number[]) => void;
  setEditorLayoutSizes: (sizes: number[]) => void;
  toggleLeftPanel: () => void;
  toggleRightPanel: () => void;
  resetLayout: () => void;
}

export const useLayoutStore = create<LayoutState>()(
  persist(
    (set) => ({
      // 默认布局配置
      mainLayoutSizes: [20, 50, 30],
      editorLayoutSizes: [40, 60],
      leftPanelCollapsed: false,
      rightPanelCollapsed: false,

      setMainLayoutSizes: (sizes) => set({ mainLayoutSizes: sizes }),
      setEditorLayoutSizes: (sizes) => set({ editorLayoutSizes: sizes }),
      toggleLeftPanel: () =>
        set((state) => ({ leftPanelCollapsed: !state.leftPanelCollapsed })),
      toggleRightPanel: () =>
        set((state) => ({ rightPanelCollapsed: !state.rightPanelCollapsed })),
      resetLayout: () =>
        set({
          mainLayoutSizes: [20, 50, 30],
          editorLayoutSizes: [40, 60],
          leftPanelCollapsed: false,
          rightPanelCollapsed: false,
        }),
    }),
    {
      name: "contract-man-layout-storage",
    }
  )
);
```

### 📱 响应式适配策略

```typescript
/**
 * 响应式布局组件
 * 在小屏幕上自动切换为垂直布局或折叠面板
 */
import { useMediaQuery } from "@/hooks/use-media-query";

function ResponsiveLayout() {
  const isDesktop = useMediaQuery("(min-width: 1024px)");
  const isTablet = useMediaQuery("(min-width: 768px)");

  if (isDesktop) {
    // 桌面端: 三栏可调整布局
    return <DesktopLayout />;
  } else if (isTablet) {
    // 平板端: 双栏布局 + 抽屉式右侧面板
    return <TabletLayout />;
  } else {
    // 移动端: 单栏布局 + 底部导航
    return <MobileLayout />;
  }
}
```

### 🎯 布局增强功能

| 功能             | 说明                                                                       | 实现方式                                         |
| :--------------- | :------------------------------------------------------------------------- | :----------------------------------------------- |
| **双击重置**     | 双击拖拽手柄恢复默认布局                                                   | 监听 `onDoubleClick` 事件，调用 `resetLayout()`  |
| **键盘快捷键**   | 使用快捷键快速折叠/展开面板（如 `Cmd+B` 切换左侧，`Cmd+Shift+B` 切换右侧） | 集成 `react-hotkeys-hook`                        |
| **布局预设**     | 提供多种预设布局（专注模式、调试模式、全屏代码等）                         | 预定义多组 `layoutSizes` 配置，一键切换          |
| **全屏模式**     | 点击面板头部的全屏按钮，将面板最大化                                       | 临时调整 `sizes` 为 `[0, 100, 0]`                |
| **拖拽平滑动画** | 拖拽过程中的平滑过渡效果                                                   | Resizable 组件内置支持，通过 CSS transition 实现 |
| **最小宽度保护** | 防止面板被拖拽得过小导致内容不可见                                         | 设置 `minSize` 属性（如 15%）                    |
| **记忆上次布局** | 重新打开应用时恢复上次的布局状态                                           | 使用 Zustand persist middleware + localStorage   |

### 🔧 shadcn/ui Resizable 配置

**安装组件：**

```bash
npx shadcn-ui@latest add resizable
```

**核心依赖：**

- `react-resizable-panels` - 底层拖拽调整库
- `@radix-ui/react-separator` - 拖拽手柄分隔符

**主题定制：**

```css
/* globals.css - 自定义拖拽手柄样式 */
[data-panel-group-direction="horizontal"] > [data-panel-resize-handle-enabled] {
  @apply w-1 bg-border hover:bg-primary/20 transition-colors;
}

[data-panel-group-direction="vertical"] > [data-panel-resize-handle-enabled] {
  @apply h-1 bg-border hover:bg-primary/20 transition-colors;
}

/* 拖拽手柄激活状态 */
[data-panel-resize-handle-active] {
  @apply bg-primary/40;
}

/* 折叠面板的动画 */
[data-panel][data-panel-collapsible="true"] {
  transition: flex-basis 200ms ease-in-out;
}
```

---

## ⚙️ 插件扩展机制

Contract Studio 将设计为高度可扩展的架构，允许开发者构建自定义插件，以支持特定链、协议或功能。

```typescript
// 插件接口定义
interface ContractStudioPlugin {
  id: string; // 唯一插件 ID
  name: string; // 插件名称
  icon?: string; // 插件图标 (可选)
  description?: string; // 插件描述 (可选)

  // 生命周期钩子
  onInit?(context: StudioContext): void; // 插件初始化时调用
  onBeforeCall?(params: CallParams): CallParams; // 在合约调用前修改参数
  onAfterCall?(result: CallResult): void; // 在合约调用后处理结果

  // UI 扩展点
  renderLeftPanelExtension?(): React.ReactNode; // 在左侧面板渲染额外组件
  renderMainPanelExtension?(): React.ReactNode; // 在主编辑区渲染额外组件
  renderRightPanelExtension?(): React.ReactNode; // 在右侧结果区渲染额外组件
  renderSettingsPanel?(): React.ReactNode; // 在设置中渲染插件配置界面

  // 功能扩展
  addChainSupport?(chainConfig: ChainConfig): void; // 增加自定义链支持
  addCodeGenerator?(generatorConfig: CodeGeneratorConfig): void; // 增加新的代码生成模板
  // ... 其他自定义扩展点
}

// 示例上下文和参数类型 (简化)
interface StudioContext {
  // 提供对内部状态和 API 的访问
  rpcProvider: any;
  wallet: any;
  // ...
}

interface CallParams {
  contractAddress: string;
  functionName: string;
  args: any[];
  // ...
}

interface CallResult {
  data: any;
  txHash?: string;
  gasUsed?: number;
  // ...
}
```

**可扩展场景示例：**

- **自定义链 RPC 与签名逻辑：** 为非主流 EVM 链（如 Sei, Solana, Cosmos SDK 链）或特定的企业联盟链提供 RPC 和交易签名适配器。
- **自定义返回结果可视化面板：** 例如，将 NFT 合约的 `tokenURI` 返回结果渲染为图片或 3D 模型。
- **新增「Mock 调用结果」功能：** 允许用户模拟合约调用返回值，无需实际部署合约即可测试前端逻辑。
- **「多签模拟」插件：** 模拟 Gnosis Safe 等多签合约的交易构建和签名流程。
- **「Gas 优化建议」插件：** 根据合约调用模式和链上数据，提供 Gas 优化建议。

---

## 🧩 代码生成逻辑设计

代码生成器将采用模板引擎（如 Handlebars, EJS）或字符串拼接的方式，根据用户选择的框架和当前调用配置动态生成代码。

| 模板名                   | 链类型     | 框架 / 库                     | 示例场景                         | 生成代码片段描述                                                 |
| :----------------------- | :--------- | :---------------------------- | :------------------------------- | :--------------------------------------------------------------- |
| `ethers.js`              | **EVM**    | 通用 JS/TS 环境               | 简单 DApp、脚本、Node.js 后端    | `new ethers.Contract(address, abi, provider/signer)`             |
| `viem`                   | **EVM**    | 现代前端 (Next.js)            | Typescript 优先、轻量级、新 DApp | `readContract`, `writeContract`, `simulateContract`              |
| `wagmi`                  | **EVM**    | React Hook 体系               | React DApp、注重开发者体验       | `useContractRead`, `useContractWrite`, `usePrepareContractWrite` |
| `web3.js`                | **EVM**    | 传统 DApp 项目                | 兼容性优先、老项目集成           | `new web3.eth.Contract(abi, address)`                            |
| `web3.py`                | **EVM**    | Python DApp / 脚本            | Python 后端服务、数据分析        | `contract.functions.yourFunction(...).call()`                    |
| `go-ethereum`            | **EVM**    | Go DApp / 服务                | Go 后端服务、高性能应用          | ABI 绑定代码，函数调用示例                                       |
| `@solana/web3.js`        | **Solana** | Solana 原生 SDK               | Solana DApp、原生程序调用        | `Connection`, `Transaction`, `sendAndConfirmTransaction`         |
| `@project-serum/anchor`  | **Solana** | Anchor 框架 (推荐)            | Anchor 程序调用、类型安全        | `Program.methods.instructionName().accounts({...}).rpc()`        |
| `@solana/wallet-adapter` | **Solana** | Solana 钱包集成 (React Hooks) | React Solana DApp                | `useWallet()`, `useConnection()`, `sendTransaction`              |

### 示例模板（ethers.js）

```ts
import { ethers } from "ethers";

// 替换为实际合约地址、ABI 与 RPC Provider
const contractAddress = "0xYourContractAddressHere";
const contractABI = [
  /* ... ABI 内容 ... */
];
const provider = new ethers.JsonRpcProvider("https://your.rpc.url");
const contract = new ethers.Contract(contractAddress, contractABI, provider);

// Read 函数示例
async function readData() {
  try {
    const result = await contract.yourReadFunction("0xParameterAddress", 123);
    console.log("Read Result:", result);
  } catch (error) {
    console.error("Read Error:", error);
  }
}

// Write 函数示例
async function writeData(signer: ethers.Signer) {
  const connected = contract.connect(signer);
  try {
    const tx = await connected.yourWriteFunction(
      "0xReceiverAddress",
      ethers.parseUnits("100", 18)
    );
    await tx.wait();
    console.log("Transaction Hash:", tx.hash);
  } catch (error) {
    console.error("Write Error:", error);
  }
}

// 使用示例
// const provider = new ethers.BrowserProvider(window.ethereum);
// const signer = await provider.getSigner();
// await readData();
// await writeData(signer);
```

---

## 🔍 调用过程可视化实现方案

### Trace 数据结构

```ts
type TraceStep =
  | { stage: "validate"; input: unknown; result: ValidationResult }
  | { stage: "normalize"; before: unknown; after: unknown }
  | { stage: "encode"; encoder: "abi" | "idl"; input: unknown; output: string }
  | { stage: "sign"; wallet: string; request: RawTransaction; signed: string }
  | { stage: "rpc-request"; payload: unknown }
  | { stage: "rpc-response"; payload: unknown; durationMs: number }
  | { stage: "decode"; input: unknown; output: unknown }
  | { stage: "error"; stageRef: TraceStep["stage"]; error: ErrorLike };

interface CallTrace {
  id: string;
  chainType: "EVM" | "SOLANA";
  functionName: string;
  steps: TraceStep[];
  startedAt: number;
  finishedAt?: number;
}
```

- 每次调用创建一个 `CallTrace` 实例存入 Zustand store；步骤通过管道中间件追加。
- 失败时记录 `error` 步骤，并附带 `stageRef` 指向出错环节。

### Flow 视图实现

- 选型 `@xyflow/react`（React Flow）作为流程图渲染引擎，提供节点布局、连线与交互能力。
- 定义自定义节点组件 `TraceNode`，包含标题、状态标签（`success`/`pending`/`error`）与摘要信息。
- 利用布局算法（如 `dagre` 插件）在渲染前生成左右排列的步骤位置，确保顺序与链路一致。
- 节点点击后通过侧栏 `TraceStepDrawer` 展示详细 JSON 数据；支持复制与格式化视图。
- Flow 视图与时间线共享同一 `CallTrace` 数据源，通过 UI 切换按钮控制渲染组件。

### 数据采集策略

1. **参数校验与归一化**：统一使用 Zod 的 `safeParse` 输出结构体；归一化（地址 checksum、bigint）后推送 `normalize` 步骤。
2. **编码阶段**：封装 ABI/IDL 编码函数，返回原始输入与编码结果；Solana IDL 则记录账户映射。
3. **签名阶段**：包装 `walletClient.sendTransaction` / `signTransaction`，在本地展示待签名负载（敏感字段遮盖）。
4. **RPC 请求与响应**：统一通过 `RpcClient`，在发送/返回时挂载数据与耗时；必要时对敏感信息（私钥、签名）打码。
5. **解码阶段**：在成功响应后记录解析结果；若解析异常则输出 `error`。

### UI 呈现

- ResultPanel 新增 “Trace” Tab，默认以 Flow（节点+箭头）布局展示各步骤；节点内显示步骤标题与状态标记。
- 支持在 Flow 视图与垂直时间线之间切换：Flow 适合全局概览，时间线用于细看时间顺序。
- 节点支持点击展开，弹出侧栏或 Popover 展示原始 JSON、格式化数据或错误详情。
- 错误节点高亮并展示建议，例如“检查地址格式”、“确认钱包已授权”。
- 提供导出按钮，输出 `CallTrace` JSON 以便共享。
- 支持“逐步播放”模式：用户点击某步骤，可在参数区或结果区同步展示对应的输入/输出数据快照。

### 性能与安全

- 默认仅保留最近 N 次 Trace（例如 20 条），避免 store 膨胀。
- 导出前自动脱敏：对签名、私钥等字段做遮盖或跳过。
- 可通过设置面板关闭 Trace 功能或切换成“轻量模式”（仅记录错误步骤），满足性能敏感场景。

---

## 📈 未来扩展方向（V2+）

| 模块                 | 功能描述                                                                                           | 价值主张                                                       |
| :------------------- | :------------------------------------------------------------------------------------------------- | :------------------------------------------------------------- |
| **批量调用**         | 支持 Multicall 聚合多个 `read` 调用，减少 RPC 请求；支持 Transaction Batch 批量发送 `write` 交易。 | 显著提升数据查询效率，降低 Gas 成本，简化复杂业务逻辑。        |
| **状态快照**         | 记录合约调用前后的存储槽 (Storage Slot) 变化，提供可视化对比。                                     | 帮助开发者深入理解合约内部状态流转，快速定位问题。             |
| **自动化测试**       | 定义输入/输出断言，将一系列调用保存为可重复执行的测试脚本，并集成到 CI/CD 流程。                   | 确保合约和前端交互的稳定性，提升开发质量，实现自动化回归测试。 |
| **协作模式**         | 允许多个团队成员共享合约集合、调用历史、测试用例，类似 Postman Workspace。                         | 促进团队协作，知识共享，标准化调试流程。                       |
| **SDK 集成**         | 提供可嵌入其他平台（如 Orderly One、DEX Builder、钱包浏览器）的 Web Components 或 JS SDK。         | 提升 Contract Studio 的复用性，将其能力赋能给更多应用场景。    |
| **多链账户管理**     | 统一管理不同链上的地址和私钥，方便跨链调试。                                                       | 简化多链 DApp 开发者的工作流。                                 |
| **Gas 优化建议**     | 基于 AI 或链上数据分析，对合约函数调用提供 Gas 优化建议。                                          | 帮助开发者降低用户使用成本，提升 DApp 竞争力。                 |
| **合约安全审计集成** | 与常见合约安全审计工具集成，在调试时提供潜在漏洞提示。                                             | 提升合约交互的安全性，减少上线风险。                           |
| **链上数据可视化**   | 将合约返回的复杂数据结构（如大型数组、嵌套对象）可视化为图表或表格。                               | 提高数据可读性，方便开发者快速理解数据含义。                   |

---
- 暴露钱包状态、可用账户、网络信息给 UI，用于顶部导航和调用签名流程；所有写操作必须经过钱包弹窗确认。
- 不提供本地私钥导入功能；若后续扩展，需要单独安全评估。
