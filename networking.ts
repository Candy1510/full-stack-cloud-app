import * as aws from "@pulumi/aws";
import * as awsx from "@pulumi/awsx";
import * as pulumi from "@pulumi/pulumi";

const config = new pulumi.Config();
const vpcCidr = config.get("vpcCidr") || "10.0.0.0/16";

// Create a VPC with public and private subnets across 2 AZs.
export const vpc = new awsx.ec2.Vpc("app-vpc", {
    cidrBlock: vpcCidr,
    numberOfAvailabilityZones: 2,
    subnetStrategy: "Auto",
    subnetSpecs: [
        { type: awsx.ec2.SubnetType.Public, name: "public" },
        { type: awsx.ec2.SubnetType.Private, name: "private" },
    ],
    natGateways: {
        strategy: awsx.ec2.NatGatewayStrategy.Single,
    },
    tags: { Name: "full-stack-app-vpc" },
});

export const vpcId = vpc.vpcId;
export const publicSubnetIds = vpc.publicSubnetIds;
export const privateSubnetIds = vpc.privateSubnetIds;

// Security group for the ALB - allows inbound HTTP/HTTPS from the internet.
export const albSecurityGroup = new aws.ec2.SecurityGroup("alb-sg", {
    vpcId: vpcId,
    description: "Security group for the application load balancer",
    ingress: [
        {
            protocol: "tcp",
            fromPort: 80,
            toPort: 80,
            cidrBlocks: ["0.0.0.0/0"],
            description: "Allow HTTP",
        },
        {
            protocol: "tcp",
            fromPort: 443,
            toPort: 443,
            cidrBlocks: ["0.0.0.0/0"],
            description: "Allow HTTPS",
        },
    ],
    egress: [
        {
            protocol: "-1",
            fromPort: 0,
            toPort: 0,
            cidrBlocks: ["0.0.0.0/0"],
            description: "Allow all outbound",
        },
    ],
    tags: { Name: "alb-sg" },
});

// Security group for ECS tasks - allows traffic from the ALB only.
export const ecsSecurityGroup = new aws.ec2.SecurityGroup("ecs-sg", {
    vpcId: vpcId,
    description: "Security group for ECS Fargate tasks",
    ingress: [
        {
            protocol: "tcp",
            fromPort: 3000,
            toPort: 3000,
            securityGroups: [albSecurityGroup.id],
            description: "Allow traffic from ALB to frontend",
        },
        {
            protocol: "tcp",
            fromPort: 8080,
            toPort: 8080,
            securityGroups: [albSecurityGroup.id],
            description: "Allow traffic from ALB to backend",
        },
    ],
    egress: [
        {
            protocol: "-1",
            fromPort: 0,
            toPort: 0,
            cidrBlocks: ["0.0.0.0/0"],
            description: "Allow all outbound",
        },
    ],
    tags: { Name: "ecs-sg" },
});

// Security group for RDS - allows traffic from ECS tasks only.
export const rdsSecurityGroup = new aws.ec2.SecurityGroup("rds-sg", {
    vpcId: vpcId,
    description: "Security group for RDS PostgreSQL",
    ingress: [
        {
            protocol: "tcp",
            fromPort: 5432,
            toPort: 5432,
            securityGroups: [ecsSecurityGroup.id],
            description: "Allow PostgreSQL from ECS tasks",
        },
    ],
    egress: [
        {
            protocol: "-1",
            fromPort: 0,
            toPort: 0,
            cidrBlocks: ["0.0.0.0/0"],
            description: "Allow all outbound",
        },
    ],
    tags: { Name: "rds-sg" },
});
