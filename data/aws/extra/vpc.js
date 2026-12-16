export default {
  connects: [
    { icon: 'ecs', name: 'ECS / EC2', dir: 'both', how: 'Tasks/instances get ENIs in your subnets', why: 'Run app servers privately; security groups control who reaches them.' },
    { s: 'lambda', dir: 'both', how: 'VPC config → Hyperplane ENIs', why: 'Only when the function must reach private resources (RDS, ElastiCache).' },
    { icon: 'rds', name: 'RDS / Aurora', dir: 'both', how: 'DB subnet group in private subnets', why: 'Databases with no public IP, reachable only from app security groups.' },
    { s: 's3', dir: 'out', how: 'Gateway endpoint (route table entry)', why: 'Private, free access to S3 — no NAT data charges.' },
    { s: 'dynamodb', dir: 'out', how: 'Gateway endpoint', why: 'Private, free access to DynamoDB from private subnets.' },
    { icon: 'privatelink', name: 'Interface endpoints', dir: 'out', how: 'PrivateLink ENIs for SQS, Secrets Manager, Bedrock, ECR…', why: 'Reach AWS APIs without any internet path.' },
    { icon: 'elb', name: 'Load balancers', dir: 'in', how: 'ALB/NLB in public subnets', why: 'The only public entry point; forwards to private targets.' },
    { icon: 'tgw', name: 'Transit Gateway', dir: 'both', how: 'VPC attachments', why: 'Hub-and-spoke connectivity between many VPCs and on-prem.' },
    { icon: 'vpn', name: 'VPN / Direct Connect', dir: 'both', how: 'Virtual private gateway / TGW', why: 'Hybrid connectivity to hospital/corporate data centres.' },
    { s: 'route53', dir: 'both', how: 'Private hosted zones · Resolver', why: 'Internal DNS names for services inside the VPC.' },
    { s: 'cloudwatch', dir: 'out', how: 'VPC Flow Logs', why: 'Accepted/rejected traffic records for debugging and security.' },
  ],
};
