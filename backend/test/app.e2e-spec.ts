import { ValidationPipe } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { App } from 'supertest/types.js';
import { AppModule } from './../src/app.module.js';

describe('AppController (e2e)', () => {
  let app: INestApplication<App>;
  let server: App;

  beforeEach(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = moduleFixture.createNestApplication();
    app.setGlobalPrefix('api');
    app.useGlobalPipes(
      new ValidationPipe({
        whitelist: true,
        forbidNonWhitelisted: true,
        transform: true,
      }),
    );
    await app.init();
    server = app.getHttpServer();
  });

  it('/ (GET)', () => {
    return request(server)
      .get('/api')
      .expect(200)
      .expect('Hello World!');
  });

  it('protects mess-specific endpoints when no session is supplied', async () => {
    await Promise.all([
      request(server).get('/api/messes').expect(401),
      request(server).get('/api/members').expect(401),
      request(server).get('/api/meals/daily?date=2026-12-03').expect(401),
      request(server).get('/api/deposits').expect(401),
      request(server).get('/api/expenses').expect(401),
      request(server).get('/api/reports/monthly').expect(401),
    ]);
  });

  it('persists mess workflows and downloads a monthly CSV report', async () => {
    const now = new Date();
    const year = now.getUTCFullYear();
    const month = now.getUTCMonth() + 1;
    const date = new Date(Date.UTC(year, month - 1, 2)).toISOString().slice(0, 10);
    const registerResponse = await request(server)
      .post('/api/auth/register')
      .send({
        fullName: 'Workflow Test Owner',
        messName: 'Workflow Test Mess',
        email: `workflow-${Date.now()}@example.test`,
        password: 'workflow-test-password-123',
      })
      .expect(201);
    const cookie = registerResponse.headers['set-cookie']?.[0]?.split(';')[0];
    if (!cookie) throw new Error('Registration did not issue a session cookie.');

    const session = await request(server)
      .get('/api/auth/me')
      .set('Cookie', cookie)
      .expect(200);
    expect(session.body.user.mess.role).toBe('OWNER');

    const membersResponse = await request(server)
      .get('/api/members')
      .set('Cookie', cookie)
      .expect(200);
    expect(membersResponse.body).toHaveLength(1);
    const memberId = membersResponse.body[0].id as string;

    await request(server)
      .put('/api/meals/daily')
      .set('Cookie', cookie)
      .send({
        date,
        entries: [{ memberId, lunchCount: 2, dinnerCount: 1 }],
      })
      .expect(200)
      .expect(({ body }) => {
        expect(body.entries[0]).toMatchObject({
          lunchCount: 2,
          dinnerCount: 1,
        });
      });

    await request(server)
      .put('/api/meals/monthly-charges')
      .set('Cookie', cookie)
      .send({
        year,
        month,
        entries: [{ memberId, amountTaka: 1250 }],
      })
      .expect(200);

    await request(server)
      .post('/api/deposits')
      .set('Cookie', cookie)
      .send({ memberId, amountTaka: 500, method: 'CASH', note: 'Test deposit' })
      .expect(201);

    await request(server)
      .post('/api/expenses')
      .set('Cookie', cookie)
      .send({
        category: 'Groceries',
        description: 'Test groceries',
        amountTaka: 200,
        eligibleForMeals: true,
      })
      .expect(201);

    const reportResponse = await request(server)
      .get(`/api/reports/monthly?year=${year}&month=${month}`)
      .set('Cookie', cookie)
      .expect(200);
    expect(reportResponse.body.totals).toMatchObject({
      mealChargesPaisa: 125000,
      depositsPaisa: 50000,
      expensesPaisa: 20000,
      balancePaisa: 30000,
      outstandingDuesPaisa: 75000,
    });

    const csvResponse = await request(server)
      .get(`/api/reports/monthly.csv?year=${year}&month=${month}`)
      .set('Cookie', cookie)
      .expect(200)
      .expect('Content-Type', /text\/csv/)
      .expect(
        'Content-Disposition',
        `attachment; filename="messmate-report-${year}-${String(month).padStart(2, '0')}.csv"`,
      );
    expect(csvResponse.text).toContain('Workflow Test Owner');
    expect(csvResponse.text).toContain('Outstanding dues');

    await request(server)
      .patch('/api/messes')
      .set('Cookie', cookie)
      .send({ name: 'Updated Test Mess', billingMode: 'VARIABLE' })
      .expect(200)
      .expect(({ body }) => {
        expect(body).toMatchObject({
          name: 'Updated Test Mess',
          billingMode: 'VARIABLE',
          memberCount: 1,
        });
      });

    await request(server)
      .post('/api/auth/logout')
      .set('Cookie', cookie)
      .expect(200);
    await request(server)
      .get('/api/auth/me')
      .set('Cookie', cookie)
      .expect(401);
  });

  afterEach(async () => {
    await app.close();
  });
});
