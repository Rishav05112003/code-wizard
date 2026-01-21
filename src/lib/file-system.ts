import * as fs from 'fs';
import fg from 'fast-glob';

// Define the extensions we care about
const EXTENSIONS = ['js', 'ts', 'jsx', 'tsx', 'java', 'py', 'cpp', 'c', 'cs', 'go', 'rs', 'php', 'rb'];

/**
 * Scans the directory for code files, ignoring node_modules and dist.
 */
export async function scanCodeFiles(cwd: string): Promise<string[]> {
  // Create a glob pattern like: "**/*.{js,ts,java,py}"
  const pattern = `**/*.{${EXTENSIONS.join(',')}}`;

  const files = await fg(pattern, {
    cwd, // The folder where the tool is run
    ignore: ['**/node_modules/**', '**/dist/**', '**/build/**', '**/.git/**'],
    absolute: true, // Get full paths
  });

  return files;
}

/**
 * Reads a file and returns its content.
 */
export async function readFileContent(filePath: string): Promise<string> {
  try {
    return await fs.promises.readFile(filePath, 'utf-8');
  } catch (error) {
    console.error(`Error reading file ${filePath}:`, error);
    return '';
  }
}

/**
 * Writes the generated documentation to README.md
 */
export async function writeReadme(content: string, cwd: string): Promise<void> {
  const readmePath = `${cwd}/README.md`;
  await fs.promises.writeFile(readmePath, content, 'utf-8');
  console.log('✅ README.md updated successfully!');
}