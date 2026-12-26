type Base64File = { base64: string; contentType: string; fileName: string };

/** Hands a file made by the server to the downloads of the browser. */
export function downloadBase64File({ base64, contentType, fileName }: Base64File) {
  const bytes = Uint8Array.from(atob(base64), (character) => character.charCodeAt(0));

  downloadFile(new Blob([bytes], { type: contentType }), fileName);
}

export function downloadFile(content: Blob, fileName: string) {
  const url = URL.createObjectURL(content);
  const link = document.createElement("a");

  link.href = url;
  link.download = fileName;
  link.click();
  // The browser reads the address after the click.
  window.setTimeout(() => URL.revokeObjectURL(url), 1_000);
}
