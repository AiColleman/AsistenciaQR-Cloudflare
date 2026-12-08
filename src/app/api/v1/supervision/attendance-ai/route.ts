import { supervisionHttp } from '../../../../../server/supervision/supervision_runtime.js';

export const runtime = 'nodejs';
export const POST = supervisionHttp.attendanceAi;
export const GET = supervisionHttp.attendanceAiStats;
