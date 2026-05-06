import { exec } from 'child_process';
import { promisify } from 'util';
import { readFile, writeFile, mkdir } from 'fs/promises';
import { dirname } from 'path';
import axios from 'axios';

const execAsync = promisify(exec);

export async function executeCommand(args) {
  const { command } = args;
  try {
    const { stdout, stderr } = await execAsync(command, {
      cwd: process.cwd(),
      timeout: 30000,
    });
    return { success: true, stdout: stdout.trim(), stderr: stderr.trim() };
  } catch (err) {
    return { success: false, stdout: err.stdout?.trim() || '', stderr: err.stderr?.trim() || err.message };
  }
}

export async function writeFileTool(args) {
  const { path, content } = args;
  try {
    await mkdir(dirname(path), { recursive: true });
    await writeFile(path, content, 'utf8');
    return { success: true, path, bytes: Buffer.byteLength(content, 'utf8') };
  } catch (err) {
    return { success: false, error: err.message };
  }
}

export async function readFileTool(args) {
  const { path } = args;
  try {
    const content = await readFile(path, 'utf8');
    return { success: true, content };
  } catch (err) {
    return { success: false, error: err.message };
  }
}

export async function listFiles(args) {
  const { path } = args;
  try {
    const { stdout } = await execAsync(`find "${path}" -type f | head -50`);
    return { success: true, files: stdout.trim().split('\n').filter(Boolean) };
  } catch (err) {
    return { success: false, error: err.message };
  }
}

export async function fetchURL(args) {
  const { url } = args;
  try {
    const response = await axios.get(url, {
      timeout: 15000,
      headers: {
        'User-Agent': 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
        'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
        'Accept-Language': 'en-US,en;q=0.5',
      },
      maxRedirects: 5,
    });
    const html = typeof response.data === 'string' ? response.data : String(response.data);
    return {
      success: true,
      url,
      status: response.status,
      contentLength: html.length,
      content: html.slice(0, 20000),
    };
  } catch (err) {
    return { success: false, url, error: err.message };
  }
}

export async function openInBrowser(args) {
  const { path } = args;
  const platform = process.platform;
  let command;
  if (platform === 'darwin') command = `open "${path}"`;
  else if (platform === 'win32') command = `start "" "${path}"`;
  else command = `xdg-open "${path}"`;

  try {
    await execAsync(command);
    return { success: true, path, platform };
  } catch (err) {
    return { success: false, error: err.message };
  }
}

export const TOOL_MAP = {
  executeCommand,
  writeFile: writeFileTool,
  readFile: readFileTool,
  listFiles,
  fetchURL,
  openInBrowser,
};
