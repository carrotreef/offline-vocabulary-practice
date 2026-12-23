# 扩充词库：离线导入真正开放词汇

应用的内置示例不属于正式考试词表。以下两个公开项目是通用英语和学术英语学习资源，适合扩充词汇；并非任何考试机构的授权题库、教材或词表。

## 直接使用：推荐合并版

本仓库 `wordlists/cc-by-sa-4.0/` 中分开提供三个数据文件。它们不是 APK 的一部分，许可为 CC BY-SA 4.0，与 MIT 软件许可分开：

| 文件 | 数量 | 内容 |
|---|---:|---|
| `ngsl-1.2.tsv` | 2809 | 通用英语 |
| `nawl-1.2-defined.tsv` | 955 | 学术英语，官方名录与有效英文释义的交集 |
| `ngsl-nawl-combined.tsv` | 3764 | 两份合并去重，本次无重叠词头 |

1. 从仓库下载所需 **TSV 文件**（建议合并版），不要将网页 HTML、Excel 文件、许可说明或整个 ZIP 直接导入应用。
2. 置于手机可访问的本地目录，例如“下载”。
3. 打开 Android 版“离线词汇练习”，点击“导入自定义 TSV”，从系统文件选择器选择该 TSV。导入后会切到自定义词书。
4. 词卡第二列显示**简易英文定义**，不是中文翻译；即使当前 APK 的提示使用“中文释义”字样，也会原样显示英文内容。
5. 当前版只有一个自定义词书槽；切换到另一自定义 TSV 时原词书进度会留在应用本地。再次导入**同一份完全相同的词表**，可恢复对应词表的进度。更改词头、释义、顺序或字段内容会产生不同词表指纹，不能混用旧备份。需要跨设备时，请保存原 TSV 和同一词表的 JSON 进度备份。
6. v1.1.0+: after importing, optionally select the on-device remember button. The next launch restores the verified vocabulary and progress. One cached deck (at most 1 Mi UTF-16 code units, subject to local storage quota); forgetting the saved copy does not delete the original TSV or its progress. The default is not to remember a custom deck.

分发或分享这些数据时，请同时保留同目录的 [ATTRIBUTION.md](../wordlists/cc-by-sa-4.0/ATTRIBUTION.md) 与 [LICENSE.txt](../wordlists/cc-by-sa-4.0/LICENSE.txt)。不要将自己的进度/备份/私有词表上传公开仓库。

## 从原始开放文件自行转换

官方来源：

- [New General Service List 1.2（NGSL）](https://www.newgeneralservicelist.com/new-general-service-list) · [官方带英语定义 XLSX](https://www.newgeneralservicelist.com/s/NGSL_12_with_English_definitions.xlsx)
- [New Academic Word List 1.2（NAWL）](https://www.newgeneralservicelist.com/new-academic-word-list) · [官方带英语定义 CSV](https://www.newgeneralservicelist.com/s/NAWL_12_with_en_definitions.csv) · [官方字母序名录](https://www.newgeneralservicelist.com/s/NAWL_12_alphabetized_description.txt)

官网下载三个源文件到本地工作目录。本仓库只提供转换后的必要列，不分发原始 XLSX、CSV、工作簿元数据或未选择的词典字段。

Python 3.10+，仅标准库、不联网、无需安装依赖。下面命令从仓库根目录执行，将括号中的文件名换成自己的本地文件路径。程序拒绝覆盖已有输出文件、拒绝宏/外部工作簿/公式，不打开 Excel。

```bash
python tools/convert_wordlist.py convert NGSL_12_with_English_definitions.xlsx --word-column Word --meaning-column Definitons -o ngsl-1.2.tsv
python tools/convert_wordlist.py convert NAWL_12_with_en_definitions.csv --word-column Meanings --meaning-column "English Definition" --allowlist NAWL_12_alphabetized_description.txt --allowlist-start-line 7 --skip-empty -o nawl-1.2-defined.tsv
python tools/convert_wordlist.py merge ngsl-1.2.tsv nawl-1.2-defined.tsv -o ngsl-nawl-combined.tsv
```

XLSX 中列名 `Definitons` 是原文件的拼写而非本工具拼写错误。`Meanings` 是 NAWL 原文件的单词列。若官网以后更新文件格式，请重新检查列名、许可和名录计数，不能盲目套用第 7 行参数。

## 导入自己的中英文词表

应用支持 UTF-8 无表头 TSV：每行 2–4 列，依次为英文词、释义、可选音标、可选例句。列之间使用 Tab；例如（以实际 Tab 分隔）：

```text
portable	便携的
observe	to watch or notice
```

可以直接导入格式正确的 TSV，或转换自行整理且有权限使用的 CSV/XLSX。假设文件的列名是 `Word`、`Chinese`：

```bash
python tools/convert_wordlist.py convert my_words.csv --word-column Word --meaning-column Chinese -o my_words.tsv
```

任选 `--phonetic-column` 和 `--example-column` 保留用户有权使用的字段。无表头的 CSV/TSV 可传 `--no-header --word-column 1 --meaning-column 2`；XLSX 多个工作表可指定 `--sheet`。工具仅转换内容，不翻译，不判断版权归属，不拉取网络数据。若自行翻译或修改 CC BY-SA 词库并公开分享衍生数据，继续保留原署名与同许可。不要把没有再分发许可的词典或商业教材内容贡献到本仓库。

工具会清理字段两端及单元格内换行/Tab，按应用同样的词头归一规则合并重复定义（保留首次顺序）；不静默截断字段。输出限 1–30000 个唯一词头、每字段不超过 2000 UTF-16 代码单元、总文件不超过 10 MiB。缺少单词或释义默认报错，明确 `--skip-empty` 才跳过。

## 验证与许可

```bash
python -B -m unittest discover -s tools -p test_convert_wordlist.py -v
```

三个预制 TSV 已用实际 Android 网页核心 `core.js` 的 `parseTSV`、词表指纹和备份往返验证，输出数量分别为 2809、955、3764。NAWL 官网名录声称 957 词：原定义表 959 数据行，按官方名录核对后排除额外词头及无定义项，保留 955 个有英语定义的有效词头；未强行填补缺失释义。

软件和转换工具继续使用 MIT；词库数据目录及其衍生数据为 [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/)。上游许可不构成维权或商标授权的绝对保证，且不许可第三方品牌、无授权教材、真题、录音或其他数据。
