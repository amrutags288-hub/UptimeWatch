const mongoose = require('mongoose');
const { MongoMemoryServer } = require('mongodb-memory-server');

let mongod;

// By default tests run against a throwaway in-memory MongoDB (downloaded on the first run).
// If that download is blocked, set TEST_MONGO_URI to an EMPTY database used only for tests:
// the tests delete the data in it.
exports.connect = async () => {
  if (process.env.TEST_MONGO_URI) {
    await mongoose.connect(process.env.TEST_MONGO_URI);
  } else {
    mongod = await MongoMemoryServer.create();
    await mongoose.connect(mongod.getUri());
  }
  // Make sure indexes (including the unique "one open incident" index) exist before tests run
  await Promise.all(Object.values(mongoose.models).map((m) => m.init()));
};
exports.clear = async () => {
  await Promise.all(Object.values(mongoose.connection.collections).map((c) => c.deleteMany({})));
};
exports.disconnect = async () => {
  await mongoose.disconnect();
  if (mongod) await mongod.stop();
};
