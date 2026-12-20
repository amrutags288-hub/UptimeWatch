process.env.NODE_ENV = 'test';
process.env.JWT_SECRET = 'test-secret';
process.env.ALLOW_PRIVATE_URLS = 'true';
// Use a MongoDB server version that works with the Mongoose 8 / MongoDB driver 6 used here,
// and that is cached on this machine after the first test run. Override with MONGOMS_VERSION if needed.
process.env.MONGOMS_VERSION = process.env.MONGOMS_VERSION || '7.0.14';
