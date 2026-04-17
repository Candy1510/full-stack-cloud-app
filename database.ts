import * as aws from "@pulumi/aws";
import * as pulumi from "@pulumi/pulumi";
import { privateSubnetIds, rdsSecurityGroup, vpcId } from "./networking.js";

const config = new pulumi.Config();
const dbName = config.get("dbName") || "appdb";
const dbUser = config.get("dbUser") || "appuser";
const dbPassword = config.requireSecret("dbPassword");
const dbInstanceClass = config.get("dbInstanceClass") || "db.t3.micro";

// Subnet group for RDS - places the database in private subnets.
const dbSubnetGroup = new aws.rds.SubnetGroup("db-subnet-group", {
    subnetIds: privateSubnetIds,
    tags: { Name: "db-subnet-group" },
});

// RDS PostgreSQL instance.
export const database = new aws.rds.Instance("app-database", {
    engine: "postgres",
    engineVersion: "16.4",
    instanceClass: dbInstanceClass,
    allocatedStorage: 20,
    maxAllocatedStorage: 100,
    dbName: dbName,
    username: dbUser,
    password: dbPassword,
    dbSubnetGroupName: dbSubnetGroup.name,
    vpcSecurityGroupIds: [rdsSecurityGroup.id],
    multiAz: false,
    publiclyAccessible: false,
    storageEncrypted: true,
    storageType: "gp3",
    backupRetentionPeriod: 7,
    skipFinalSnapshot: true,
    deletionProtection: false,
    performanceInsightsEnabled: true,
    tags: { Name: "app-database", Service: "database" },
});

// Export connection details for use by ECS tasks.
export const dbEndpoint = database.endpoint;
export const dbAddress = database.address;
export const dbPort = database.port;
