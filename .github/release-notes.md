## Installing

| Platform                              | File                   |
| ------------------------------------- | ---------------------- |
| macOS 14.4+ (Apple Silicon and Intel) | `.dmg`                 |
| Linux x86_64                          | `.AppImage` or `.deb`  |
| Windows x86_64                        | `-setup.exe` or `.msi` |

**macOS:** the app is not notarized, so macOS blocks it on first launch. Drag it to Applications, then run:

```bash
xattr -dr com.apple.quarantine "/Applications/Mermaid Desktop.app"
```

**Windows:** the installers are unsigned. If SmartScreen appears, choose **More info → Run anyway**.

The Linux and Windows builds are community-tested. Please open an issue if something does not work.
