/* eslint-disable @typescript-eslint/no-unsafe-argument, @typescript-eslint/no-unsafe-member-access */
import { Test } from '@nestjs/testing';
import { INestApplication, ValidationPipe } from '@nestjs/common';
import request from 'supertest';
import { AppModule } from '../src/app.module';
import { PrismaService } from '../src/database/prisma.service';

describe('Focus Timer API (e2e)', () => {
  let app: INestApplication;
  let prisma: PrismaService;
  const marker = `e2e-${Date.now()}`;
  const first = `${marker}-a@example.com`;
  const second = `${marker}-b@example.com`;

  beforeAll(async () => {
    const module = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();
    app = module.createNestApplication();
    app.useGlobalPipes(
      new ValidationPipe({
        whitelist: true,
        forbidNonWhitelisted: true,
        transform: true,
      }),
    );
    await app.init();
    prisma = app.get(PrismaService);
  });

  afterAll(async () => {
    await prisma.user.deleteMany({
      where: { email: { in: [first, second] } },
    });
    await app.close();
  });

  it('runs the authenticated, owned session lifecycle', async () => {
    const register = (email: string) =>
      request(app.getHttpServer()).post('/auth/register').send({
        name: 'Focus User',
        email,
        password: 'focuspass',
      });
    const a = await register(first).expect(201);
    const b = await register(second).expect(201);
    await register(first).expect(409);
    await request(app.getHttpServer())
      .post('/auth/login')
      .send({ email: first, password: 'wrongpass' })
      .expect(401);

    const authA = { Authorization: `Bearer ${a.body.accessToken as string}` };
    const authB = { Authorization: `Bearer ${b.body.accessToken as string}` };
    await request(app.getHttpServer()).get('/auth/me').expect(401);
    await request(app.getHttpServer())
      .get('/auth/me')
      .set(authA)
      .expect(200)
      .expect(({ body }) => {
        expect(body.email).toBe(first);
        expect(body.password).toBeUndefined();
      });

    await request(app.getHttpServer())
      .post('/sessions')
      .set(authA)
      .send({ title: '', duration: 1, extra: true })
      .expect(400);
    const created = await request(app.getHttpServer())
      .post('/sessions')
      .set(authA)
      .send({ title: 'Ship the MVP', duration: 60 })
      .expect(201);
    const id = created.body.id as string;

    await request(app.getHttpServer())
      .get(`/sessions/${id}`)
      .set(authB)
      .expect(404);
    await request(app.getHttpServer())
      .post(`/sessions/${id}/start`)
      .set(authB)
      .expect(404);
    await request(app.getHttpServer())
      .post(`/sessions/${id}/start`)
      .set(authA)
      .expect(201)
      .expect(({ body }) => expect(body.status).toBe('RUNNING'));
    await request(app.getHttpServer())
      .post(`/sessions/${id}/pause`)
      .set(authA)
      .expect(201)
      .expect(({ body }) => expect(body.status).toBe('PAUSED'));
    await request(app.getHttpServer())
      .post(`/sessions/${id}/resume`)
      .set(authA)
      .expect(201)
      .expect(({ body }) => expect(body.status).toBe('RUNNING'));
    await request(app.getHttpServer())
      .post(`/sessions/${id}/finish`)
      .set(authA)
      .expect(201)
      .expect(({ body }) => expect(body.status).toBe('FINISHED'));
    await request(app.getHttpServer())
      .post(`/sessions/${id}/pause`)
      .set(authA)
      .expect(409);
    await request(app.getHttpServer())
      .get('/sessions')
      .set(authA)
      .expect(200)
      .expect(({ body }) => expect(body[0].status).toBe('FINISHED'));
  });
});
