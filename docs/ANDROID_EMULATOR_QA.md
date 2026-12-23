# Android Emulator QA: preview 1.0.1

Tested with the official Android Emulator 37.3.10, Android 15 (API 35) AOSP x86_64 and hardware acceleration on Windows. Airplane mode was enabled; Wi-Fi and mobile data were disabled. No personal accounts or private vocabulary were used.

| Check | Observed result |
| --- | --- |
| Install and cold launch | Pass; practice interface visible |
| Reveal a sample flashcard and rate it | Pass; recognized count and daily count increased from 0 to 1 |
| Stop and cold-relaunch app | Pass; sample-deck learning count persisted |
| Android system file picker, import public NGSL/NAWL TSV | Pass; custom deck displayed 3,764 entries |
| Re-import same custom deck after restart | Pass; custom deck displayed 3,764 entries again |
| AndroidRuntime log | No fatal exception during the tested flow |
| APK alignment, signing and permissions | Pass; no requested permissions |

The preceding 1.0.0 preview instead showed `net::ERR_HTTP_RESPONSE_CODE_FAILURE` on launch: the network-denying WebView interceptor rejected the bootstrap page. The fix serves exactly one APK-contained HTML document at a synthetic HTTPS main-frame GET URL and denies other requests. File/content access, mixed content and network access remain blocked. No external requests are needed.

Reproduce by creating an API 35 AOSP emulator in Android Studio, booting it, installing the APK, enabling airplane mode, and opening the app. Reveal/rate a sample word, restart the app, then import the combined TSV from Downloads with the system picker. Custom word lists intentionally require re-import after restart; progress is keyed to deck content. Build instructions and the packaged JavaScript test are in the main README.

Physical devices, audible speech, and native backup/restore file round-trips were not covered by this emulator run. The preview uses a disposable signing key and is not a store release.

APK SHA-256: `3cf43e020c06c204ad6e3eed4418b74195e8b34c3774928185ffaa6ef9ee5287`
