import tempfile
import unittest
from pathlib import Path
import zipfile
import convert_wordlist as c

class TestConverter(unittest.TestCase):
    def setUp(self):
        self.temp=tempfile.TemporaryDirectory()
        self.d=Path(self.temp.name)
    def tearDown(self):
        self.temp.cleanup()
    def write(self,name,text):
        p=self.d/name
        p.write_text(text,encoding="utf-8")
        return p
    def conv(self,p,**kw):
        opts=dict(word_column="Word",meaning_column="Definition",phonetic_column=None,example_column=None)
        opts.update(kw);return c.conversion(p,**opts)
    def test_csv_embedded_newline_and_duplicate(self):
        p=self.write("test.csv",'Word,Definition\nExample,"a phrase\non another line"\nexample,another meaning\n')
        rows,stats=self.conv(p)
        self.assertEqual(rows,[["Example","a phrase on another line | another meaning","",""]])
        self.assertEqual(stats["duplicates_merged"],1)
    def test_selection_and_allowlist(self):
        p=self.write("test.csv","Word,Definition,Extra\none,一个,ignore\nanother,another meaning,ignore\nmissing,,ignore\n")
        allowed=self.write("allowed.txt","caption\none\nmissing\n")
        rows,stats=self.conv(p,allow_path=allowed,allow_start=2,skip_empty=True)
        self.assertEqual(rows,[["one","一个","",""]])
        self.assertEqual(stats["excluded_by_allowlist"],1)
        self.assertEqual(stats["allowlist_without_usable_rows"],1)
    def test_reject_control_and_utf16_limit(self):
        for bad in ("some\x00thing","🙂"*1001):
            p=self.write("bad.csv","Word,Definition\nw,"+bad)
            with self.assertRaises(ValueError):self.conv(p)
    def test_merge_and_no_overwrite(self):
        a=self.write("a.tsv","word\tmeaning\n")
        b=self.write("b.tsv","WORD\tother meaning\nsecond\t释义\n")
        rows,stats=c.merge([a,b]);self.assertEqual(len(rows),2)
        self.assertEqual(rows[0][1],"meaning | other meaning")
        out=self.d/"out.tsv";c.write_rows(out,rows,stats)
        with self.assertRaises(FileExistsError):c.write_rows(out,rows,stats)
    def make_xlsx(self,formula=False,macro=False):
        f=self.d/"t.xlsx"
        wb='<workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><sheets><sheet name="Sheet1" sheetId="1" r:id="rId1"/></sheets></workbook>'
        rel='<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Target="worksheets/sheet1.xml"/></Relationships>'
        sheet='<worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><sheetData><row><c r="A1" t="inlineStr"><is><t>Word</t></is></c><c r="B1" t="inlineStr"><is><t>Definition</t></is></c></row><row><c r="A2" t="inlineStr"><is><t>word</t></is></c><c r="B2" t="inlineStr"><is><t>meaning</t></is>'+('<f>1+1</f>' if formula else '')+'</c></row></sheetData></worksheet>'
        with zipfile.ZipFile(f,"w") as z:
            z.writestr("xl/workbook.xml",wb);z.writestr("xl/_rels/workbook.xml.rels",rel);z.writestr("xl/worksheets/sheet1.xml",sheet)
            if macro:z.writestr("xl/vbaProject.bin",b"never execute")
        return f
    def test_xlsx_and_macro_formula_refusal(self):
        p=self.make_xlsx();rows,_=self.conv(p);self.assertEqual(rows,[["word","meaning","",""]])
        with self.assertRaises(ValueError):self.conv(self.make_xlsx(formula=True))
        with self.assertRaises(ValueError):self.conv(self.make_xlsx(macro=True))

if __name__=="__main__":unittest.main()
