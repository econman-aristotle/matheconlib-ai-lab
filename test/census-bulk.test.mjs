import assert from "node:assert/strict";
import test from "node:test";
import {spawnSync} from "node:child_process";
import {buildTemplate} from "../infra/census-bulk/build.mjs";

test("Census importer only consumes bounded private queue jobs and exposes read routes",()=>{
  const template=buildTemplate(), r=template.Resources;
  assert.ok(Buffer.byteLength(JSON.stringify(template))<=51200);
  assert.deepEqual(Object.values(r).filter(x=>x.Type==="AWS::ApiGatewayV2::Route").map(x=>x.Properties.RouteKey).sort(),["GET /status","GET /values"]);
  assert.deepEqual(r.Integration.Properties.IntegrationUri,{"Fn::GetAtt":["Reader","Arn"]});
  assert.equal(r.ImportEvents.Properties.BatchSize,1);
  assert.equal(r.ImportEvents.Properties.ScalingConfig.MaximumConcurrency,2);
  assert.equal(r.Queue.Properties.RedrivePolicy.maxReceiveCount,2);
  assert.equal(r.Queue.Properties.VisibilityTimeout>=6*r.Worker.Properties.Timeout,true);
  assert.ok(!Object.values(r).some(x=>x.Type.includes("Events::Rule")||x.Type.includes("Scheduler")));
  assert.ok(Object.values(r.Store.Properties.PublicAccessBlockConfiguration).every(Boolean));
  assert.equal(r.Store.DeletionPolicy,"Retain");
  assert.equal(r.SecureStore.Properties.PolicyDocument.Statement[0].Condition.Bool["aws:SecureTransport"],"false");
  const read=r.ReaderRole.Properties.Policies[0].PolicyDocument.Statement.flatMap(x=>x.Action).sort();
  assert.deepEqual(read,["logs:CreateLogStream","logs:PutLogEvents","s3:GetObject","s3:ListBucket"]);
  assert.doesNotMatch(JSON.stringify(r.WorkerRole),/iam:|sqs:SendMessage|s3:Delete|s3:PutBucket|ssm:/);
  assert.deepEqual(r.Api.Properties.CorsConfiguration.AllowOrigins,[{Ref:"SiteOrigin"}]);
  assert.match(template.Parameters.SiteOrigin.Default,/^https:\/\/main\.[a-z0-9]+\.amplifyapp\.com$/);
});

test("offline Census stream, reader, and producer fixtures",t=>{
  const exe=process.platform==="win32"?"python":"python3";
  const version=spawnSync(exe,["-B","-c","import sys; print(sys.version_info >= (3,11))"],{encoding:"utf8"});
  if(version.error?.code==="ENOENT"||version.stdout.trim()!=="True") return t.skip("Python 3.11+ required for offline Census fixtures");
  const res=spawnSync(exe,["-B","-m","unittest","discover","-s","infra/census-bulk"],{encoding:"utf8"});
  assert.equal(res.status,0,res.stderr||res.stdout);
});
