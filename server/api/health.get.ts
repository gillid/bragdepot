import { checkHealth } from '../services/health';

export default defineEventHandler(() => checkHealth());
