import * as aws from "@pulumi/aws";

// ECR repository for the frontend container image.
export const frontendRepo = new aws.ecr.Repository("frontend-repo", {
    imageTagMutability: "MUTABLE",
    imageScanningConfiguration: {
        scanOnPush: true,
    },
    forceDelete: true,
    tags: { Name: "frontend-repo", Service: "frontend" },
});

// ECR repository for the backend container image.
export const backendRepo = new aws.ecr.Repository("backend-repo", {
    imageTagMutability: "MUTABLE",
    imageScanningConfiguration: {
        scanOnPush: true,
    },
    forceDelete: true,
    tags: { Name: "backend-repo", Service: "backend" },
});

// Lifecycle policies to keep only the last 10 images and expire untagged images.
const lifecyclePolicy = JSON.stringify({
    rules: [
        {
            rulePriority: 1,
            description: "Expire untagged images after 1 day",
            selection: {
                tagStatus: "untagged",
                countType: "sinceImagePushed",
                countUnit: "days",
                countNumber: 1,
            },
            action: { type: "expire" },
        },
        {
            rulePriority: 2,
            description: "Keep only the last 10 tagged images",
            selection: {
                tagStatus: "tagged",
                tagPrefixList: ["v"],
                countType: "imageCountMoreThan",
                countNumber: 10,
            },
            action: { type: "expire" },
        },
    ],
});

export const frontendLifecyclePolicy = new aws.ecr.LifecyclePolicy(
    "frontend-lifecycle",
    {
        repository: frontendRepo.name,
        policy: lifecyclePolicy,
    },
);

export const backendLifecyclePolicy = new aws.ecr.LifecyclePolicy(
    "backend-lifecycle",
    {
        repository: backendRepo.name,
        policy: lifecyclePolicy,
    },
);

export const frontendRepoUrl = frontendRepo.repositoryUrl;
export const backendRepoUrl = backendRepo.repositoryUrl;
