const express = require('express');
const Redis = require('ioredis');
const app = express();
const PORT = 3000;
app.use(express.json());
app.set('trust proxy', true);

//Connecting to Redis
const redis = new Redis({
  host: process.env.REDIS_HOST || "127.0.0.1",
  port: process.env.REDIS_PORT || 6379
})

// Rate limiting variables
const key = "leakyBucket"
const CAPACITY = 10;
const LEAK_RATE = 1000; // remove 1 request per 1 sec

setInterval(async() => {
  const count = await redis.llen(key);

  if(count > 0){
    await redis.rpop(key);
    console.log("Request remaining in bucket: ", count - 1);
  }
}, LEAK_RATE);


app.get('/rate-limiting', async (req, res) => {
  const count = await redis.llen(key);

  if(count < CAPACITY){
    await redis.lpush(key, Date.now());
    return res.status(200).json({ message : "Request accepted!"})
  } else {
    return res.status(429).json({message : "You have exceeded the request limit"})
  }
});

app.listen(PORT, () => {
  console.log(`http://localhost:3000`);
});