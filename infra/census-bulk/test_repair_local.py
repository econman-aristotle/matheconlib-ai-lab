"""Tests for the local operator path with in-memory S3 and ZIP fixtures."""
import json
import os
import sys
import unittest
from unittest.mock import MagicMock, patch

import repair_local as op
import runtime
from test_runtime import Bucket, RangeServer, archive_fixture

class RepairOperator(unittest.TestCase):
    def setUp(self):
        self.mock=Bucket()
        self.enterContext(patch.dict(os.environ,{"BUCKET_NAME":"unrelated-bucket"}))
        self.enterContext(patch.object(runtime,"s3",return_value=self.mock))
        self.lookup=self.enterContext(patch.object(op,"resolve_bucket",return_value="stack-owned-bucket"))
        self.server=RangeServer(archive_fixture())
        self.enterContext(patch("runtime.urllib.request.build_opener",return_value=self.server))
        self.direct=self.enterContext(patch("runtime.urllib.request.urlopen",side_effect=AssertionError("Individual source forbidden")))
    def test_default_validates_from_zip_only_without_any_writes(self):
        initial=dict(self.mock.objects)
        result=op.repair("operator","us-east-1","B19013")
        self.assertEqual((result["status"],result["rows"],result["states"]),("validated",4,2))
        self.assertEqual(self.mock.objects,initial)
        self.assertEqual(os.environ["BUCKET_NAME"],"unrelated-bucket")
        self.lookup.assert_called_once_with("operator","us-east-1")
    def test_submit_reuses_the_exact_worker_and_is_idempotent(self):
        result=op.repair("operator","us-east-1","B19013",submit=True)
        self.assertEqual(result["rows"],4)
        stamp=json.loads(self.mock.objects["complete/B19013.json"])
        self.assertEqual(stamp["source"],runtime.ARCHIVE)
        self.assertEqual(stamp["archiveCrc32"],result["archiveCrc32"])
        first_calls=self.server.calls
        self.assertTrue(op.repair("operator","us-east-1","B19013",submit=True)["skipped"])
        self.assertEqual(first_calls,self.server.calls)
        self.direct.assert_not_called()
    def test_validation_rejects_unknown_tables_and_limits_before_writes(self):
        initial=dict(self.mock.objects)
        for code in ["B99999","../run","b19013",""]:
            with self.assertRaises(ValueError): op.repair("operator","us-east-1",code,submit=True)
        for budget in [119,901]:
            with self.assertRaises(ValueError): op.repair("operator","us-east-1","B19013",timeout=budget)
        self.assertEqual(initial,self.mock.objects)
        self.assertEqual(self.server.calls,0)
    def test_operator_uses_explicit_profile_and_only_the_fixed_stack_output(self):
        boto=MagicMock()
        boto.client.return_value.describe_stacks.return_value={"Stacks":[{"StackName":op.STACK,"Outputs":[
            {"OutputKey":"BucketName","OutputValue":"econsolve-census-bulk-store-test"}]}]}
        fake={"boto3":boto,"botocore":MagicMock(),"botocore.config":MagicMock()}
        with patch.dict(sys.modules,fake):
            self.assertEqual(resolve("operator","us-east-1"),"econsolve-census-bulk-store-test")
        boto.setup_default_session.assert_called_once_with(profile_name="operator",region_name="us-east-1")
        boto.client.return_value.describe_stacks.assert_called_once_with(StackName="econsolve-census-bulk")

resolve=op.resolve_bucket
if __name__=="__main__":
    unittest.main()
