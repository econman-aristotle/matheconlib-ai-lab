import { readFileSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const ref = name => ({ Ref: name });
const sub = value => ({ 'Fn::Sub': value });
const att = (name, attribute) => ({ 'Fn::GetAtt': [name, attribute] });
const make = (Type, Properties, extra = {}) => ({ Type, Properties, ...extra });
const param = (value, Description) => ({ Type:'String', Default:value, Description,
  AllowedPattern:'^/[a-zA-Z0-9_.-]+(/[a-zA-Z0-9_.-]+)*$' });

export function buildTemplate() {
  const source = readFileSync(new URL('./handler.cjs', import.meta.url), 'utf8');
  const routes = {
    ListProblems:'GET /problems', CreateProblem:'POST /problems', SubmitSuggestion:'POST /suggestions',
    ListSuggestions:'GET /suggestions', PublishSuggestion:'POST /suggestions/{id}/publish', JoinProblem:'GET /join/{id}'
  };
  const template = {
    AWSTemplateFormatVersion:'2010-09-09',
    Description:'Private EconSolve research briefs and suggested problems. Shared credentials are stored outside the stack.',
    Parameters:{
      SiteOrigin:{Type:'String', Default:'https://main.d1y0ib0adsleqs.amplifyapp.com', AllowedPattern:'^https://[a-zA-Z0-9.-]+(:[0-9]{1,5})?$', Description:'Exact HTTPS origin of the password-protected website, without a trailing slash.'},
      ReaderKeyParameter:param('/econsolve/intake/viewer','Name of the preexisting viewer SecureString in Parameter Store.'),
      OwnerKeyParameter:param('/econsolve/intake/owner','Name of the preexisting owner SecureString in Parameter Store.')
    },
    Resources:{
      Data:make('AWS::DynamoDB::Table',{
        BillingMode:'PAY_PER_REQUEST',
        AttributeDefinitions:[{AttributeName:'pk',AttributeType:'S'},{AttributeName:'sk',AttributeType:'S'}],
        KeySchema:[{AttributeName:'pk',KeyType:'HASH'},{AttributeName:'sk',KeyType:'RANGE'}],
        SSESpecification:{SSEEnabled:true}
      },{DeletionPolicy:'Retain',UpdateReplacePolicy:'Retain'}),
      Logs:make('AWS::Logs::LogGroup',{LogGroupName:sub('/aws/lambda/${AWS::StackName}-api'),RetentionInDays:7}),
      RuntimeRole:make('AWS::IAM::Role',{
        AssumeRolePolicyDocument:{Version:'2012-10-17',Statement:[{Effect:'Allow',Principal:{Service:'lambda.amazonaws.com'},Action:'sts:AssumeRole'}]},
        Policies:[{PolicyName:'EconSolveIntake',PolicyDocument:{Version:'2012-10-17',Statement:[
          {Effect:'Allow',Action:['logs:CreateLogStream','logs:PutLogEvents'],Resource:att('Logs','Arn')},
          {Effect:'Allow',Action:['dynamodb:Query','dynamodb:PutItem','dynamodb:UpdateItem','dynamodb:GetItem'],Resource:att('Data','Arn')},
          {Effect:'Allow',Action:'ssm:GetParameters',Resource:[
            sub('arn:${AWS::Partition}:ssm:${AWS::Region}:${AWS::AccountId}:parameter${ReaderKeyParameter}'),
            sub('arn:${AWS::Partition}:ssm:${AWS::Region}:${AWS::AccountId}:parameter${OwnerKeyParameter}')
          ]}
        ]}}]
      }),
      IntakeFunction:make('AWS::Lambda::Function',{
        FunctionName:sub('${AWS::StackName}-api'), Description:'Authenticated EconSolve problem intake',
        Runtime:'nodejs22.x',Handler:'index.handler',MemorySize:256,Timeout:10,Role:att('RuntimeRole','Arn'),
        Code:{ZipFile:source},Environment:{Variables:{DATA_TABLE:ref('Data'),SITE_ORIGIN:ref('SiteOrigin'),READER_KEY_PARAM:ref('ReaderKeyParameter'),OWNER_KEY_PARAM:ref('OwnerKeyParameter')}}
      }),
      Api:make('AWS::ApiGatewayV2::Api',{
        Name:sub('${AWS::StackName}-api'),ProtocolType:'HTTP',
        CorsConfiguration:{AllowOrigins:[ref('SiteOrigin')],AllowMethods:['GET','POST','OPTIONS'],AllowHeaders:['authorization','content-type'],MaxAge:300}
      }),
      Integration:make('AWS::ApiGatewayV2::Integration',{
        ApiId:ref('Api'),IntegrationType:'AWS_PROXY',IntegrationUri:att('IntakeFunction','Arn'),PayloadFormatVersion:'2.0',TimeoutInMillis:12000
      }),
      InvokePermission:make('AWS::Lambda::Permission',{
        Action:'lambda:InvokeFunction',FunctionName:ref('IntakeFunction'),Principal:'apigateway.amazonaws.com',
        SourceAccount:ref('AWS::AccountId'),
        SourceArn:sub('arn:${AWS::Partition}:execute-api:${AWS::Region}:${AWS::AccountId}:${Api}/*/*/*')
      }),
      ...Object.fromEntries(Object.entries(routes).map(([name,RouteKey])=>[name,make('AWS::ApiGatewayV2::Route',{ApiId:ref('Api'),RouteKey,Target:sub('integrations/${Integration}')})])),
      Stage:make('AWS::ApiGatewayV2::Stage',{
        ApiId:ref('Api'),StageName:'$default',AutoDeploy:true,DefaultRouteSettings:{ThrottlingBurstLimit:12,ThrottlingRateLimit:6}
      },{DependsOn:[...Object.keys(routes),'InvokePermission']})
    },
    Outputs:{
      ApiUrl:{Description:'Private intake HTTP API base URL. Every data route requires an access key.',Value:att('Api','ApiEndpoint')},
      DataTableName:{Description:'DynamoDB table containing private EconSolve research records.',Value:ref('Data')}
    }
  };
  return template;
}
if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const json = JSON.stringify(buildTemplate(), null, 2) + '\n';
  if (process.argv[2]) writeFileSync(process.argv[2], json, 'utf8');
  else process.stdout.write(json);
}
