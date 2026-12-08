import type { INestApplication } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { Test } from '@nestjs/testing';
import { Role } from '@kampus/shared';
import request from 'supertest';
import { AppModule } from '../src/app.module.js';
import { configureApp } from '../src/app.setup.js';
import { PrismaService } from '../src/prisma/prisma.service.js';

/** academic-calendar uç noktaları: herkese açık takvim, yönetici düzenlemesi (sahte veritabanıyla). */
const day = (ymd: string) => new Date(`${ymd}T00:00:00Z`);
const final = {
  id: '7a1c2c1e-2f6a-4b6e-9d0a-3f7a1f2b8c11',
  academicYear: '2026-2027',
  term: 'FALL',
  kind: 'FINAL',
  title: 'Final sınavları',
  startDate: day('2027-01-04'),
  endDate: day('2027-01-17'),
  estimated: false,
  note: null,
  reminderSentAt: null,
  createdAt: new Date(),
  updatedAt: new Date(),
};

const prismaMock = {
  academicEvent: {
    findMany: vi.fn(async (args: { distinct?: string[] }) =>
      args.distinct ? [{ academicYear: '2026-2027' }] : [final],
    ),
    create: vi.fn(async ({ data }: { data: object }) => ({ ...final, ...data })),
  },
  auditLog: { create: vi.fn().mockResolvedValue({}) },
  $disconnect: vi.fn(),
};

describe('akademik takvim (e2e)', () => {
  let app: INestApplication;
  let jwt: JwtService;
  const as = (roles: Role[]) =>
    `Bearer ${jwt.sign({ sub: '0b9e7f3a-1c2d-4e5f-8a9b-0c1d2e3f4a5b', roles })}`;

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({ imports: [AppModule] })
      .overrideProvider(PrismaService)
      .useValue(prismaMock)
      .compile();
    app = moduleRef.createNestApplication();
    configureApp(app);
    await app.init();
    jwt = app.get(JwtService);
  });

  afterAll(async () => {
    await app.close();
  });

  const http = () => request(app.getHttpServer());

  it('GET /academic-calendar herkese açık; tarihler gün olarak döner', async () => {
    const res = await http().get('/api/v1/academic-calendar').expect(200);
    expect(res.body.data.years).toEqual(['2026-2027']);
    expect(res.body.data.events[0]).toMatchObject({
      kind: 'FINAL',
      startDate: '2027-01-04',
      endDate: '2027-01-17',
      estimated: false,
    });
    await http().get('/api/v1/academic-calendar?year=2026').expect(400);
  });

  it('düzenleme yalnızca yönetici; girdi doğrulanır', async () => {
    const body = {
      academicYear: '2026-2027',
      term: 'FALL',
      kind: 'FINAL',
      title: 'Final sınavları',
      startDate: '2027-01-04',
      endDate: '2027-01-17',
    };
    await http().post('/api/v1/admin/academic-calendar').send(body).expect(401);
    await http()
      .post('/api/v1/admin/academic-calendar')
      .set('Authorization', as([Role.STUDENT, Role.MODERATOR]))
      .send(body)
      .expect(403);
    const bad = await http()
      .post('/api/v1/admin/academic-calendar')
      .set('Authorization', as([Role.ADMIN]))
      .send({ ...body, kind: 'PARTY', startDate: '4 Ocak' })
      .expect(400);
    expect(bad.body.error.code).toBe('VALIDATION_FAILED');
    const created = await http()
      .post('/api/v1/admin/academic-calendar')
      .set('Authorization', as([Role.ADMIN]))
      .send(body)
      .expect(201);
    expect(created.body.data).toMatchObject({ title: 'Final sınavları', startDate: '2027-01-04' });
  });
});
