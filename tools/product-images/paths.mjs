import path from 'node:path';
import os from 'node:os';
export const ROOT = import.meta.dirname;
export const OUT_DIR = process.env.OUT_DIR ?? path.join(os.homedir(), 'Desktop/BioForge/produkty');
export const MOCKUP_DIR = process.env.MOCKUP_DIR ?? path.join(os.homedir(), 'Desktop/BioForge/mockupy');
export const WORK = path.join(ROOT, '.work');
