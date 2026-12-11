<div align="center">

<img src="skills/concur-autopilot/assets/icon.svg" width="96" alt="">

# Concur Autopilot

**说一句要报什么、发票在哪，AI 帮你把 SAP Concur 报销单填好。**

[English](README.md) · **中文**

![version](https://img.shields.io/badge/version-0.2.5-0070F2?style=flat-square&labelColor=131E29)
![agents](https://img.shields.io/badge/agents-Claude_Code_%C2%B7_Codex_%C2%B7_Qoder_%C2%B7_any_skill_loader-0070F2?style=flat-square&labelColor=131E29)
![platform](https://img.shields.io/badge/platform-Windows_%C2%B7_macOS-0070F2?style=flat-square&labelColor=131E29)
![install](https://img.shields.io/badge/install-nothing_needed-0070F2?style=flat-square&labelColor=131E29)

</div>

告诉你的 AI：「帮我把上周出差的打车和火车票报了，发票在邮箱里。」它会：

- **找发票**：从你的邮箱、你发给它的文件或本地文件夹里找，按行程日期挑出这次的票；
- **填报销单**：登录 Concur，建报告，逐笔录入，上传发票和行程单；
- **核对后停下**：对总额、查政策提醒，把汇总给你看，你说提交才提交。

## 为什么放心用

- **不替你提交。** 提交前一定停下，提交时要签的声明原文也会给你看。
- **不碰你的密码。** 验证码和密码由你自己输；邮箱里的一次性登录链接，它核对域名后才打开。
- **只动它自己建的东西。** 你已有的报告、草稿和发票不碰。
- **全程在你自己的电脑上。** 用你电脑上的浏览器操作 Concur，没有中间服务器。

## 安装

能加载 skill 的 AI agent 都能用，例如 Claude Code、Codex、Qoder，以及 [skills CLI](https://github.com/vercel-labs/skills) 支持的 70 多种 agent。下面几种方式任选一种。

**交给 AI 装**（任何 agent 都行）：把这句话发给它。

```text
帮我安装 concur-autopilot 这个 skill：从 https://github.com/seacen/concur-autopilot 下载 skills/concur-autopilot 整个文件夹，放进你的用户级 skills 目录（不是当前项目里），让它在所有对话里都能用。装好后告诉我放在哪了。
```

**skills CLI**：

```bash
npx skills add seacen/concur-autopilot -g
```

**插件市场**：

| Agent | 命令 |
|---|---|
| Claude Code | `/plugin marketplace add seacen/concur-autopilot`，再 `/plugin install concur-autopilot@concur-autopilot` |
| Codex | `codex plugin marketplace add seacen/concur-autopilot`，再 `codex plugin add concur-autopilot@concur-autopilot` |
| Qoder CLI | `qodercli plugins marketplace add seacen/concur-autopilot`，再 `qodercli plugins install concur-autopilot`（国内版把 `qodercli` 换成 `qoderclicn`） |

**桌面 app、不想用命令行**：从 [Releases](https://github.com/seacen/concur-autopilot/releases) 下载 zip。能导入插件的 app 直接导入（例如 Qoder：扩展 → 插件 → 添加插件 → 导入插件）；不能的，把 zip 里的 `skills/concur-autopilot` 文件夹放进 app 的 skills 目录。

装好后新开一个对话，skill 在对话开始时才加载。

## 第一次用

它会问你三件事：登录 Concur 的邮箱、你们公司的 Concur 网址、公司名。答案存在你电脑上的 `~/.concur-autopilot/me.md`（Windows：`$env:USERPROFILE\.concur-autopilot\me.md`），下次不再问。

## 你们公司的 Concur 档案

每家公司的 Concur 配置不同：费用类型、必填字段、不接受的字符、政策提醒都不一样。第一次跑完，它会把摸清的这些写成一份档案，放在 `~/.concur-autopilot/companies/<公司>.md`，下次直接照着填。同事之间可以互相传这份档案，放进自己的这个目录就行。插件升级不会动这个目录。

## 现在的限制

- 公司卡交易还没跑通，这部分它会和你一起手动处理。
- 只在 SAP Concur 新版报销界面（NextGen）上测过。

SAP Concur 是 SAP SE 的商标。本项目与 SAP 无关。报销内容的真实性由提交人负责。
