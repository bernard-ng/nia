import { cp, readdir, readFile, writeFile } from "node:fs/promises";
import { dirname, join, resolve } from "node:path";

async function moduleFiles(directory: string): Promise<string[]> {
  const entries = await readdir(directory, { withFileTypes: true });
  const files = await Promise.all(
    entries.map(async (entry) => {
      const path = join(directory, entry.name);
      if (entry.isDirectory()) return await moduleFiles(path);
      return entry.isFile() && entry.name.endsWith(".mjs") ? [path] : [];
    }),
  );
  return files.flat();
}

const outputDirectory = resolve(".output/server");
const sourceDirectory = resolve("node_modules/pdfkit/js/data");
const files = await moduleFiles(outputDirectory);
const pdfKitModules: string[] = [];

for (const file of files) {
  const source = await readFile(file, "utf8");
  if (source.includes('data/Helvetica.afm') || source.includes('data/sRGB_IEC61966_2_1.icc'))
    pdfKitModules.push(file);
}

// PDFKit finds its fonts through `__dirname`, which an ES module does not have.
const directoryShim = "const __dirname = import.meta.dirname;\n";

for (const file of pdfKitModules) {
  const source = await readFile(file, "utf8");

  if (!source.startsWith(directoryShim)) {
    await writeFile(file, directoryShim + source);
  }
}

const targetDirectories = [...new Set(pdfKitModules.map((file) => join(dirname(file), "data")))];
if (!targetDirectories.length)
  throw new Error("Could not find the bundled PDFKit module in .output/server");

for (const targetDirectory of targetDirectories)
  await cp(sourceDirectory, targetDirectory, { force: true, recursive: true });

console.info(`Copied PDFKit runtime assets to ${targetDirectories.length} server bundle location(s).`);
