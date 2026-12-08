import type { Response } from 'express';
import { z } from 'zod';
import envConfig from '../../../config/envConfig.ts';
import type { AuthRequest } from '../../../middleware/auth.middleware.ts';
import { projectIdParamSchema } from '../../projects/schemas/projects.schema.ts';
import { findOwnedProject } from '../../workspace/repositories/workspace.repository.ts';
import { vfsService } from '../../workspace/services/workspace.service.ts';

const actions = z.enum(['start', 'status', 'stop', 'request']);
const bodySchema = z.object({
  entryPath: z.string().max(300).optional(),
  workerPath: z.string().max(300).optional(),
  method: z.enum(['GET', 'POST', 'PUT', 'PATCH', 'DELETE']).optional(),
  path: z.string().max(1000).optional(),
  body: z.unknown().optional(),
});

export async function projectSession(req: AuthRequest, res: Response): Promise<void> {
  if (!req.user) { res.status(401).json({ success: false, message: 'Unauthorized' }); return; }
  const params = projectIdParamSchema.safeParse(req.params);
  const action = actions.safeParse(req.params.action ?? 'status');
  const body = bodySchema.safeParse(req.body ?? {});
  if (!params.success || !action.success || !body.success) { res.status(400).json({ success: false, message: 'Invalid project session request.' }); return; }
  if (!envConfig.PROJECT_RUNNER_URL || !envConfig.PROJECT_RUNNER_SECRET) { res.status(503).json({ success: false, message: 'Project sessions are not configured on this server.' }); return; }
  try {
    const projectId = params.data.projectId;
    if (!await findOwnedProject(projectId, req.user.userId)) { res.status(404).json({ success: false, message: 'Project not found' }); return; }
    const files = action.data === 'start'
      ? (await vfsService.getSnapshot(projectId)).filter(file => !file.isDirectory).map(file => ({ path: file.path, content: file.content }))
      : undefined;
    const response = await fetch(`${envConfig.PROJECT_RUNNER_URL.replace(/\/+$/, '')}/${action.data}`, {
      method: 'POST',
      headers: { 'content-type': 'application/json', authorization: `Bearer ${envConfig.PROJECT_RUNNER_SECRET}` },
      body: JSON.stringify({ ...body.data, files, projectId, userId: req.user.userId }),
      signal: AbortSignal.timeout(30000),
    });
    const result = await response.json() as { error?: string };
    if (!response.ok) { res.status(400).json({ success: false, message: result.error || 'Project session failed.' }); return; }
    res.json({ success: true, data: result });
  } catch (error) {
    console.error('Project session request failed', error instanceof Error ? error.name : 'Unknown error');
    res.status(503).json({ success: false, message: 'The project runner is unavailable. Please try again.' });
  }
}
