/* eslint-disable no-undef */
const chai = require('chai');
const request = require('supertest');
const { MongoMemoryServer } = require('mongodb-memory-server');
const mongoose = require('mongoose');

const expect = chai.expect;

let app;
let mongoServer;
let token;   // token for "alice"
let dogId;

const { connectDB } = require('../db');

before(async () => {
  // Start in-memory MongoDB
  mongoServer = await MongoMemoryServer.create();
  process.env.MONGODB_URI = mongoServer.getUri();
  process.env.JWT_SECRET = 'testsecret';

  // Connect DB and load app
  await connectDB(process.env.MONGODB_URI);
  app = require('../app');

  // Register and login "alice" for dog tests
  await request(app)
    .post('/api/auth/register')
    .send({ username: 'alice', password: 'hunter2' });

  const loginRes = await request(app)
    .post('/api/auth/login')
    .send({ username: 'alice', password: 'hunter2' });

  token = loginRes.body.token;
});

after(async () => {
  await mongoose.disconnect();
  if (mongoServer) await mongoServer.stop();
});

describe('User Authentication', () => {
  it('registers a new user', async () => {
    const res = await request(app)
      .post('/api/auth/register')
      .send({ username: 'charlie', password: 'pass123' });

    expect(res.status).to.equal(201);
    expect(res.body).to.have.property('username', 'charlie');
  });

  it('logs in and receives a token', async () => {
    const res = await request(app)
      .post('/api/auth/login')
      .send({ username: 'charlie', password: 'pass123' });

    expect(res.status).to.equal(200);
    expect(res.body).to.have.property('token');
  });
});

describe('Dog Adoption API', function () {
  this.timeout(30000);

  it('registers a dog', async () => {
    const res = await request(app)
    .post('/api/dogs')
    .set('Authorization', `Bearer ${token}`)
    .set('Content-Type', 'application/json') 
    .send({ 
      name: 'Rex', 
      description: 'Good boy',
      gender: 'male', 
      spayed_neutured: true,
    })

    expect(res.status).to.equal(201);
    expect(res.body).to.have.property('name', 'Rex');
    dogId = res.body._id;
  });

  it('prevents adopting your own dog', async () => {
    const res = await request(app)
      .post(`/api/dogs/${dogId}/adopt`)
      .set('Authorization', `Bearer ${token}`)
      .send({ thankYouMessage: 'ty!' });

    expect(res.status).to.equal(400);
  });

  it('creates another user and adopts the dog', async () => {
    // Register "bob"
    await request(app)
      .post('/api/auth/register')
      .send({ username: 'bob', password: 'pass1234' });

    // Login "bob"
    const login = await request(app)
      .post('/api/auth/login')
      .send({ username: 'bob', password: 'pass1234' });

    const token2 = login.body.token;

    const res = await request(app)
      .post(`/api/dogs/${dogId}/adopt`)
      .set('Authorization', `Bearer ${token2}`)
      .send({ thankYouMessage: 'Thanks for Rex!' });

    expect(res.status).to.equal(200);
    expect(res.body).to.have.property('status', 'adopted');
    expect(res.body).to.have.property('thankYouMessage', 'Thanks for Rex!');
  });

  it('blocks removing adopted dog', async () => {
    const res = await request(app)
      .delete(`/api/dogs/${dogId}`)
      .set('Authorization', `Bearer ${token}`);

    expect(res.status).to.equal(409);
  });

  it('lists my registered dogs with pagination/filter', async () => {
    const res = await request(app)
      .get('/api/dogs/mine?status=adopted&page=1&limit=5')
      .set('Authorization', `Bearer ${token}`);

    expect(res.status).to.equal(200);
    expect(res.body).to.have.property('items');
    expect(res.body.items).to.be.an('array');
  });

  it('lists my adopted dogs', async () => {
    // Login "bob" again for token
    const login = await request(app)
      .post('/api/auth/login')
      .send({ username: 'bob', password: 'pass1234' });

    const token2 = login.body.token;

    const res = await request(app)
      .get('/api/dogs/adopted/mine?page=1')
      .set('Authorization', `Bearer ${token2}`);

    expect(res.status).to.equal(200);
    expect(res.body.items).to.be.an('array');
  });

  it('returns 400 on invalid id', async () => {
    const res = await request(app)
      .delete('/api/dogs/not-an-id')
      .set('Authorization', `Bearer ${token}`);

    expect(res.status).to.equal(400);
  });
});
