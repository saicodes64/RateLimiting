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
const key = "tokenBucket"
const CAPACITY = 10;
const REFILL_RATE = 1000; // add 1 request per 1 sec

setInterval(async() => {
  let tokens = await redis.get(key);
  tokens = tokens ? parseInt(tokens) : CAPACITY;

  let newTokens = Math.min(tokens + 1, CAPACITY)
    await redis.set(key, newTokens);
    console.log("Tokens remaining in bucket: ", newTokens);
}, REFILL_RATE);


app.get('/rate-limiting', async (req, res) => {
  let tokens = await redis.get(key);
  tokens = tokens ? parseInt(tokens) : CAPACITY;

  if(tokens > 0){
    await redis.decr(key);
    return res.status(200).json({ message : "Request accepted!"})
  } else {
    return res.status(429).json({message : "You have exceeded the request limit"})
  }
});

app.listen(PORT, () => {
  console.log(`http://localhost:3000`);
});