import * as aws from "@pulumi/aws";
import * as pulumi from "@pulumi/pulumi";
import { cluster } from "./ecs.js";
import { alb } from "./loadbalancer.js";
import { database } from "./database.js";

// SNS topic for alarm notifications.
export const alarmTopic = new aws.sns.Topic("alarm-topic", {
    tags: { Name: "app-alarm-topic" },
});

// --- ALB Alarms ---

// Alarm when ALB 5xx errors exceed threshold.
export const alb5xxAlarm = new aws.cloudwatch.MetricAlarm("alb-5xx-alarm", {
    comparisonOperator: "GreaterThanThreshold",
    evaluationPeriods: 2,
    metricName: "HTTPCode_ELB_5XX_Count",
    namespace: "AWS/ApplicationELB",
    period: 300,
    statistic: "Sum",
    threshold: 10,
    alarmDescription: "ALB 5xx errors exceeded threshold",
    dimensions: {
        LoadBalancer: alb.arnSuffix,
    },
    alarmActions: [alarmTopic.arn],
    okActions: [alarmTopic.arn],
    treatMissingData: "notBreaching",
    tags: { Name: "alb-5xx-alarm" },
});

// Alarm when ALB target response time is too high.
export const albLatencyAlarm = new aws.cloudwatch.MetricAlarm(
    "alb-latency-alarm",
    {
        comparisonOperator: "GreaterThanThreshold",
        evaluationPeriods: 3,
        metricName: "TargetResponseTime",
        namespace: "AWS/ApplicationELB",
        period: 300,
        statistic: "Average",
        threshold: 2,
        alarmDescription: "ALB target response time exceeded 2 seconds",
        dimensions: {
            LoadBalancer: alb.arnSuffix,
        },
        alarmActions: [alarmTopic.arn],
        okActions: [alarmTopic.arn],
        treatMissingData: "notBreaching",
        tags: { Name: "alb-latency-alarm" },
    },
);

// --- RDS Alarms ---

// Alarm when RDS CPU utilization is high.
export const rdsCpuAlarm = new aws.cloudwatch.MetricAlarm("rds-cpu-alarm", {
    comparisonOperator: "GreaterThanThreshold",
    evaluationPeriods: 3,
    metricName: "CPUUtilization",
    namespace: "AWS/RDS",
    period: 300,
    statistic: "Average",
    threshold: 80,
    alarmDescription: "RDS CPU utilization exceeded 80%",
    dimensions: {
        DBInstanceIdentifier: database.identifier,
    },
    alarmActions: [alarmTopic.arn],
    okActions: [alarmTopic.arn],
    treatMissingData: "missing",
    tags: { Name: "rds-cpu-alarm" },
});

// Alarm when RDS free storage space is low.
export const rdsStorageAlarm = new aws.cloudwatch.MetricAlarm(
    "rds-storage-alarm",
    {
        comparisonOperator: "LessThanThreshold",
        evaluationPeriods: 1,
        metricName: "FreeStorageSpace",
        namespace: "AWS/RDS",
        period: 300,
        statistic: "Average",
        // 2 GB in bytes.
        threshold: 2_147_483_648,
        alarmDescription: "RDS free storage space below 2 GB",
        dimensions: {
            DBInstanceIdentifier: database.identifier,
        },
        alarmActions: [alarmTopic.arn],
        okActions: [alarmTopic.arn],
        treatMissingData: "missing",
        tags: { Name: "rds-storage-alarm" },
    },
);

// Alarm when RDS database connections are high.
export const rdsConnectionsAlarm = new aws.cloudwatch.MetricAlarm(
    "rds-connections-alarm",
    {
        comparisonOperator: "GreaterThanThreshold",
        evaluationPeriods: 2,
        metricName: "DatabaseConnections",
        namespace: "AWS/RDS",
        period: 300,
        statistic: "Average",
        threshold: 50,
        alarmDescription: "RDS database connections exceeded 50",
        dimensions: {
            DBInstanceIdentifier: database.identifier,
        },
        alarmActions: [alarmTopic.arn],
        okActions: [alarmTopic.arn],
        treatMissingData: "missing",
        tags: { Name: "rds-connections-alarm" },
    },
);

// --- ECS Alarms ---

// Alarm when ECS cluster CPU reservation is high.
export const ecsCpuAlarm = new aws.cloudwatch.MetricAlarm("ecs-cpu-alarm", {
    comparisonOperator: "GreaterThanThreshold",
    evaluationPeriods: 3,
    metricName: "CPUUtilization",
    namespace: "AWS/ECS",
    period: 300,
    statistic: "Average",
    threshold: 80,
    alarmDescription: "ECS cluster CPU utilization exceeded 80%",
    dimensions: {
        ClusterName: cluster.name,
    },
    alarmActions: [alarmTopic.arn],
    okActions: [alarmTopic.arn],
    treatMissingData: "missing",
    tags: { Name: "ecs-cpu-alarm" },
});

// Alarm when ECS cluster memory reservation is high.
export const ecsMemoryAlarm = new aws.cloudwatch.MetricAlarm(
    "ecs-memory-alarm",
    {
        comparisonOperator: "GreaterThanThreshold",
        evaluationPeriods: 3,
        metricName: "MemoryUtilization",
        namespace: "AWS/ECS",
        period: 300,
        statistic: "Average",
        threshold: 80,
        alarmDescription: "ECS cluster memory utilization exceeded 80%",
        dimensions: {
            ClusterName: cluster.name,
        },
        alarmActions: [alarmTopic.arn],
        okActions: [alarmTopic.arn],
        treatMissingData: "missing",
        tags: { Name: "ecs-memory-alarm" },
    },
);

export const alarmTopicArn = alarmTopic.arn;
