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
  const auth = readFileSync(new URL('./github-auth.cjs', import.meta.url), 'utf8');
  // An ANY proxy also receives the browser's OPTIONS request. The Lambda
  // only serves application methods, so let the HTTP API handle preflight.
  const signInRoute = method => make('AWS::ApiGatewayV2::Route',{
    ApiId:ref('Api'),RouteKey:method+' /auth/{proxy+}',Target:sub('integrations/${AuthIntegration}')
  },{Metadata:{'com.aws.cloudformation.Context':{
    why:'Send '+method+' authentication requests to the isolated sign-in function.',
    must:['Leave OPTIONS to the HTTP API so that browser preflight succeeds.']
  }}});
  const routes = {
    ListProblems:'GET /problems', CreateProblem:'POST /problems', SubmitSuggestion:'POST /suggestions',
    ListSuggestions:'GET /suggestions', PublishSuggestion:'POST /suggestions/{id}/publish', JoinProblem:'GET /join/{id}'
  };
  const template = {
    AWSTemplateFormatVersion:'2010-09-09',
    Description:'Private EconSolve research briefs, suggested problems and GitHub sign-in. Shared credentials are stored outside the stack.',
    Metadata:{AWSToolsMetrics:{AWSAgentToolkit:'aws-cloudformation@3'}},
    Parameters:{
      SiteOrigin:{Type:'String', Default:'https://main.d1y0ib0adsleqs.amplifyapp.com', AllowedPattern:'^https://[a-zA-Z0-9.-]+(:[0-9]{1,5})?$', Description:'Exact HTTPS origin of the password-protected website, without a trailing slash.'},
      ReaderKeyParameter:param('/econsolve/intake/viewer','Name of the preexisting viewer SecureString in Parameter Store.'),
      OwnerKeyParameter:param('/econsolve/intake/owner','Name of the preexisting owner SecureString in Parameter Store.'),
      GithubOAuthParameter:param('/econsolve/github/oauth','Create-only SecureString for GitHub client configuration. Created by the owner registration flow.')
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
      AuthData:make('AWS::DynamoDB::Table',{
        BillingMode:'PAY_PER_REQUEST',SSESpecification:{SSEEnabled:true},
        AttributeDefinitions:[{AttributeName:'pk',AttributeType:'S'},{AttributeName:'sk',AttributeType:'S'}],
        KeySchema:[{AttributeName:'pk',KeyType:'HASH'},{AttributeName:'sk',KeyType:'RANGE'}],
        TimeToLiveSpecification:{AttributeName:'expiresAt',Enabled:true}
      },{DeletionPolicy:'Retain',UpdateReplacePolicy:'Retain'}),
      AuthLogs:make('AWS::Logs::LogGroup',{LogGroupName:sub('/aws/lambda/${AWS::StackName}-signin'),RetentionInDays:7}),
      AuthRole:make('AWS::IAM::Role',{
        AssumeRolePolicyDocument:{Version:'2012-10-17',Statement:[{Effect:'Allow',Principal:{Service:'lambda.amazonaws.com'},Action:'sts:AssumeRole'}]},
        Policies:[{PolicyName:'EconSolveSignIn',PolicyDocument:{Version:'2012-10-17',Statement:[
          {Effect:'Allow',Action:['logs:CreateLogStream','logs:PutLogEvents'],Resource:att('AuthLogs','Arn')},
          {Effect:'Allow',Action:['dynamodb:Query','dynamodb:PutItem','dynamodb:DeleteItem','dynamodb:GetItem'],Resource:att('AuthData','Arn')},
          {Effect:'Allow',Action:'ssm:GetParameter',Resource:[
            sub('arn:${AWS::Partition}:ssm:${AWS::Region}:${AWS::AccountId}:parameter${OwnerKeyParameter}'),
            sub('arn:${AWS::Partition}:ssm:${AWS::Region}:${AWS::AccountId}:parameter${GithubOAuthParameter}')
          ]},
          {Effect:'Allow',Action:'ssm:PutParameter',Resource:sub('arn:${AWS::Partition}:ssm:${AWS::Region}:${AWS::AccountId}:parameter${GithubOAuthParameter}'),
            Condition:{StringEquals:{'ssm:Overwrite':'false'}}}
        ]}}]
      }),
      AuthFunction:make('AWS::Lambda::Function',{
        FunctionName:sub('${AWS::StackName}-signin'),Description:'GitHub identity only. No access to the private research table.',
        Runtime:'nodejs22.x',Handler:'index.handler',MemorySize:256,Timeout:23,Role:att('AuthRole','Arn'),Code:{ZipFile:auth},
        Environment:{Variables:{SITE_ORIGIN:ref('SiteOrigin'),AUTH_API:att('Api','ApiEndpoint'),AUTH_TABLE:ref('AuthData'),
          OWNER_KEY_PARAM:ref('OwnerKeyParameter'),OAUTH_KEY_PARAM:ref('GithubOAuthParameter'),GH_OWNER:'econman-aristotle',GH_OWNER_ID:'281288486'}}
      }),
      AuthIntegration:make('AWS::ApiGatewayV2::Integration',{
        ApiId:ref('Api'),IntegrationType:'AWS_PROXY',IntegrationUri:att('AuthFunction','Arn'),PayloadFormatVersion:'2.0',TimeoutInMillis:25000
      }),
      AuthPermission:make('AWS::Lambda::Permission',{Action:'lambda:InvokeFunction',FunctionName:ref('AuthFunction'),Principal:'apigateway.amazonaws.com',
        SourceAccount:ref('AWS::AccountId'),SourceArn:sub('arn:${AWS::Partition}:execute-api:${AWS::Region}:${AWS::AccountId}:${Api}/*/*/auth/*')}),
      PlayersPermission:make('AWS::Lambda::Permission',{Action:'lambda:InvokeFunction',FunctionName:ref('AuthFunction'),Principal:'apigateway.amazonaws.com',
        SourceAccount:ref('AWS::AccountId'),SourceArn:sub('arn:${AWS::Partition}:execute-api:${AWS::Region}:${AWS::AccountId}:${Api}/*/GET/players')}),
      AuthRoute:signInRoute('GET'),
      AuthPostRoute:signInRoute('POST'),
      PlayersRoute:make('AWS::ApiGatewayV2::Route',{ApiId:ref('Api'),RouteKey:'GET /players',Target:sub('integrations/${AuthIntegration}')}),
      Stage:make('AWS::ApiGatewayV2::Stage',{
        ApiId:ref('Api'),StageName:'$default',AutoDeploy:true,DefaultRouteSettings:{ThrottlingBurstLimit:12,ThrottlingRateLimit:6}
      },{DependsOn:[...Object.keys(routes),'InvokePermission','AuthPermission','PlayersPermission','AuthRoute','AuthPostRoute','PlayersRoute']})
    },
    Outputs:{
      ApiUrl:{Description:'Private intake and GitHub player sign-in API base URL.',Value:att('Api','ApiEndpoint')},
      GithubCallbackUrl:{Value:sub('${Api.ApiEndpoint}/auth/github/callback')},
      AuthTableName:{Value:ref('AuthData')},
      DataTableName:{Description:'DynamoDB table containing private EconSolve research records.',Value:ref('Data')}
    }
  };
  return template;
}
if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const json = JSON.stringify(buildTemplate(), null, 2) + '\n';
  if (Buffer.byteLength(json) > 51200) throw new Error('Template exceeds direct CloudFormation upload limit.');
  if (process.argv[2]) writeFileSync(process.argv[2], json, 'utf8');
  else process.stdout.write(json);
}
