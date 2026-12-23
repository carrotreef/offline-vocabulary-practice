# Android preview 1.1.0: local vocabulary recovery QA

Official Android Emulator 37.3.10, Android 15/API 35 AOSP x86_64. Airplane mode enabled; Wi-Fi and mobile data disabled.

- Install new preview, cold launch: pass.
- Import combined public CC BY-SA vocabulary via system picker: 3,764 entries; not remembered by default.
- Select remember on device, reveal an entry, rate known: 3,763 untested and 1 known.
- Force-stop and cold launch: 3,764 entries and the one known entry restored.
- Confirm forget: next cold launch shows the sample deck, and original TSV remains in Downloads.
- Re-import the same TSV: one known entry and daily count restored; remember button available.
- Nine Node tests, bundled JavaScript integration test, APK signing/alignment and no requested permissions: pass. Node tests also cover malformed cache fingerprint, quota failure and canceled replacement.
- No fatal AndroidRuntime exception observed. Physical-device compatibility, audible speech and native backup/restore file round-trip are not verified.

User-imported content remains local. Only the explicit remember action stores a validated copy (one deck, at most 1 Mi UTF-16 code units, subject to storage quota). A content fingerprint prevents silently restoring the wrong deck. Forget removes the logical cache, not the source file or study progress. Browser/OS data removal is not forensic erasure. Backup progress and keep the original file before uninstalling a differently signed preview.

APK SHA-256: `af73c267128b66827d23181fbe69e8f6c8f4a61d576a2678e73af70b7c5c4d8e`
