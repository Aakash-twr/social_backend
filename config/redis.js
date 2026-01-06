const Redis = require("ioredis");
require("dotenv").config()

// console.log("Redis connection attempt with:", {
//   host: process.env.REDIS_HOST || 'redis',
//   port: process.env.REDIS_PORT || 6379
// });

const redis = new Redis('redis://localhost:6379')

// When run using docker compose
// const redis = new Redis({
//     host: process.env.REDIS_HOST || 'redis',
//     port: process.env.REDIS_PORT || 6379,
//   })

redis.on('connect', () => {
    console.log('connected to redis ')
})

redis.on('error', (err) => {
    console.log("Redis err :", err)
})

module.exports = redis;