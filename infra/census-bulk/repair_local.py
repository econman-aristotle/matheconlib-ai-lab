"""One operator-initiated ZIP repair using the same Census worker as AWS Lambda."""
import argparse
import json
import os
import re
import sys
import tempfile
import time

import runtime

STACK = "econsolve-census-bulk"

class Deadline:
    def __init__(self, seconds):
        self.finish = time.monotonic() + seconds

    def get_remaining_time_in_millis(self):
        return max(0, int((self.finish - time.monotonic()) * 1000))

def resolve_bucket(profile, region):
    # This is a one-shot CLI process. Set the explicit SDK session before
    # runtime's cached S3 client is created, including when the profile uses SSO.
    import boto3
    from botocore.config import Config
    boto3.setup_default_session(profile_name=profile, region_name=region)
    runtime.s3.cache_clear()
    config = Config(connect_timeout=10, read_timeout=30, retries={"mode":"standard","total_max_attempts":3})
    cf = boto3.client("cloudformation", config=config)
    stack = cf.describe_stacks(StackName=STACK)["Stacks"][0]
    if stack.get("StackName") != STACK:
        raise ValueError("Unexpected Census stack")
    outputs = [r["OutputValue"] for r in stack["Outputs"] if r["OutputKey"] == "BucketName"]
    if len(outputs) != 1 or not re.fullmatch(r"[a-z0-9][a-z0-9.-]{1,61}[a-z0-9]", outputs[0]):
        raise ValueError("Expected the Census stack's unique BucketName output")
    return outputs[0]

def repair(profile, region, table, *, submit=False, timeout=900):
    if not profile.strip() or not region.strip() or not runtime.ID.fullmatch(table):
        raise ValueError("An explicit profile, region and valid table ID are required")
    if not 120 <= timeout <= 900:
        raise ValueError("Timeout must be between 120 and 900 seconds")
    context = Deadline(timeout)
    name = resolve_bucket(profile, region)
    old = os.environ.get("BUCKET_NAME")
    os.environ["BUCKET_NAME"] = name
    runtime.manifest.cache_clear()
    try:
        if table not in runtime.manifest():
            raise ValueError("Table outside the deployed Census manifest")
        existing = runtime.load("complete/" + table + ".json", True)
        if existing:
            return {"table":table, "status":"complete", "skipped":True, "rows":existing.get("rows")}
        if submit:
            return runtime.work({"repairFromArchive":table}, context)
        with tempfile.TemporaryDirectory() as folder:
            (codes, counts, size), provenance = runtime.partition_zip(table, folder, context.finish)
        return {"table":table,"status":"validated","published":False,"rows":sum(counts.values()),
                "states":len(counts),"columns":len(codes),"sourceBytes":size,**provenance}
    finally:
        runtime.manifest.cache_clear()
        if old is None:
            os.environ.pop("BUCKET_NAME", None)
        else:
            os.environ["BUCKET_NAME"] = old

def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--profile", required=True)
    parser.add_argument("--region", required=True)
    parser.add_argument("--table", required=True)
    parser.add_argument("--timeout", type=int, default=900, help="Import time budget in seconds (120–900)")
    parser.add_argument("--submit", action="store_true",
                        help="Write the verified partitions and status to the existing stack. Default validates only.")
    args = parser.parse_args()
    result = repair(args.profile, args.region, args.table, submit=args.submit, timeout=args.timeout)
    print(json.dumps(result))
    return 0

if __name__ == "__main__":
    sys.exit(main())
