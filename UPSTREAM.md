# 来源与快照说明

本仓库是「甜味地理 Sweet Atlas」原版站点的完整快照，用于在线查看与对照。

| 项 | 内容 |
|---|---|
| 上游仓库 | https://github.com/hahahaha-dev/view-s-project |
| 上游提交 | `49ec4b5` Resolve merge conflict and update project |
| 快照日期 | 2026-12-08 |
| 快照内容 | 上传目录 `view-s-project/` 的工作树全量文件（含本地相对上游未提交的改动与新增文件），130 个文件、约 10.8 MB |
| 不含 | `.git` 目录（本仓库以全新历史提交，不复用上游提交图） |

## 目录

```
.
├─ index.html            单文件构建（约 5.9 MB，离线可独立打开）
├─ dist/                 多文件构建（网页源码与静态资源，入口 dist/index.html）
│  ├─ art/               插画与封面资源
│  └─ vendor/three.min.js  Three.js 0.160.1
├─ tools/                取数脚本
├─ README.md             原项目说明
├─ DATA-SOURCES.md       数据字段与来源
└─ COVER-ART.md          封面资产说明
```

## 许可

上游仓库未附明确的开源许可证文件，因此本仓库不擅自添加许可声明，一切权利按上游仓库的可见条款处理。仓库内 Three.js 为 MIT，Natural Earth 为公共领域，Noto Serif SC 为 SIL Open Font License 1.1，分别遵循其自身许可证（见 `dist/vendor/` 与 `COVER-ART.md`）。

若你希望以某个许可证正式发布，补充 `LICENSE` 文件即可。