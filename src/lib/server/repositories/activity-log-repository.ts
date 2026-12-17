import 'server-only';
import { query } from '@/lib/server/db';
import { logger } from '@/lib/server/logger';
import type {
  ActivityLogAction,
  ActivityLogItem,
  ActivityLogModule,
  ActivityLogResponse,
  ActivityLogUserOption,
} from '@/lib/types';

type ActivityActor = {
  id?: string | null;
  email?: string | null;
  full_name?: string | null;
  role?: string | null;
  kode_satker?: string | null;
};

type HeaderLike = {
  get(name: string): string | null;
};

export type RecordActivityLogInput = {
  actor?: ActivityActor | null;
  action: ActivityLogAction | string;
  module: ActivityLogModule | string;
  entityId?: string | number | null;
  description: string;
  metadata?: Record<string, unknown> | null;
  request?: Request | null;
  headers?: HeaderLike | null;
  ipAddress?: string | null;
  userAgent?: string | null;
};

export type ActivityLogQueryOptions = {
  search?: string;
  module?: string;
  action?: string;
  userEmail?: string;
  dateFrom?: string;
  dateTo?: string;
  limit?: number;
  offset?: number;
};

let ensuredActivityLogsTable = false;

export async function ensureActivityLogsTable(): Promise<void> {
  if (ensuredActivityLogsTable) return;
  await query(`
    create table if not exists activity_logs (
      id bigserial primary key,
      user_id text,
      user_email text,
      user_name text,
      user_role text,
      kode_satker text,
      action text not null,
      module text not null,
      entity_id text,
      description text not null,
      metadata jsonb,
      ip_address text,
      user_agent text,
      created_at timestamptz not null default now()
    )
  `);
  await query('create index if not exists idx_activity_logs_created_at on activity_logs(created_at desc)');
  await query('create index if not exists idx_activity_logs_user_email on activity_logs(user_email)');
  await query('create index if not exists idx_activity_logs_module on activity_logs(module)');
  await query('create index if not exists idx_activity_logs_action on activity_logs(action)');
  ensuredActivityLogsTable = true;
}

export function extractRequestMeta(source?: Request | HeaderLike | null): {
  ipAddress: string | null;
  userAgent: string | null;
} {
  if (!source) return { ipAddress: null, userAgent: null };
  const hdrs: HeaderLike = 'headers' in source ? source.headers : source;
  const forwarded = hdrs.get('x-forwarded-for');
  const realIp = hdrs.get('x-real-ip');
  const rawIp = forwarded ? forwarded.split(',')[0]?.trim() : realIp?.trim() || null;
  const ipAddress = rawIp ? rawIp.slice(0, 100) : null;
  const rawUa = hdrs.get('user-agent')?.trim() || null;
  const userAgent = rawUa ? rawUa.slice(0, 500) : null;
  return { ipAddress, userAgent };
}

export async function recordActivityLog(input: RecordActivityLogInput): Promise<void> {
  try {
    await ensureActivityLogsTable();

    const metaFromSource = extractRequestMeta(input.request ?? input.headers ?? null);
    const ipAddress = input.ipAddress ?? metaFromSource.ipAddress ?? null;
    const userAgent = input.userAgent ?? metaFromSource.userAgent ?? null;

    const entityId =
      input.entityId === null || input.entityId === undefined || input.entityId === ''
        ? null
        : String(input.entityId);

    const metadataJson =
      input.metadata && Object.keys(input.metadata).length > 0
        ? JSON.stringify(input.metadata)
        : null;

    await query(
      `insert into activity_logs (
        user_id,
        user_email,
        user_name,
        user_role,
        kode_satker,
        action,
        module,
        entity_id,
        description,
        metadata,
        ip_address,
        user_agent
      ) values ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10::jsonb, $11, $12)`,
      [
        input.actor?.id ?? null,
        input.actor?.email ?? null,
        input.actor?.full_name ?? null,
        input.actor?.role ?? null,
        input.actor?.kode_satker ?? null,
        input.action,
        input.module,
        entityId,
        input.description,
        metadataJson,
        ipAddress,
        userAgent,
      ]
    );
  } catch (error) {
    logger.warn('Failed to record activity log', 'activity-log', {
      action: input.action,
      module: input.module,
      error: error instanceof Error ? error.message : String(error),
    });
  }
}

type RawActivityLogRow = {
  id: string | number;
  user_id: string | null;
  user_email: string | null;
  user_name: string | null;
  user_role: string | null;
  kode_satker: string | null;
  action: string;
  module: string;
  entity_id: string | null;
  description: string;
  metadata: Record<string, unknown> | string | null;
  ip_address: string | null;
  user_agent: string | null;
  created_at: Date | string;
};

function normalizeRow(row: RawActivityLogRow): ActivityLogItem {
  let metadata: Record<string, unknown> | null = null;
  if (row.metadata && typeof row.metadata === 'object') {
    metadata = row.metadata;
  } else if (typeof row.metadata === 'string') {
    try {
      const parsed = JSON.parse(row.metadata);
      if (parsed && typeof parsed === 'object') metadata = parsed as Record<string, unknown>;
    } catch {
      metadata = null;
    }
  }

  return {
    id: Number(row.id),
    user_id: row.user_id,
    user_email: row.user_email,
    user_name: row.user_name,
    user_role: row.user_role,
    kode_satker: row.kode_satker,
    action: row.action,
    module: row.module,
    entity_id: row.entity_id,
    description: row.description,
    metadata,
    ip_address: row.ip_address,
    user_agent: row.user_agent,
    created_at:
      row.created_at instanceof Date ? row.created_at.toISOString() : String(row.created_at),
  };
}

export async function getActivityLogsFromDb(
  options: ActivityLogQueryOptions = {}
): Promise<ActivityLogResponse> {
  await ensureActivityLogsTable();

  const limit = Math.min(Math.max(Number(options.limit) || 25, 1), 200);
  const offset = Math.max(Number(options.offset) || 0, 0);

  const conditions: string[] = [];
  const params: unknown[] = [];

  if (options.search?.trim()) {
    params.push(`%${options.search.trim()}%`);
    const idx = params.length;
    conditions.push(
      `(coalesce(user_name, '') ilike $${idx} or coalesce(user_email, '') ilike $${idx} or description ilike $${idx} or coalesce(entity_id, '') ilike $${idx} or coalesce(ip_address, '') ilike $${idx} or coalesce(kode_satker, '') ilike $${idx})`
    );
  }

  if (options.module?.trim() && options.module !== 'ALL') {
    params.push(options.module.trim());
    conditions.push(`module = $${params.length}`);
  }

  if (options.action?.trim() && options.action !== 'ALL') {
    params.push(options.action.trim());
    conditions.push(`action = $${params.length}`);
  }

  if (options.userEmail?.trim() && options.userEmail !== 'ALL') {
    params.push(options.userEmail.trim());
    conditions.push(`user_email = $${params.length}`);
  }

  if (options.dateFrom?.trim()) {
    params.push(options.dateFrom.trim());
    conditions.push(`(created_at at time zone 'Asia/Jakarta')::date >= $${params.length}::date`);
  }

  if (options.dateTo?.trim()) {
    params.push(options.dateTo.trim());
    conditions.push(`(created_at at time zone 'Asia/Jakarta')::date <= $${params.length}::date`);
  }

  const whereClause = conditions.length > 0 ? `where ${conditions.join(' and ')}` : '';

  const listParams = [...params, limit, offset];
  const limitParam = params.length + 1;
  const offsetParam = params.length + 2;

  const [rowsRes, countRes, summaryRes, usersRes] = await Promise.all([
    query<RawActivityLogRow>(
      `select
        id,
        user_id,
        user_email,
        user_name,
        user_role,
        kode_satker,
        action,
        module,
        entity_id,
        description,
        metadata,
        ip_address,
        user_agent,
        created_at
      from activity_logs
      ${whereClause}
      order by created_at desc, id desc
      limit $${limitParam} offset $${offsetParam}`,
      listParams
    ),
    query<{ total: string }>(
      `select count(*)::text as total from activity_logs ${whereClause}`,
      params
    ),
    query<{
      total_all: string;
      total_today: string;
      active_users_today: string;
      total_mutations: string;
    }>(`
      select
        count(*)::text as total_all,
        count(*) filter (
          where (created_at at time zone 'Asia/Jakarta')::date = (now() at time zone 'Asia/Jakarta')::date
        )::text as total_today,
        count(distinct user_email) filter (
          where user_email is not null
            and (created_at at time zone 'Asia/Jakarta')::date = (now() at time zone 'Asia/Jakarta')::date
        )::text as active_users_today,
        count(*) filter (
          where action in ('CREATE', 'UPDATE', 'DELETE', 'BULK_UPLOAD', 'UPLOAD', 'RENAME', 'APPROVE', 'REJECT')
        )::text as total_mutations
      from activity_logs
    `),
    query<{ user_email: string; user_name: string | null; user_role: string | null }>(`
      select distinct on (user_email)
        user_email,
        user_name,
        user_role
      from activity_logs
      where user_email is not null and user_email <> ''
      order by user_email asc, created_at desc
      limit 300
    `),
  ]);

  const summaryRow = summaryRes.rows[0];
  const users: ActivityLogUserOption[] = usersRes.rows.map((u) => ({
    email: u.user_email,
    name: u.user_name,
    role: u.user_role,
  }));

  return {
    logs: rowsRes.rows.map(normalizeRow),
    total: Number(countRes.rows[0]?.total ?? 0),
    summary: {
      totalAll: Number(summaryRow?.total_all ?? 0),
      totalToday: Number(summaryRow?.total_today ?? 0),
      activeUsersToday: Number(summaryRow?.active_users_today ?? 0),
      totalMutations: Number(summaryRow?.total_mutations ?? 0),
    },
    users,
  };
}
