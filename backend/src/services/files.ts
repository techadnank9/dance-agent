import fs from "node:fs/promises";
import path from "node:path";

export const resolveJobWorkspace = (...segments: string[]) => {
  return path.join(...segments);
};

export const ensureDirectory = async (directoryPath: string) => {
  await fs.mkdir(directoryPath, { recursive: true });
  return directoryPath;
};

export const writeJsonFile = async (filePath: string, data: unknown) => {
  await ensureDirectory(path.dirname(filePath));
  await fs.writeFile(filePath, `${JSON.stringify(data, null, 2)}\n`, "utf8");
  return filePath;
};
