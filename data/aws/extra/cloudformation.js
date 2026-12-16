export default {
  connects: [
    { s: 'lambda', dir: 'both', how: 'Creates functions · calls custom-resource Lambdas', why: 'Deploys your code and lets you extend CloudFormation with custom logic.' },
    { s: 's3', dir: 'in', how: 'Templates and packaged artifacts stored in S3', why: 'Large templates (> 51 KB) and Lambda zips are uploaded to S3 first (sam/cdk do this).' },
    { icon: 'iam', name: 'IAM', dir: 'out', how: 'Creates roles/policies · service role for deploys', why: 'Least-privilege roles defined as code; deploys run with a controlled role.' },
    { icon: 'codepipeline', name: 'CodePipeline / GitHub Actions', dir: 'in', how: 'CreateChangeSet → ExecuteChangeSet', why: 'Automated, reviewed deployments from git.' },
    { s: 'cloudwatch', dir: 'in', how: 'Rollback triggers (alarms)', why: 'Roll back automatically if errors rise during/after a deploy.' },
    { s: 'sns', dir: 'out', how: 'Stack event notifications', why: 'Notify the team of deploy progress/failures.' },
    { icon: 'ssm', name: 'SSM Parameter Store', dir: 'both', how: 'Parameter types · {{resolve:ssm:…}}', why: 'Share config between stacks/environments without hard-coding.' },
    { icon: 'secretsmanager', name: 'Secrets Manager', dir: 'out', how: '{{resolve:secretsmanager:…}} dynamic references', why: 'Use secrets in resources without putting them in the template.' },
    { icon: 'organizations', name: 'Organizations (StackSets)', dir: 'out', how: 'StackSets across accounts/regions', why: 'Roll out guard rails (logging, roles, alarms) to every account.' },
  ],
};
