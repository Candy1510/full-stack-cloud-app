import * as aws from "@pulumi/aws";
import * as awsx from "@pulumi/awsx";
import * as pulumi from "@pulumi/pulumi";
import { privateSubnetIds, ecsSecurityGroup } from "./networking.js";
import { frontendRepoUrl, backendRepoUrl } from "./ecr.js";
import { dbAddress, dbPort } from "./database.js";
import { frontendTargetGroup, backendTargetGroup } from "./loadbalancer.js";

const config = new pulumi.Config();
const dbName = config.get("dbName") || "appdb";
const dbUser = config.get("dbUser") || "appuser";
const dbPassword = config.requireSecret("dbPassword");
const frontendImage = config.get("frontendImage") || "nginx:latest";
const backendImage = config.get("backendImage") || "nginx:latest";

// ECS cluster for the application.
export const cluster = new aws.ecs.Cluster("app-cluster", {
    settings: [
        {
            name: "containerInsights",
            value: "enabled",
        },
    ],
    tags: { Name: "app-cluster" },
});

// CloudWatch log groups for container logs.
const frontendLogGroup = new aws.cloudwatch.LogGroup("frontend-logs", {
    retentionInDays: 30,
    tags: { Service: "frontend" },
});

const backendLogGroup = new aws.cloudwatch.LogGroup("backend-logs", {
    retentionInDays: 30,
    tags: { Service: "backend" },
});

// Build the database connection string for the backend.
const dbConnectionString = pulumi.interpolate`postgresql://${dbUser}:${dbPassword}@${dbAddress}:${dbPort}/${dbName}`;

// Frontend Fargate service.
export const frontendService = new awsx.ecs.FargateService("frontend-svc", {
    cluster: cluster.arn,
    desiredCount: 2,
    assignPublicIp: false,
    networkConfiguration: {
        subnets: privateSubnetIds,
        securityGroups: [ecsSecurityGroup.id],
    },
    taskDefinitionArgs: {
        container: {
            name: "frontend",
            image: frontendImage,
            cpu: 256,
            memory: 512,
            essential: true,
            portMappings: [
                {
                    containerPort: 3000,
                    targetGroup: frontendTargetGroup,
                },
            ],
            environment: [
                { name: "NODE_ENV", value: "production" },
                { name: "PORT", value: "3000" },
            ],
            logConfiguration: {
                logDriver: "awslogs",
                options: {
                    "awslogs-group": frontendLogGroup.name,
                    "awslogs-region": aws.config.region || "us-east-1",
                    "awslogs-stream-prefix": "frontend",
                },
            },
        },
    },
    tags: { Name: "frontend-svc", Service: "frontend" },
});

// Backend Fargate service.
export const backendService = new awsx.ecs.FargateService("backend-svc", {
    cluster: cluster.arn,
    desiredCount: 2,
    assignPublicIp: false,
    networkConfiguration: {
        subnets: privateSubnetIds,
        securityGroups: [ecsSecurityGroup.id],
    },
    taskDefinitionArgs: {
        container: {
            name: "backend",
            image: backendImage,
            cpu: 512,
            memory: 1024,
            essential: true,
            portMappings: [
                {
                    containerPort: 8080,
                    targetGroup: backendTargetGroup,
                },
            ],
            environment: [
                { name: "NODE_ENV", value: "production" },
                { name: "PORT", value: "8080" },
                { name: "DB_NAME", value: dbName },
                { name: "DB_USER", value: dbUser },
                { name: "DATABASE_URL", value: dbConnectionString },
            ],
            logConfiguration: {
                logDriver: "awslogs",
                options: {
                    "awslogs-group": backendLogGroup.name,
                    "awslogs-region": aws.config.region || "us-east-1",
                    "awslogs-stream-prefix": "backend",
                },
            },
        },
    },
    tags: { Name: "backend-svc", Service: "backend" },
});

export const clusterName = cluster.name;
