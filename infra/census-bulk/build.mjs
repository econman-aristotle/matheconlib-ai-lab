import { readFileSync,writeFileSync } from "node:fs";
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";
const ref = Ref => ({Ref});
const att = (n,k) => ({"Fn::GetAtt":[n,k]});
const sub = s => ({"Fn::Sub":s});
const R = (Type,Properties,more) => ({Type, Properties,...more});
export function buildTemplate(){
  const code=readFileSync(new URL("./runtime.py",import.meta.url),"utf8");
  const res={};
  res.Store=R("AWS::S3::Bucket",{
    PublicAccessBlockConfiguration:{BlockPublicAcls:true,IgnorePublicAcls:true,BlockPublicPolicy:true,RestrictPublicBuckets:true},
    OwnershipControls:{Rules:[{ObjectOwnership:"BucketOwnerEnforced"}]},
    BucketEncryption:{ServerSideEncryptionConfiguration:[{ServerSideEncryptionByDefault:{SSEAlgorithm:"AES256"}}]},
    Tags:[{Key:"Dataset",Value:"Public-Census-ACS-2024-5yr-tracts"}]
  },{DeletionPolicy:"Retain",UpdateReplacePolicy:"Retain"});
  const bucketArn=att("Store","Arn"), inside=pattern=>sub("${Store.Arn}/"+pattern);
  res.SecureStore=R("AWS::S3::BucketPolicy",{Bucket:ref("Store"),PolicyDocument:{Version:"2012-10-17",Statement:[
    {Effect:"Deny",Principal:"*",Action:"s3:*",Resource:[bucketArn,inside("*")],Condition:{Bool:{"aws:SecureTransport":"false"}}}]}});
  res.Failures=R("AWS::SQS::Queue",{FifoQueue:true,ContentBasedDeduplication:true,SqsManagedSseEnabled:true,
    MessageRetentionPeriod:1209600});
  res.Queue=R("AWS::SQS::Queue",{FifoQueue:true,ContentBasedDeduplication:true,SqsManagedSseEnabled:true,
    VisibilityTimeout:5400,MessageRetentionPeriod:1209600,RedrivePolicy:{deadLetterTargetArn:att("Failures","Arn"),maxReceiveCount:2}});
  const stmt=(Action,Resource)=>({Effect:"Allow",Action,Resource});
  const get=keys=>stmt(["s3:GetObject"],keys.map(inside));
  const makeRole=(name,rules)=>R("AWS::IAM::Role",{
    AssumeRolePolicyDocument:{Version:"2012-10-17",Statement:[{Effect:"Allow",Principal:{Service:"lambda.amazonaws.com"},Action:"sts:AssumeRole"}]},
    Policies:[{PolicyName:name,PolicyDocument:{Version:"2012-10-17",Statement:rules}}]});
  const log=n=>stmt(["logs:CreateLogStream","logs:PutLogEvents"],att(n+"Logs","Arn"));
  for(const [n,suffix] of [["Worker","import"],["Reader","read"]]){
    res[n+"Logs"]=R("AWS::Logs::LogGroup",{LogGroupName:sub("/aws/lambda/${AWS::StackName}-"+suffix),RetentionInDays:7});
  }
  res.WorkerRole=makeRole("OnePublicCensusDataset",[stmt(["s3:ListBucket"],bucketArn),
    get(["manifest/tables.json","complete/*"]),stmt(["s3:PutObject"],["complete/*","failed/*","data/*"].map(inside)),
    stmt(["sqs:ReceiveMessage","sqs:DeleteMessage","sqs:GetQueueAttributes"],att("Queue","Arn")),log("Worker")]);
  res.ReaderRole=makeRole("ReadPublicCensusDataset",[get(["manifest/tables.json","complete/*","failed/*","data/*"]),
    stmt(["s3:ListBucket"],bucketArn),log("Reader")]);
  for(const [name,suffix,handler,memory,timeout,storage] of [["Worker","import","work",1536,900,2048],["Reader","read","read",768,29,512]]){
    res[name]=R("AWS::Lambda::Function",{FunctionName:sub("${AWS::StackName}-"+suffix),Runtime:"python3.13",
      Handler:"index."+handler,Role:att(name+"Role","Arn"),MemorySize:memory,Timeout:timeout,
      EphemeralStorage:{Size:storage},Environment:{Variables:{BUCKET_NAME:ref("Store")}},Code:{ZipFile:code}});
  }
  res.ImportEvents=R("AWS::Lambda::EventSourceMapping",{FunctionName:ref("Worker"),EventSourceArn:att("Queue","Arn"),
    BatchSize:1,Enabled:true,ScalingConfig:{MaximumConcurrency:2}});
  res.Api=R("AWS::ApiGatewayV2::Api",{Name:sub("${AWS::StackName}-data"),ProtocolType:"HTTP",
    CorsConfiguration:{AllowOrigins:[ref("SiteOrigin")],AllowHeaders:["content-type"],AllowMethods:["GET"],MaxAge:3600}});
  res.Integration=R("AWS::ApiGatewayV2::Integration",{ApiId:ref("Api"),IntegrationType:"AWS_PROXY",IntegrationUri:att("Reader","Arn"),PayloadFormatVersion:"2.0"});
  res.Stage=R("AWS::ApiGatewayV2::Stage",{ApiId:ref("Api"),StageName:"$default",AutoDeploy:true,DefaultRouteSettings:{ThrottlingBurstLimit:12,ThrottlingRateLimit:6}});
  for(const [n,route] of [["Status","status"],["Values","values"]]){
    res[n]=R("AWS::ApiGatewayV2::Route",{ApiId:ref("Api"),RouteKey:"GET /"+route,Target:sub("integrations/${Integration}")});
    res[n+"Permit"]=R("AWS::Lambda::Permission",{FunctionName:ref("Reader"),Action:"lambda:InvokeFunction",Principal:"apigateway.amazonaws.com",SourceAccount:ref("AWS::AccountId"),
      SourceArn:sub("arn:${AWS::Partition}:execute-api:${AWS::Region}:${AWS::AccountId}:${Api}/*/GET/"+route)});
  }
  return {AWSTemplateFormatVersion:"2010-09-09",Description:"Single-vintage finite ACS tract archive. Public Census data only.",
    Parameters:{SiteOrigin:{Type:"String",Default:"https://main.d1y0ib0adsleqs.amplifyapp.com",AllowedPattern:"^https://[a-zA-Z0-9.-]+$"}},
    Resources:res,Outputs:{BucketName:{Value:ref("Store")},QueueUrl:{Value:ref("Queue")},DlqUrl:{Value:ref("Failures")},ApiUrl:{Value:att("Api","ApiEndpoint")}}};
}
if(process.argv[1] && import.meta.url===pathToFileURL(resolve(process.argv[1])).href){
 const serialized=JSON.stringify(buildTemplate());
 if(Buffer.byteLength(serialized)>51200) throw Error("Template exceeds CloudFormation inline limit");
 if(process.argv[2])writeFileSync(process.argv[2],serialized);else process.stdout.write(serialized+"\n");
}
