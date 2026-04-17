import * as aws from "@pulumi/aws";
import { publicSubnetIds, albSecurityGroup, vpcId } from "./networking.js";

// Application Load Balancer in public subnets.
export const alb = new aws.lb.LoadBalancer("app-alb", {
    internal: false,
    loadBalancerType: "application",
    securityGroups: [albSecurityGroup.id],
    subnets: publicSubnetIds,
    enableDeletionProtection: false,
    tags: { Name: "app-alb" },
});

// Target group for the frontend service (port 3000).
export const frontendTargetGroup = new aws.lb.TargetGroup("frontend-tg", {
    port: 3000,
    protocol: "HTTP",
    targetType: "ip",
    vpcId: vpcId,
    healthCheck: {
        enabled: true,
        path: "/",
        port: "traffic-port",
        protocol: "HTTP",
        healthyThreshold: 3,
        unhealthyThreshold: 3,
        timeout: 5,
        interval: 30,
        matcher: "200",
    },
    tags: { Name: "frontend-tg", Service: "frontend" },
});

// Target group for the backend service (port 8080).
export const backendTargetGroup = new aws.lb.TargetGroup("backend-tg", {
    port: 8080,
    protocol: "HTTP",
    targetType: "ip",
    vpcId: vpcId,
    healthCheck: {
        enabled: true,
        path: "/health",
        port: "traffic-port",
        protocol: "HTTP",
        healthyThreshold: 3,
        unhealthyThreshold: 3,
        timeout: 5,
        interval: 30,
        matcher: "200",
    },
    tags: { Name: "backend-tg", Service: "backend" },
});

// HTTP listener on port 80 - routes to frontend by default.
export const httpListener = new aws.lb.Listener("http-listener", {
    loadBalancerArn: alb.arn,
    port: 80,
    protocol: "HTTP",
    defaultActions: [
        {
            type: "forward",
            targetGroupArn: frontendTargetGroup.arn,
        },
    ],
});

// Listener rule to route /api/* requests to the backend service.
export const apiListenerRule = new aws.lb.ListenerRule("api-rule", {
    listenerArn: httpListener.arn,
    priority: 100,
    conditions: [
        {
            pathPattern: {
                values: ["/api/*"],
            },
        },
    ],
    actions: [
        {
            type: "forward",
            targetGroupArn: backendTargetGroup.arn,
        },
    ],
});

export const albDnsName = alb.dnsName;
export const albArn = alb.arn;
