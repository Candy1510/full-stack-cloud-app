import * as pulumi from "@pulumi/pulumi";

// Import infrastructure modules.
import * as networking from "./networking.js";
import * as ecr from "./ecr.js";
import * as database from "./database.js";
import * as loadbalancer from "./loadbalancer.js";
import * as ecs from "./ecs.js";
import * as monitoring from "./monitoring.js";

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
