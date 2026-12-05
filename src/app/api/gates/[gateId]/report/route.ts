import crypto from 'node:crypto';
import { NextResponse } from 'next/server';
import type { ReportReasonTag, ReportStatus } from '@/types/gate';
import {
  checkReportRateLimit,
  getAllGates,
  insertGateReport,
} from '@/lib/db/store';
import { getIstDateInfo, haversineMeters } from '@/lib/engine/time';

export const dynamic = 'force-dynamic';

const VALID_STATUSES: ReportStatus[] = ['OPEN', 'CLOSED'];
const VALID_REASON_TAGS: ReportReasonTag[] = [
  'train_passing',
  'freight_train',
  'long_queue',
  'just_opened',
];
const NEAR_GATE_RADIUS_METERS = 1500;

function computeReporterHash(request: Request, now: Date): string {
  const forwarded = request.headers.get('x-forwarded-for') ?? '';
  const ip = forwarded.split(',')[0]?.trim() || 'local';
  const ua = request.headers.get('user-agent') ?? 'unknown';
  const salt = process.env.REPORT_HASH_SALT ?? 'hosur-gate-default-salt';
  const { serviceDate } = getIstDateInfo(now);

  return crypto
    .createHash('sha256')
    .update(`${ip}|${ua}|${salt}|${serviceDate}`)
    .digest('hex');
}

export async function POST(
  request: Request,
  context: { params: Promise<{ gateId: string }> }
) {
  const { gateId } = await context.params;
  const now = new Date();

  const { gates } = await getAllGates();
  const gate = gates.find((g) => g.id === gateId);
  if (!gate) {
    return NextResponse.json(
      { error: `Unknown railway gate id: ${gateId}` },
      { status: 404 }
    );
  }

  let body: {
    status?: unknown;
    reasonTag?: unknown;
    coords?: { lat?: unknown; lng?: unknown };
  };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: 'Invalid JSON body' }, { status: 400 });
  }

  const reportedStatus = body.status as ReportStatus;
  if (!VALID_STATUSES.includes(reportedStatus)) {
    return NextResponse.json(
      { error: "status must be 'OPEN' or 'CLOSED'" },
      { status: 400 }
    );
  }

  let reasonTag: ReportReasonTag | null = null;
  if (typeof body.reasonTag === 'string') {
    if (!VALID_REASON_TAGS.includes(body.reasonTag as ReportReasonTag)) {
      return NextResponse.json(
        { error: 'Invalid reasonTag' },
        { status: 400 }
      );
    }
    reasonTag = body.reasonTag as ReportReasonTag;
  }

  const reporterHash = computeReporterHash(request, now);
  const rateLimit = await checkReportRateLimit(reporterHash, now);
  if (!rateLimit.allowed) {
    return NextResponse.json(
      {
        error: 'Rate limit exceeded. Please wait before submitting another check-in.',
        retryAfterSeconds: rateLimit.retryAfterSeconds,
      },
      {
        status: 429,
        headers: {
          'Retry-After': String(rateLimit.retryAfterSeconds),
        },
      }
    );
  }

  let distanceMeters: number | null = null;
  let nearGate = false;

  if (
    body.coords &&
    typeof body.coords.lat === 'number' &&
    typeof body.coords.lng === 'number' &&
    Number.isFinite(body.coords.lat) &&
    Number.isFinite(body.coords.lng)
  ) {
    distanceMeters = haversineMeters(
      gate.lat,
      gate.lng,
      body.coords.lat,
      body.coords.lng
    );
    nearGate = distanceMeters <= NEAR_GATE_RADIUS_METERS;
  }

  const trustWeight = nearGate ? 2.0 : 1.0;

  const { report, backend } = await insertGateReport(
    {
      gateId: gate.id,
      reportedStatus,
      reasonTag,
      reporterHash,
      nearGate,
      distanceMeters,
      trustWeight,
    },
    now
  );

  return NextResponse.json(
    { report, backend },
    { status: 201 }
  );
}
