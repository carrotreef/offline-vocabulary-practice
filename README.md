# Offline Vocabulary Practice · 离线词汇练习

这是此前个人词汇学习软件的**独立 Android 公开重建预览版**，不是旧原生发行包的复制。保留原先使用方式：卡片、词书、拼写/听写、间隔复习、收藏、生词本、学习目标和统计、备份和导入。公开版完全离线，无账号、外部 API、广告、分析服务、远程发音或云同步。

## Open vocabulary packs / 开放词库

[导入指南 / Import guide](docs/WORDLIST_IMPORT.md) · [下载三份词库与许可说明 ZIP](https://github.com/carrotreef/offline-vocabulary-practice/raw/refs/heads/main/downloads/open-english-wordlists-cc-by-sa-4.0.zip)

- 通用英语 NGSL 1.2：2,809 词；学术英语 NAWL 1.2：955 个有效英文释义词条；合并版 3,764 词。
- 解压后选择 TSV，在 Android 中点击“导入自定义 TSV”。第二列为简易英文定义，不是中文翻译。也可导入自己有权使用的中英词表。
- 开放词库独立于 APK，由上游作者 Browne、Culligan、Phillips 按 [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/) 授权；软件和转换工具仍为 MIT。分享词库时须保留 [署名和来源](wordlists/cc-by-sa-4.0/ATTRIBUTION.md) 及许可。词库不是正式考试词表。

## Android

[Download Android APK preview / 下载安卓预览版](https://github.com/carrotreef/offline-vocabulary-practice/raw/refs/heads/main/downloads/offline-vocabulary-preview.apk) · SHA-256: `af73c267128b66827d23181fbe69e8f6c8f4a61d576a2678e73af70b7c5c4d8e`

**v1.1.0-preview** adds opt-in on-device vocabulary recovery and a forget control, with no network permission. Export progress and keep the original TSV before uninstalling a differently signed earlier preview; restore after installation. [Latest emulator QA](docs/ANDROID_DECK_RECOVERY_QA.md) · [1.0.1 launch fix](docs/ANDROID_EMULATOR_QA.md).

- 测试包名 `org.carrotreef.offlinevocab.preview`，Android 8.0+，不会覆盖旧版，也不会读取旧版数据。
- 双词书各 48 条新编示例（一般高校英语与学术英语），附中文释义和原创例句；基础条目带部分音标。不代表完整考试词表。自定义 TSV 从 Android 系统文件选择器导入，用户只应导入有权使用的材料。
- 卡片评级 10 分钟、1 天、3/7/15/30 天，支持可选薄弱词缩短首次复习、到期/生词/收藏练习、撤销、听写/默写、目标和最近学习统计。
- 英语发音使用系统已安装的本地语音，手动选择英式/美式和慢速。仅接受系统报告不需要网络的对应英语语音；无可用离线声音则提示，不尝试联网。
- 两篇独立创作的短阅读与选择题，及基于本地进度的固定规则学习建议，不调用 AI。旧版的动态 AI 精讲/陪练/个性化阅读生成、专用离线四音色、官方/商业完整词表没有在公开版打包。
- 学习进度、收藏和统计留在当前应用本地存储，词书内容经 SHA-256 隔离；自定义词表默认不保存，可主动选择记住一个词书（仅本机），冷启动自动恢复；可清除词书副本，原 TSV 及学习进度不受影响。JSON 备份和生词 CSV 由系统文件选择器保存到用户所选位置；无广泛存储权限、无互联网权限、关闭备份、禁止 WebView 导航与网络请求。

## 构建与测试

Windows PowerShell，Node.js 18+，JDK 17，Android SDK Platform 35、Build Tools（含 aapt2、d8.jar、zipalign、apksigner.jar）。这些工具需按其各自许可自行安装，仓库和 APK 均不分发 SDK/JDK 或任何签名私钥。

```powershell
node --test test.cjs
./android/build.ps1 -JdkRoot 'C:\Path\To\JDK17' -BuildToolsRoot 'C:\Path\To\Android\build-tools\35.0.0' -AndroidJar 'C:\Path\To\Android\platforms\android-35\android.jar' -OutputDirectory 'C:\Path\To\new-preview-build'
node android/test-bundle.cjs 'C:\Path\To\new-preview-build\assets\study.html'
```

输出目录必须不存在。脚本构建内联页面、编译 Java、生成 DEX、打包与对齐 APK，并创建独立临时测试签名（新密码仅在构建进程环境变量内），验证签名和权限。只分享 APK 或源码，绝不要分享输出目录内的签名文件、工具副本或其他构建中间件。每次测试签名全新生成，不保证字节级重复、也不能覆盖不同测试签名的安装；正式发布另行建立并安全保管自己的 release signing key。

如仅在本机浏览器调试同一网页界面：

```sh
node serve.cjs
```

打开 `http://127.0.0.1:8080`；服务只绑定本机并只提供五个静态文件。浏览器版可通过同样的文件导入功能使用自定义词表（每行 Tab 分隔：英文、中文释义、可选音标、可选例句）；浏览器发音只选择报告为本地服务的语音。

## License

本次新写代码、图形和示例数据采用 [MIT](LICENSE)，仅在授权方依法可授予的权利范围内。详见 [PROVENANCE](PROVENANCE.md)。无第三方字体、词典、教材、真题、录音、模型、库或考试机构品牌标识；不属于任何考试主办方、学校或培训机构，未获其授权、赞助或背书。用户导入的内容不受本项目许可覆盖。

Android 15 AOSP emulator: cold launch, flashcard rating and persistence, and opt-in save, cold-recovery, forget and re-import of 3,764 public vocabulary entries passed. Physical-device compatibility and audible speech remain unverified. See the QA report above.
