const { createClient } = require('redis');

const redisClient = createClient({
  url: process.env.REDIS_URL || 'redis://127.0.0.1:6379'
});

redisClient.on('error', (error) => {
  console.error('Redis error:', error.message);
});

async function connectRedis() {
  if (!redisClient.isOpen) {
    await redisClient.connect();
    console.log('Redis connected');
  }
}

async function getCache(key) {
  if (!redisClient.isReady) {
    return null;
  }

  return redisClient.get(key);
}

async function setCache(key, value, seconds) {
  if (!redisClient.isReady) {
    return;
  }

  await redisClient.setEx(key, seconds, value);
}

async function deleteCache(key) {
  if (!redisClient.isReady) {
    return;
  }

  await redisClient.del(key);
}

async function disconnectRedis() {
  if (redisClient.isOpen) {
    await redisClient.quit();
  }
}

module.exports = {
  connectRedis,
  getCache,
  setCache,
  deleteCache,
  disconnectRedis
};
