const { z } = require('zod');

const createWorkspaceSchema = z.object({ name: z.string().min(1) });
const updateWorkspaceSchema = z.object({
  name: z.string().min(1).optional(),
  monthlyDocumentQuota: z.number().int().min(1).optional(),
  monthlyChatMessageQuota: z.number().int().min(1).optional(),
  plan: z.enum(['FREE', 'PRO', 'ENTERPRISE']).optional(),
});
const inviteMemberSchema = z.object({
  email: z.string().email(),
  role: z.enum(['ADMIN', 'MEMBER', 'VIEWER']).default('MEMBER'),
});
const updateMemberRoleSchema = z.object({ role: z.enum(['OWNER', 'ADMIN', 'MEMBER', 'VIEWER']) });

module.exports = { createWorkspaceSchema, updateWorkspaceSchema, inviteMemberSchema, updateMemberRoleSchema };
