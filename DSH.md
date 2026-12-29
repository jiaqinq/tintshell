# DeepSeek Harness Web · 滑动换装 / Reactive slider

[编辑星轨漫游](https://jiaqinq.github.io/tintshell/?lang=zh#theme/orbit-walk) · [Open Orbit Walk](https://jiaqinq.github.io/tintshell/?lang=en#theme/orbit-walk)

## 制作与使用

1. 在彩壳点「滑动换装」，拖动选择档位。每个档位可设置名称、强调色、角色符号或图片、内置插画或自选背景。支持 2–31 档、6 种轨道。选择「当前壁纸」可以继承主画布。角色图和自定义背景支持 PNG、JPEG、GIF、WebP，每份小于 3 MiB。视频请从「贴纸」添加，作为常驻或铺满的图层。
2. 点「应用到 DeepSeek Harness 预览」。在新会话模拟中拖动滑块，切换「浅色宿主」对照实际浅色窗口。模型选择、推理强度和权限不会随滑动改变。点击「作品存取」可保存完整工程，分享前检查所有档位和媒体。
3. 点「应用到软件」并选择 DeepSeek Harness。下载的 `tintshell-dsh.zip` 含可执行的客户端插件和原始媒体。先解压到单独目录，审阅 `client.js`、`package.json`、`index.js` 和 `cordis.patch.yml`。确认信任后，在 Web 的插件管理中通过绝对目录路径添加。此步骤需要用户自行选择目标环境。移除 `tintshell-dsh` 可停用，更新前请保留旧包。
4. 插件在 [conversation.input.dock](https://github.com/deepseek-ai/deepseek-harness/blob/master/packages/client/ui-conversation/src/client/contract/slots.ts) 加入滑块，在页面上方叠加不拦截点击的半透明媒体。动效开关控制视频、贴纸运动和动图。停止播放时使用封面，无封面的动图可能隐藏。输入栏和侧栏由宿主绘制。可映射滑块大小和颜色、轨道粗细、标签颜色与字号、操作栏底色、圆角与内边距。宿主自身的亮暗模式和配色会影响叠加结果。

## Build and install

1. Open **Reactive slider** and drag to edit any of 2–31 steps. Choose from six tracks, add labels, accents, symbols, portraits and backgrounds. Images can be PNG, JPEG, GIF or WebP under 3 MiB each. Use the main stickers tool for shared video layers.
2. Preview in DeepSeek Harness and try **Light host**. Use **Project files** to keep an editable copy. Review all steps and original media before sharing.
3. Choose **Use theme → DeepSeek Harness**, unpack `tintshell-dsh.zip` into a separate folder and review the code. The ZIP contains an executable client plugin. If trusted, add the absolute folder path using the Web plugin manager. Remove `tintshell-dsh` to disable it.
4. The dock adds a visual slider above the composer. It changes the step, accent, character and backdrop. It leaves model settings, reasoning and permissions alone. Media are translucent and click-through. Motion-off uses posters when available and can hide animations without one. The host draws its own sidebar and composer. TintShell can style the slider size and color, track thickness, label color and size, and bar background, radius and padding.

## 实测范围 / Verification

[GitHub Actions](https://github.com/jiaqinq/tintshell/actions/runs/52574510974) 使用托管 Ubuntu、DSH Web 0.4.0-rc.2 和空工作区，在仅开放回环网络的环境中加载导出的插件并拖动。背景从深海切换至沙丘，滑块强调色从 `#7ACBFF` 切换到 `#FFBB77`。测试使用定制的极光驿站样例。未登录、未发送提示、未验证其他版本或图形化安装流程。

A hosted Ubuntu test loaded the unpacked plugin in an empty DSH Web 0.4.0-rc.2 workspace with loopback networking only. A mouse drag changed the label, wallpaper and accent. This used a modified Aurora Station fixture. Testing did not cover account sign-in, model calls, other versions or the graphical installer.

| 滑动前 · Before | 滑动后 · After |
| --- | --- |
| ![Low tide](docs/dsh-before.png) | ![Daybreak](docs/dsh-after.png) |

[参考作品「滑动变祖」](https://github.com/kingOfSoySauce/dsh-liang-skin)启发了分档切换的交互。示例使用彩壳自有插画和贴纸。The step-based interaction took inspiration from the linked community skin. Sample artwork comes from TintShell.
