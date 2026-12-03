import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { App } from 'supertest/types.js';
import { AppModule } from './../src/app.module.js';

describe('AppController (e2e)', () => {
  let app: INestApplication<App>;

  beforeEach(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = moduleFixture.createNestApplication();
    await app.init();
  });

  it('/ (GET)', () => {
    return request(app.getHttpServer())
      .get('/')
      .expect(200)
      .expect('Hello World!');
  });

  it('protects mess-specific endpoints when no session is supplied', async () => {
    const server = app.getHttpServer();
    await Promise.all([
      request(server).get('/messes').expect(401),
      request(server).get('/members').expect(401),
      request(server).get('/meals/daily?date=2026-12-03').expect(401),
      request(server).get('/deposits').expect(401),
      request(server).get('/expenses').expect(401),
      request(server).get('/reports/monthly').expect(401),
    ]);
  });

  afterEach(async () => {
    await app.close();
  });
});
