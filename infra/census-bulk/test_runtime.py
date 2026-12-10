"""Offline tests. No network or AWS credentials required."""
import gzip
import io
import json
import os
from pathlib import Path
import tempfile
import unittest
import zipfile
import re
from unittest.mock import patch

import enqueue
import runtime as api

DAT = b"""GEO_ID|B19013_M001|B19013_E001
0400000US01|60|3000
1400000US01001000100|200|42000
1400000US01001000200|*****|-666666666
1400000US01003000100|500|15000
1400000US54039000100|140|-45
1400000US540390001000|1|100
1500000US540390001000|1|100
"""
class Source(io.BytesIO):
    def geturl(self): return api.source("B19013")
    @property
    def headers(self): return {"Content-Length":str(len(self.getvalue()))}

class Bucket:
    class exceptions:
        class NoSuchKey(Exception): pass
    def __init__(self):
        self.objects={"manifest/tables.json":json.dumps([
            {"id":"B19013","title":"Household income","variables":[{"id":"B19013_001E","label":"Median"}]},
            {"id":"B01001"},{"id":"B992510"}]).encode()}
    def put_object(self,Key,Body,**kwargs):
        self.objects[Key]=Body.read() if hasattr(Body,"read") else Body
    def get_object(self,Key,**kwargs):
        if Key not in self.objects: raise self.exceptions.NoSuchKey()
        return {"Body":io.BytesIO(self.objects[Key])}
    def get_paginator(self,name):
        assert name=="list_objects_v2"
        return self
    def paginate(self,Prefix,**kwargs):
        return [{"Contents":[{"Key":key}]} for key in self.objects if key.startswith(Prefix)]

def archive_fixture(path=None, corrupt=False):
    payload=io.BytesIO()
    with zipfile.ZipFile(payload,"w",compression=zipfile.ZIP_STORED) as archive:
        archive.writestr(path or api.ZIP_DIRECTORY+"acsdt5y2024-b19013.dat",DAT)
    data=payload.getvalue()
    return data.replace(b"42000",b"42001") if corrupt else data

class RangeServer:
    def __init__(self,data,*,status=206,url=api.ARCHIVE,bad_range=False,changed=False):
        self.data=data; self.status=status; self.url=url
        self.bad_range=bad_range; self.changed=changed; self.calls=0
    def open(self,req,timeout):
        if req.full_url!=api.ARCHIVE: raise AssertionError("ZIP repair may only read the official archive")
        self.calls+=1
        req_range=req.get_header("Range")
        start,end=map(int,re.fullmatch(r"bytes=([0-9]+)-([0-9]+)",req_range).groups())
        response=io.BytesIO(self.data[start:end+1]); response.status=self.status
        response.geturl=lambda:self.url
        response.headers={"Content-Range":f"bytes {start+int(self.bad_range)}-{end}/{len(self.data)}",
                          "ETag":"v2" if self.changed and self.calls>1 else "v1"}
        return response

class Bulk(unittest.TestCase):
    def setUp(self):
        self.mock=Bucket(); api.manifest.cache_clear()
        self.enterContext(patch.object(api,"s3",return_value=self.mock))
        self.enterContext(patch.dict(os.environ,{"BUCKET_NAME":"test"}))
        self.context=type("Context",(),{"get_remaining_time_in_millis":lambda self:500000})()
    def request(self,path,method="GET",**kw):
        raw=api.read({"requestContext":{"http":{"method":method}},"rawPath":path,"queryStringParameters":kw},None)
        return raw["statusCode"],json.loads(raw["body"])
    def import_table(self):
        with patch("runtime.urllib.request.urlopen",return_value=Source(DAT)) as fetch:
            event={"Records":[{"body":json.dumps({"table":"B19013"})}]}
            api.work(event,self.context); api.work(event,self.context)
            self.assertEqual(fetch.call_count,1)
    def test_import_partitions_tracts_and_remaps_columns(self):
        self.import_table()
        status,out=self.request("/status",table="B19013")
        self.assertEqual(status,200)
        self.assertEqual(out["states"],{"01":3,"54":1})
        self.assertEqual(out["variables"],[{"estimate":"B19013_001E","moe":"B19013_001M","label":"Median"}])
        self.assertEqual(out["sourceBytes"],len(DAT))
        raw=gzip.decompress(self.mock.objects["data/B19013/01.csv.gz"]).decode()
        self.assertTrue(raw.startswith("GEOID,B19013_001E,B19013_001M\n01001000100,42000,200"))
        self.assertIn("-666666666,*****",raw)
        code,data=self.request("/values",table="B19013",variable="B19013_001E",state="01",county="001")
        self.assertEqual(code,200)
        self.assertEqual(data["rows"],[{"geoid":"01001000100","value":42000,"moe":200},
                                       {"geoid":"01001000200","value":None,"moe":None}])
        _,data=self.request("/values",table="B19013",variable="B19013_001E",state="54",county="039")
        self.assertEqual(data["rows"][0]["value"],-45)
        self.assertEqual(self.request("/status")[1]["completed"],1)
    def test_pending_failed_and_no_tract_tables_are_distinct(self):
        self.assertEqual(self.request("/values",table="B19013")[0],409)
        with patch("runtime.urllib.request.urlopen",return_value=Source(b"<html>error")):
            with self.assertRaises(ValueError): api.collect("B19013",{},self.context)
        self.assertEqual(self.request("/status",table="B19013")[1]["status"],"failed")
        self.assertEqual(self.request("/status")[1]["failed"],1)
        self.assertNotIn("complete/B19013.json",self.mock.objects)
        with patch("runtime.urllib.request.urlopen",return_value=Source(b"GEO_ID|B19013_E001|B19013_M001\n0400000US01|1|2\n")):
            api.collect("B19013",{},self.context)
        self.assertEqual(self.request("/status",table="B19013")[1]["rows"],0)
        self.assertEqual(self.request("/status")[1]["failed"],0)
    def test_estimate_only_administrative_tables_keep_tracts_and_expose_null_moes(self):
        sample=Source(b"GEO_ID|B992510_E001|B992510_E002|B992510_E003\n1400000US54039000100|16|15|1\n")
        with patch.object(sample,"geturl",return_value=api.source("B992510")),patch("runtime.urllib.request.urlopen",return_value=sample):
            api.collect("B992510",{},self.context)
        self.assertIsNone(self.request("/status",table="B992510")[1]["variables"][0]["moe"])
        code,data=self.request("/values",table="B992510",variable="B992510_003E",state="54",county="039")
        self.assertEqual(code,200)
        self.assertEqual(data["rows"],[{"geoid":"54039000100","value":1,"moe":None}])
    def test_header_only_and_mixed_annotation_fields_do_not_shift_the_values(self):
        header=b"GEO_ID|B19013_E001|B19013_EA001|B19013_M001|B19013_MA001|B19013_E002\n"
        with tempfile.TemporaryDirectory() as folder:
            codes,states,_=api.partition(Source(header),"B19013",folder)
            self.assertEqual(codes,["B19013_001E","B19013_001M","B19013_002E"])
            self.assertEqual(states,{})
            api.partition(Source(header+b"1400000US54039000100|14200||205||-32\n"),"B19013",folder)
            with gzip.open(Path(folder)/"54.csv.gz","rt") as fp:
                self.assertEqual(fp.read(),"GEOID,B19013_001E,B19013_001M,B19013_002E\n54039000100,14200,205,-32\n")
    def test_the_six_special_acs_codes_are_never_treated_as_ordinary_observations(self):
        for code in [-999999999,-888888888,-666666666,-555555555,-333333333,-222222222]:
            self.assertIsNone(api.number(str(code)+".00"))
        for code in ["-1040000000","0","-0.75","658"]:
            self.assertEqual(api.number(code),float(code))
    def test_manifest_over_five_mib_stays_in_s3_and_status_returns_only_a_page(self):
        obj=self.mock.objects
        obj["manifest/tables.json"]=obj["manifest/tables.json"]+b" "*(6*1024*1024)
        code,data=self.request("/status")
        self.assertEqual(code,200)
        self.assertEqual(data["total"],3)
        self.assertLess(len(json.dumps(data)),2048)
    def test_reject_untrusted_jobs_requests_traversal_and_non_get(self):
        with patch("runtime.urllib.request.urlopen") as fetch:
            for body in [{"table":"C99999"},{"table":"B19013","url":"https://example.org"},{"table":"../other"}]:
                with self.assertRaises(ValueError): api.work({"Records":[{"body":json.dumps(body)}]},self.context)
            fetch.assert_not_called()
        self.assertEqual(self.request("/status",method="POST")[0],405)
        self.assertEqual(self.request("/status",table="../manifest")[0],400)
        self.import_table()
        self.assertEqual(self.request("/values",table="B19013",variable="B01001_001E",state="01",county="001")[0],400)
        self.assertEqual(self.request("/values",table="B19013",variable="B19013_001E",state="01",county="..")[0],400)
    def test_duplicate_and_incomplete_rows_fail_without_a_completion_marker(self):
        for suffix in [b"1400000US01001000100|2|2\n",b"1400000US01001000500|1\n"]:
            with tempfile.TemporaryDirectory() as folder, self.assertRaises(ValueError):
                api.partition(Source(DAT+suffix),"B19013",folder)
    def test_producer_validates_all_ids_limits_and_core_deduplication(self):
        p=enqueue.Links()
        p.feed('<a href="acsdt5y2024-b992510.dat">x</a><a href="acsdt5y2024-c01001apr.dat">x</a><a href="https://other.invalid/acsdt5y2024-b00002.dat">x</a>')
        self.assertEqual(p.ids,{"B992510","C01001APR"})
        self.assertEqual(len(enqueue.normalize(list(p.ids),p.ids)),2)
        for bad in [["B992510"],["B992510","B992510"],["C01001APR","OTHER"]]:
            with self.assertRaises(ValueError): enqueue.normalize(bad,p.ids)
        self.assertEqual(enqueue.select(p.ids,{"B992510"},None,2),["C01001APR"])
        with self.assertRaises(ValueError): enqueue.select(p.ids,set(),None,1199)
        with self.assertRaises(ValueError): enqueue.select(p.ids,set(),["B12345"],2)

    def test_operator_zip_repair_is_private_uses_only_the_zip_and_skips_later_jobs(self):
        server=RangeServer(archive_fixture())
        with patch("runtime.urllib.request.build_opener",return_value=server),patch("runtime.urllib.request.urlopen") as direct:
            result=api.work({"repairFromArchive":"B19013"},self.context)
            self.assertEqual(result["source"],api.ARCHIVE)
            self.assertEqual(result["rows"],4)
            self.assertEqual(result["archiveCrc32"],f"{zipfile.crc32(DAT):08x}")
            calls=server.calls
            self.assertTrue(api.work({"repairFromArchive":"B19013"},self.context)["skipped"])
            api.work({"Records":[{"body":json.dumps({"table":"B19013"})}]},self.context)
            self.assertEqual(server.calls,calls)
            self.assertEqual(self.request("/values",table="B19013",state="01",county="001",variable="B19013_001E")[1]["rows"][0]["value"],42000)
            direct.assert_not_called()
            with self.assertRaises(ValueError): api.work({"repairFromArchive":"B19099"},self.context)
            with self.assertRaises(ValueError): api.work({"Records":[{"body":json.dumps({"repairFromArchive":"B19013"})}]},self.context)
    def test_zip_repair_fails_closed_before_publishing_on_error(self):
        valid=archive_fixture()
        for server in [RangeServer(archive_fixture(corrupt=True)),RangeServer(archive_fixture("../acsdt5y2024-b19013.dat")),
                       RangeServer(valid,url="https://other.invalid/5YRData.zip"),RangeServer(valid,status=200),
                       RangeServer(valid,bad_range=True),RangeServer(valid,changed=True)]:
            with self.subTest(server=server),patch("runtime.urllib.request.build_opener",return_value=server):
                with self.assertRaises((ValueError,zipfile.BadZipFile)):
                    api.work({"repairFromArchive":"B19013"},self.context)
                self.assertFalse(any(k.startswith(("data/","complete/")) for k in self.mock.objects))

if __name__=="__main__":
    unittest.main()
