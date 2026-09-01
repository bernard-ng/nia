import { describe, expect, test } from "bun:test";

import {
  DeleteObjectCommand,
  GetObjectCommand,
  PutObjectCommand,
  type S3Client,
} from "@aws-sdk/client-s3";

import { S3, parseS3Url, s3Url } from "../../../../src/core/lib/storage/s3.server";

const config = {
  accessKeyId: "access-key",
  bucket: "private-documents",
  endpoint: "http://localhost:9000",
  region: "us-east-1",
  secretAccessKey: "secret-key",
};

describe("S3", () => {
  test("round-trips object URLs", () => {
    const url = s3Url({
      bucket: config.bucket,
      key: "documents/user id/résumé.pdf",
    });

    expect(url).toBe("s3://private-documents/documents/user%20id/r%C3%A9sum%C3%A9.pdf");
    expect(parseS3Url(url)).toEqual({
      bucket: config.bucket,
      key: "documents/user id/résumé.pdf",
    });
  });

  test("uses the official S3 commands for put, get, and delete", async () => {
    const commands: unknown[] = [];
    const client = {
      send: async (command: unknown) => {
        commands.push(command);
        if (command instanceof GetObjectCommand)
          return {
            Body: { transformToByteArray: async () => Uint8Array.from([1, 2, 3]) },
            ContentLength: 3,
            ContentType: "application/pdf",
          };
        return {};
      },
    } as unknown as S3Client;
    const s3 = new S3(config, client);

    const url = await s3.put({
      body: Uint8Array.from([1, 2, 3]),
      checksum: "checksum",
      contentType: "application/pdf",
      key: "documents/user/file.pdf",
    });
    const object = await s3.get(url);
    await s3.delete(url);

    expect(commands[0]).toBeInstanceOf(PutObjectCommand);
    expect((commands[0] as PutObjectCommand).input).toMatchObject({
      Bucket: config.bucket,
      ContentLength: 3,
      ContentType: "application/pdf",
      Key: "documents/user/file.pdf",
      Metadata: { "checksum-sha256": "checksum" },
    });
    expect(commands[1]).toBeInstanceOf(GetObjectCommand);
    expect((commands[1] as GetObjectCommand).input).toEqual({
      Bucket: config.bucket,
      Key: "documents/user/file.pdf",
    });
    expect(object).toEqual({
      body: Uint8Array.from([1, 2, 3]),
      byteSize: 3,
      contentType: "application/pdf",
    });
    expect(commands[2]).toBeInstanceOf(DeleteObjectCommand);
  });

  test("rejects URLs for a different bucket", async () => {
    const client = { send: async () => ({}) } as unknown as S3Client;
    const s3 = new S3(config, client);

    expect(s3.get("s3://another-bucket/file.pdf")).rejects.toThrow("unexpected bucket");
  });
});
