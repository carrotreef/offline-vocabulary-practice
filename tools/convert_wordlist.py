#!/usr/bin/env python3
"""Convert local UTF-8 CSV/TSV or ordinary XLSX to the app's headerless TSV.

No network, spreadsheet engine, formulas or macros. Only user-selected columns.
This utility does not grant permission to redistribute input or derived data.
"""
from __future__ import annotations
import argparse
import csv
import io
import json
import posixpath
import re
import sys
import xml.etree.ElementTree as ET
import zipfile
from pathlib import Path

MAX_FILE=10*1024*1024
MAX_ROWS=30000
MAX_FIELD=2000
MAX_XML=32*1024*1024
MAX_ZIP_TOTAL=64*1024*1024
N={"s":"http://schemas.openxmlformats.org/spreadsheetml/2006/main"}
R_ID="{http://schemas.openxmlformats.org/officeDocument/2006/relationships}id"

def read_text(path):
    if path.stat().st_size>MAX_FILE:
        raise ValueError("Input exceeds 10 MiB.")
    return path.read_text(encoding="utf-8-sig")

def clean(value):
    if not isinstance(value,str):
        raise ValueError("Expected text field.")
    # Convert spreadsheet line breaks and embedded delimiters to spaces.
    value=re.sub(r"[\r\n\t]+"," ",value).strip()
    if re.search(r"[\x00-\x1f\x7f]",value):
        raise ValueError("Control character in selected field.")
    if len(value.encode("utf-16-le"))//2>MAX_FIELD:
        raise ValueError("Field exceeds 2000 UTF-16 units.")
    return value

def key(word):
    return re.sub(r"\s+"," ",word.strip().lower().replace("\u2019","'"))

def xml_from(z,name):
    info=z.getinfo(name)
    if info.file_size>MAX_XML or info.flag_bits&1:
        raise ValueError("Unsafe or encrypted XML member.")
    b=z.read(info).decode('utf-8-sig')
    if re.search(r"<!\s*(?:DOCTYPE|ENTITY)",b,re.I) or "\x00" in b:
        raise ValueError("XML DTD/entities are not accepted.")
    return ET.fromstring(b)

def col_index(ref):
    match=re.fullmatch(r"([A-Z]{1,3})[1-9]\d*",ref or "")
    if not match:
        raise ValueError("Invalid XLSX cell reference.")
    n=0
    for c in match.group(1):
        n=n*26+ord(c)-64
    if n>16384:
        raise ValueError("Column index too large.")
    return n-1

def xlsx_rows(path,sheet=None):
    if path.stat().st_size>MAX_FILE:
        raise ValueError("Workbook exceeds 10 MiB.")
    with zipfile.ZipFile(path) as z:
        infos=z.infolist()
        names=[x.filename for x in infos]
        if len(names)!=len(set(names)) or sum(x.file_size for x in infos)>MAX_ZIP_TOTAL:
            raise ValueError("Duplicate or oversized XLSX archive.")
        if any(x.startswith("/") or ".." in x.split("/") or "\\" in x for x in names):
            raise ValueError("Unsafe archive member name.")
        if any(re.search(r"vbaProject|macroSheet|externalLinks|activeX|embeddings",x,re.I) for x in names):
            raise ValueError("Macro/external/embedded workbook content is not accepted. Export CSV values instead.")
        wb=xml_from(z,"xl/workbook.xml")
        sheets=wb.findall("s:sheets/s:sheet",N)
        if sheet is not None:
            selected=[s for s in sheets if s.get("name")==sheet]
        elif len(sheets)==1:
            selected=sheets
        else:
            raise ValueError("Multiple worksheets; use --sheet with its exact name.")
        if len(selected)!=1:
            raise ValueError("No unique matching worksheet.")
        rid=selected[0].get(R_ID)
        rels=xml_from(z,"xl/_rels/workbook.xml.rels")
        rel=next((item for item in rels if item.get("Id")==rid),None)
        if rel is None or rel.get("TargetMode")=="External":
            raise ValueError("External or missing worksheet relationship.")
        target=rel.get("Target")or""
        if "\\" in target:
            raise ValueError("Invalid worksheet target.")
        target=posixpath.normpath(posixpath.join("xl",target)) if not target.startswith("/") else posixpath.normpath(target).lstrip("/")
        if not re.fullmatch(r"xl/worksheets/[^/]+\.xml",target):
            raise ValueError("Unsafe worksheet target.")
        strings=[]
        if "xl/sharedStrings.xml" in names:
            root=xml_from(z,"xl/sharedStrings.xml")
            strings=["".join(t.text or "" for t in s.findall(".//s:t",N)) for s in root.findall("s:si",N)]
        root=xml_from(z,target)
        for row in root.findall(".//s:sheetData/s:row",N):
            values={}
            for c in row.findall("s:c",N):
                i=col_index(c.get("r"))
                if i in values:
                    raise ValueError("Duplicate cell in XLSX row.")
                if c.find("s:f",N) is not None:
                    raise ValueError("Formula cell found. Export CSV values instead.")
                typ=c.get("t","n")
                v=c.findtext("s:v",default="",namespaces=N)
                if typ=="s" and v:
                    if not v.isdigit() or int(v)>=len(strings):
                        raise ValueError("Invalid shared string reference.")
                    v=strings[int(v)]
                elif typ=="inlineStr":
                    v="".join(t.text or "" for t in c.findall(".//s:t",N))
                elif typ not in ("n","s","str","inlineStr"):
                    raise ValueError("Unsupported spreadsheet cell type.")
                values[i]=v
            yield [values.get(i,"") for i in range(max(values,default=-1)+1)]

def source_rows(path,sheet=None):
    suffix=path.suffix.lower()
    if suffix==".xlsx":
        yield from xlsx_rows(path,sheet)
    elif suffix in (".csv",".tsv",".txt"):
        if sheet:
            raise ValueError("--sheet is only for XLSX.")
        yield from csv.reader(io.StringIO(read_text(path)),delimiter="," if suffix==".csv" else "\t",strict=True)
    else:
        raise ValueError("Use UTF-8 CSV/TSV or ordinary .xlsx (not .xlsm).")

def header_key(s):
    return re.sub(r"[\s_-]+"," ",s.strip().lower())

def choose(header,opt,aliases,required):
    if opt is not None:
        if opt.isdecimal():
            n=int(opt)-1
            if n>=0 and (not header or n<len(header)):
                return n
        else:
            hits=[i for i,h in enumerate(header) if header_key(h)==header_key(opt)]
            if len(hits)==1:
                return hits[0]
        raise ValueError("Requested column not found or ambiguous.")
    hits=[i for i,h in enumerate(header) if header_key(h) in aliases]
    if len(hits)==1:
        return hits[0]
    if required:
        raise ValueError("Specify the required column explicitly: --word-column or --meaning-column.")
    return None

def allowlist(path,start_line):
    if not path:
        return None
    if start_line<1:
        raise ValueError("Allowlist start line must be positive.")
    lines=read_text(path).splitlines()[start_line-1:]
    entries=[key(clean(s)) for s in lines if s.strip()]
    if len(entries)!=len(set(entries)) or not entries:
        raise ValueError("Allowlist is empty or contains duplicate normalized headwords.")
    return set(entries)

def add(rows,row,stats):
    w,d,p,e=row
    if not w or not d:
        raise ValueError("Empty word or meaning.")
    k=key(w)
    if k not in rows:
        if len(rows)>=MAX_ROWS:
            raise ValueError("More than 30000 unique words.")
        rows[k]=([w],[d],[p] if p else [],[e] if e else [])
    else:
        stats["duplicates_merged"]+=1
        old=rows[k]
        for col,val in zip(old[1:],(d,p,e)):
            if val and val not in col:
                col.append(val)
        for col in old[1:]:
            clean(" | ".join(col))  # fail rather than truncate

def result_rows(rows):
    for _,cols in rows.items():
        yield [cols[0][0],*[" | ".join(c) for c in cols[1:]]]

def conversion(input_path,word_column,meaning_column,phonetic_column,example_column,no_header=False,skip_empty=False,sheet=None,allow_path=None,allow_start=1):
    source=iter(source_rows(input_path,sheet))
    header=[] if no_header else next((r for r in source if any(x.strip() for x in r)),[])
    if not no_header and not header:
        raise ValueError("Missing header row.")
    w=choose(header,word_column or ("1" if no_header else None),
        {"word","headword","lemma","term","单词","英文"},True)
    m=choose(header,meaning_column or ("2" if no_header else None),
        {"definition","definitions","definitons","english definition","meaning","释义","中文"},True)
    p=choose(header,phonetic_column,set(),False)
    e=choose(header,example_column,set(),False)
    cols=[c for c in (w,m,p,e) if c is not None]
    if len(set(cols))!=len(cols):
        raise ValueError("Selected columns must be distinct.")
    allowed=allowlist(allow_path,allow_start)
    stats={"input_rows":0,"blank_rows":0,"excluded_by_allowlist":0,"empty_skipped":0,"duplicates_merged":0}
    rows={}
    for i,row in enumerate(source,1 if no_header else 2):
        if not any(x.strip() for x in row):
            stats["blank_rows"]+=1
            continue
        stats["input_rows"]+=1
        if stats["input_rows"]>200000:
            raise ValueError("Too many source rows.")
        def get(c):
            return clean(row[c]) if c is not None and c<len(row) else ""
        word=get(w); meaning=get(m)
        if allowed is not None and key(word) not in allowed:
            stats["excluded_by_allowlist"]+=1
            continue
        if not word or not meaning:
            if skip_empty:
                stats["empty_skipped"]+=1
                continue
            raise ValueError(f"Missing word/meaning near source row {i}; use --skip-empty only deliberately.")
        add(rows,[word,meaning,get(p),get(e)],stats)
    if allowed is not None:
        stats["allowlist_entries"]=len(allowed)
        stats["allowlist_without_usable_rows"]=len(allowed-set(rows))
    return list(result_rows(rows)),stats

def merge(inputs):
    rows={}
    stats={"input_rows":0,"duplicates_merged":0,"blank_rows":0}
    for path in inputs:
        for line in read_text(path).splitlines():
            if not line.strip():
                stats["blank_rows"]+=1
                continue
            a=line.split("\t")
            if len(a)<2 or len(a)>4:
                raise ValueError("Merge input must be app-format headerless TSV.")
            stats["input_rows"]+=1
            a=[clean(v) for v in a]+[""]*(4-len(a))
            add(rows,a,stats)
    return list(result_rows(rows)),stats

def write_rows(path,rows,stats):
    if not rows or len(rows)>MAX_ROWS:
        raise ValueError("Output must contain 1..30000 words.")
    width=4 if any(r[2] or r[3] for r in rows) else 2
    raw=("".join("\t".join(r[:width])+"\n" for r in rows)).encode("utf-8")
    if len(raw)>MAX_FILE:
        raise ValueError("Output exceeds app's 10 MiB import limit.")
    with path.open("xb") as f:
        f.write(raw)
    stats.update({"output_rows":len(rows),"output_bytes":len(raw),"columns":width})
    return stats

def main():
    ap=argparse.ArgumentParser(description=__doc__)
    sub=ap.add_subparsers(dest="command",required=True)
    c=sub.add_parser("convert")
    c.add_argument("input",type=Path)
    c.add_argument("-o","--output",required=True,type=Path)
    c.add_argument("--word-column")
    c.add_argument("--meaning-column")
    c.add_argument("--phonetic-column")
    c.add_argument("--example-column")
    c.add_argument("--sheet")
    c.add_argument("--no-header",action="store_true")
    c.add_argument("--skip-empty",action="store_true")
    c.add_argument("--allowlist",type=Path)
    c.add_argument("--allowlist-start-line",type=int,default=1)
    m=sub.add_parser("merge")
    m.add_argument("inputs",nargs="+",type=Path)
    m.add_argument("-o","--output",required=True,type=Path)
    args=ap.parse_args()
    try:
        if args.command=="convert":
            rows,stats=conversion(args.input,args.word_column,args.meaning_column,args.phonetic_column,args.example_column,args.no_header,args.skip_empty,args.sheet,args.allowlist,args.allowlist_start_line)
        else:
            rows,stats=merge(args.inputs)
        print(json.dumps(write_rows(args.output,rows,stats),sort_keys=True))
    except FileExistsError:
        print("Conversion refused: output already exists.",file=sys.stderr)
        return 2
    except (ValueError,UnicodeError,csv.Error,zipfile.BadZipFile,ET.ParseError,KeyError) as err:
        # Never show selected data values or source document metadata.
        if isinstance(err,ValueError) and not isinstance(err,UnicodeError):
            print("Conversion refused: "+str(err),file=sys.stderr)
        else:
            print("Conversion refused: malformed or unsupported input.",file=sys.stderr)
        return 2
    except OSError:
        print("Conversion refused: unable to read or write the selected local file.",file=sys.stderr)
        return 2
    return 0

if __name__=="__main__":
    raise SystemExit(main())
