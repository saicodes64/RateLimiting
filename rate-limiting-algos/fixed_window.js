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
const WINDOW_EXPIRY = 60;
const MAX_REQ = 10;

// Rate limiting middleware
const rateLimiter = async (req, res, next) => {

  const ip = req.headers['x-forwarded-for'] || req.ip;
  const key = `rate_limit: ${ip}`;
  console.log(`IP: ${ip}`, requests);
  
  try{
    console.log(key);
    
    let requests  = await redis.get(key);

    if(requests == null){
      await redis.set(key, 1, "EX", WINDOW_EXPIRY);
      requests = 1;
    } else {
      requests = await redis.incr(key);
    }

    if(requests < MAX_REQ){
      next();
    } else {
      res.status(429).json({message : "You have exceeded the request limit"})
    }

  } catch(error){
    console.error(error);
    res.status(500).json({message : "Internal Server Error"});
  }
}

app.use(rateLimiter); // applying middleware globally

app.get('/rate-limiting', rateLimiter, (req, res) => {
  res.status(200).json({message : "API Called!"});
});

app.listen(PORT, () => {
  console.log(`http://localhost:3000`);
});