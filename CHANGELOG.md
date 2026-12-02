# 更新记录

版本号与脚本头部 `@version` 字段一一对应。每次发布也会在 GitHub Releases 里建立同名 tag。

## 1.5.3

首个公开发布版本。功能对应本次发布时的代码状态：

- 画质档位：超清 4K、超清 2K、高清 1080P、高清 720P、标清 540P、极速、智能、不干预
- 把所选档位写入页面 `sessionStorage` 的 `MANUAL_SWITCH`，交由播放器自身取流
- 高画质兼容模式：覆盖 `navigator.hardwareConcurrency` / `deviceMemory`，改写 `__tea_sdk_ab_version_` 实验分组值
- 网络层读取：包装页面 `fetch` 与 `XMLHttpRequest`，提取视频码率列表与实验配置
- 原生清晰度菜单同步：自动定位菜单、按档位触发选项，目标档位不可用时退到可用最高档
- 叠加视频层兜底：原生菜单取不到目标档位时，用同步播放的静音视频层承载接口高码率源
- 悬浮控制面板：Shadow DOM、可拖拽、位置记忆、分辨率与同步状态显示
- 脚本管理器菜单命令：档位切换、功能开关、面板显隐、重新应用
- 站点范围：`douyin.com`、`*.douyin.com`、`iesdouyin.com`、`*.iesdouyin.com`；排除 `creator.douyin.com`

> 1.5.3 之前的版本属于本地迭代，未建立公开变更记录；本仓库从 1.5.3 开始维护 `CHANGELOG`。
