import {readFileSync, writeFileSync} from 'node:fs';
import {resolve} from 'node:path';
import {fileURLToPath} from 'node:url';
const ref=Ref=>({Ref}),sub=s=>({'Fn::Sub':s}),att=(n,a)=>({'Fn::GetAtt':[n,a]}),res=(Type,Properties,extra={})=>({Type,Properties,...extra});
export function buildTemplate(){
  const source=readFileSync(new URL('./handler.cjs',import.meta.url),'utf8');
  const routes=Object.fromEntries(['datasets','geographies','groups','variables','counties','tracts','geometry'].map(p=>
    ['Route'+p[0].toUpperCase()+p.slice(1),res('AWS::ApiGatewayV2::Route',{ApiId:ref('Api'),RouteKey:'GET /'+p,Target:sub('integrations/${Integration}')})]));
  return {AWSTemplateFormatVersion:'2010-09-09',Description:'Read-only public U.S. Census and TIGERweb data for EconSolve. No private research or intake access.',
    Parameters:{
      SiteOrigin:{Type:'String',Default:'https://main.d1y0ib0adsleqs.amplifyapp.com',AllowedPattern:'^https://[A-Za-z0-9.-]+(:[0-9]{1,5})?$'},
      CensusKeyParameter:{Type:'String',Default:'/econsolve/census/api-key',AllowedPattern:'^/[a-zA-Z0-9_.-]+(/[a-zA-Z0-9_.-]+)*$',Description:'Optional preexisting SecureString for Census Data API observations. Catalog, geometry and 2020 tract values work without it.'}
    },
    Resources:{
      Logs:res('AWS::Logs::LogGroup',{LogGroupName:sub('/aws/lambda/${AWS::StackName}-api'),RetentionInDays:7}),
      Role:res('AWS::IAM::Role',{
        AssumeRolePolicyDocument:{Version:'2012-10-17',Statement:[{Effect:'Allow',Action:'sts:AssumeRole',Principal:{Service:'lambda.amazonaws.com'}}]},
        Policies:[{PolicyName:'ReadCensusKey',PolicyDocument:{Version:'2012-10-17',Statement:[
          {Effect:'Allow',Action:['logs:CreateLogStream','logs:PutLogEvents'],Resource:att('Logs','Arn')},
          {Effect:'Allow',Action:'ssm:GetParameter',Resource:sub('arn:${AWS::Partition}:ssm:${AWS::Region}:${AWS::AccountId}:parameter${CensusKeyParameter}')}
        ]}}]}),
      Service:res('AWS::Lambda::Function',{FunctionName:sub('${AWS::StackName}-api'),Runtime:'nodejs22.x',Handler:'index.handler',Role:att('Role','Arn'),
        MemorySize:768,Timeout:28,Code:{ZipFile:source},Environment:{Variables:{CENSUS_KEY_PARAM:ref('CensusKeyParameter')}}}),
      Api:res('AWS::ApiGatewayV2::Api',{Name:sub('${AWS::StackName}-public-data'),ProtocolType:'HTTP',CorsConfiguration:{
        AllowOrigins:[ref('SiteOrigin')],AllowMethods:['GET','OPTIONS'],MaxAge:600}}),
      Integration:res('AWS::ApiGatewayV2::Integration',{ApiId:ref('Api'),IntegrationType:'AWS_PROXY',IntegrationUri:att('Service','Arn'),PayloadFormatVersion:'2.0',TimeoutInMillis:29000}),
      Permission:res('AWS::Lambda::Permission',{Action:'lambda:InvokeFunction',FunctionName:ref('Service'),Principal:'apigateway.amazonaws.com',
        SourceAccount:ref('AWS::AccountId'),SourceArn:sub('arn:${AWS::Partition}:execute-api:${AWS::Region}:${AWS::AccountId}:${Api}/*/GET/*')}),
      ...routes,
      Stage:res('AWS::ApiGatewayV2::Stage',{ApiId:ref('Api'),StageName:'$default',AutoDeploy:true,DefaultRouteSettings:{ThrottlingBurstLimit:12,ThrottlingRateLimit:4}},{DependsOn:[...Object.keys(routes),'Permission']})
    },Outputs:{ApiUrl:{Description:'Read-only catalog and tract data API',Value:att('Api','ApiEndpoint')}}};
}
if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url)){
  const output=JSON.stringify(buildTemplate(),null,2)+'\n';if(Buffer.byteLength(output)>51200)throw Error('Template exceeds direct CloudFormation upload limit.');
  if(process.argv[2])writeFileSync(process.argv[2],output);else process.stdout.write(output);
}
