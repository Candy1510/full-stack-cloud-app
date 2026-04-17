import * as pulumi from "@pulumi/pulumi";

// Import infrastructure modules.
import * as networking from "./networking";
import * as ecr from "./ecr";
import * as database from "./database";
import * as loadbalancer from "./loadbalancer";
import * as ecs from "./ecs";
import * as monitoring from "./monitoring";

// Stack exports.
export const vpcId = networking.vpcId;
export const publicSubnetIds = networking.publicSubnetIds;
export const privateSubnetIds = networking.privateSubnetIds;
export const frontendRepoUrl = ecr.frontendRepoUrl;
export const backendRepoUrl = ecr.backendRepoUrl;
export const dbEndpoint = database.dbEndpoint;
export const dbAddress = database.dbAddress;
export const albDnsName = loadbalancer.albDnsName;
export const clusterName = ecs.clusterName;
export const alarmTopicArn = monitoring.alarmTopicArn;
