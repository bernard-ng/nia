export type PrivateObjectStorage = {
  put(input: {
    key: string;
    body: ReadableStream | ArrayBuffer;
    contentType: string;
  }): Promise<void>;
  createSignedDownloadUrl(key: string, expiresInSeconds: number): Promise<string>;
  delete(key: string): Promise<void>;
};
