import { S3Client } from "@aws-sdk/client-s3";

function getRequiredEnv(name: string): string {
  const value = process.env[name];
  if (!value) throw new Error(`Missing required environment variable: ${name}`);
  return value;
}

export function getS3Settings() {
  return {
    region: getRequiredEnv("AWS_REGION"),
    bucket: getRequiredEnv("AWS_S3_BUCKET"),
    prefix: process.env.AWS_S3_EVIDENCE_PREFIX ?? "tickets",
    accessKeyId: getRequiredEnv("AWS_ACCESS_KEY_ID"),
    secretAccessKey: getRequiredEnv("AWS_SECRET_ACCESS_KEY"),
  };
}

export function createS3Client() {
  const cfg = getS3Settings();
  return new S3Client({
    region: cfg.region,
    credentials: {
      accessKeyId: cfg.accessKeyId,
      secretAccessKey: cfg.secretAccessKey,
    },
  });
}
