# Provenance and release scope

This is a newly implemented public Android preview based on the earlier vocabulary app's functional requirements. It preserves the workflow, not a byte-for-byte native source release. No original private project source file, build output, word list, voice recording or prior Git metadata is included. The source, CSS, wording, learning examples, native bridge and vector icon were written afresh with AI assistance for the owner. AI-generated output may resemble other output; this is not a worldwide guarantee of copyrightability, uniqueness or non-infringement.

| Files | Provenance / license |
|---|---|
| index.html, style.css, core.js, app.js | Newly written public implementation; MIT to the extent the licensors hold the rights. |
| samples.js | 96 self-authored example entries; no imported dictionary, official wordlist, textbook, exam material or recording; MIT to the extent applicable. |
| android/MainActivity.java, android/AndroidManifest.xml | New local WebView shell and Android configuration, using public Android framework APIs; MIT. |
| android/res/drawable/study_icon.xml, android/res/xml/no_backup.xml | New geometric vector icon and backup configuration; MIT. |
| android/build.ps1, android/bundle.cjs, android/test-bundle.cjs, serve.cjs, test.cjs | New build/test/local server scripts; MIT. Standard Android and Node APIs are used without redistributing their implementation. |
| .gitignore, README.md, PROVENANCE.md | New configuration and documentation; MIT. |
| LICENSE | Standard MIT license text; grants only rights lawfully held by the licensors. |

The original dictionary dataset's downstream permissive license could not establish that every underlying commercial publisher's translation, exam text and audio was licensed for redistribution. The entire previous word list, all original speech files/models and native binaries are excluded. No exam branding, external package dependencies, fonts, libraries or licensed SDK binaries are included. Optional native pronunciation uses device TTS voices reported as local and requires a user action. The icon is newly drawn vector geometry, not a reused logo.

The build toolchain (JDK, Android platform/build tools, Node) must be obtained separately under its own terms; this project does not redistribute or relicense it. Build time creates a fresh generic preview certificate and key for local testing; the private key and intermediate files must not be shared. The public APK includes only compiled application code, its inline HTML, Android resources and cryptographic public signature data.

The app has no Internet, microphone, contacts, broad storage, location or account access permissions. Local progress and user-imported vocabulary are personal data; import/export goes through a user-directed system file chooser and no data is sent to any network service. User-supplied materials retain their own rights and are not covered by the MIT grant.

## Optional open wordlists (separate distribution)

The folder `wordlists/cc-by-sa-4.0/` and `downloads/open-english-wordlists-cc-by-sa-4.0.zip` contain converted NGSL 1.2/NAWL 1.2 data, not application assets. These data files and adaptations are separately licensed CC BY-SA 4.0, not MIT. See their attribution and license files for creators, source versions, modifications and checksums. The APK and built-in 96 examples remain unchanged; the original private vocabulary, source XLSX and CSV and workbook metadata are not redistributed. The optional conversion script and guide are MIT.
