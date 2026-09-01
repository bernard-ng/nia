import {
  DeleteObjectCommand,
  GetObjectCommand,
  PutObjectCommand,
  S3Client,
} from "@aws-sdk/client-s3";

export type S3Config = {
  accessKeyId: string;
  bucket: string;
  endpoint: string;
  region: string;
  secretAccessKey: string;
};

type S3Location = {
  bucket: string;
  key: string;
};

export type StoredObject = {
  body: Uint8Array;
  byteSize: number;
  contentType: string | undefined;
};

export class S3 {
  readonly #bucket: string;
  readonly #client: S3Client;

  constructor(config: S3Config, client?: S3Client) {
    this.#bucket = config.bucket;
    this.#client =
      client ??
      new S3Client({
        credentials: {
          accessKeyId: config.accessKeyId,
          secretAccessKey: config.secretAccessKey,
        },
        endpoint: config.endpoint,
        forcePathStyle: true,
        region: config.region,
      });
  }

  async put(input: {
    body: Uint8Array;
    checksum: string;
    contentType: string;
    key: string;
  }): Promise<string> {
    await this.#client.send(
      new PutObjectCommand({
        Body: input.body,
        Bucket: this.#bucket,
        ContentLength: input.body.byteLength,
        ContentType: input.contentType,
        Key: input.key,
        Metadata: { "checksum-sha256": input.checksum },
      }),
    );
    return s3Url({ bucket: this.#bucket, key: input.key });
  }

  async get(url: string): Promise<StoredObject> {
    const location = this.#location(url);
    const response = await this.#client.send(
      new GetObjectCommand({ Bucket: location.bucket, Key: location.key }),
    );
    if (!response.Body) throw new Error(`Object body is unavailable for ${url}`);
    const body = await response.Body.transformToByteArray();
    return {
      body,
      byteSize: response.ContentLength ?? body.byteLength,
      contentType: response.ContentType,
    };
  }

  async delete(url: string): Promise<void> {
    const location = this.#location(url);
    await this.#client.send(
      new DeleteObjectCommand({ Bucket: location.bucket, Key: location.key }),
    );
  }

  #location(url: string) {
    const location = parseS3Url(url);
    if (location.bucket !== this.#bucket)
      throw new Error(`Object URL points to an unexpected bucket: ${location.bucket}`);
    return location;
  }
}

let s3: S3 | undefined;

export function getS3(): S3 {
  s3 ??= new S3(readS3Config());
  return s3;
}

export function s3Url({ bucket, key }: S3Location) {
  const encodedKey = key.split("/").map(encodeURIComponent).join("/");
  return `s3://${bucket}/${encodedKey}`;
}

export function parseS3Url(value: string): S3Location {
  const url = new URL(value);
  if (
    url.protocol !== "s3:" ||
    !url.hostname ||
    url.username ||
    url.password ||
    url.port ||
    url.search ||
    url.hash
  )
    throw new Error(`Invalid S3 URL: ${value}`);
  const key = url.pathname
    .slice(1)
    .split("/")
    .map((segment) => decodeURIComponent(segment))
    .join("/");
  if (!key) throw new Error(`S3 URL has no object key: ${value}`);
  return { bucket: url.hostname, key };
}

function readS3Config(): S3Config {
  return {
    accessKeyId: requiredEnvironmentVariable("S3_ACCESS_KEY_ID"),
    bucket: requiredEnvironmentVariable("S3_BUCKET"),
    endpoint: requiredEnvironmentVariable("S3_ENDPOINT"),
    region: requiredEnvironmentVariable("S3_REGION"),
    secretAccessKey: requiredEnvironmentVariable("S3_SECRET_ACCESS_KEY"),
  };
}

function requiredEnvironmentVariable(name: string) {
  const value = process.env[name]?.trim();
  if (!value) throw new Error(`${name} is required for S3`);
  return value;
}
