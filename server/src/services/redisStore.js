const redis = require("../config/redis");

// a small store that lets express-rate-limit keep its counters in Redis
class RedisStore {
  constructor(prefix) {
    this.prefix = prefix; // like "rl:login:", so different limiters don't mix
    this.localKeys = false; // the counters are shared, not local to this process
  }

  // called once by express-rate-limit
  init(options) {
    this.windowMs = options.windowMs;
  }

  // called on every request: add 1 to this client's counter
  async increment(key) {
    const redisKey = this.prefix + key;

    // INCR adds 1 (creating the key at 1 if it is new), PTTL asks how long until it expires
    const results = await redis.multi().incr(redisKey).pttl(redisKey).exec();
    const totalHits = results[0][1];
    let msLeft = results[1][1];

    // a new key (or one that somehow has no expiry) gets the window as its lifetime
    if (msLeft < 0) {
      await redis.pexpire(redisKey, this.windowMs);
      msLeft = this.windowMs;
    }

    return { totalHits, resetTime: new Date(Date.now() + msLeft) };
  }

  // used so that successful logins are not counted
  async decrement(key) {
    await redis.decr(this.prefix + key);
  }

  async resetKey(key) {
    await redis.del(this.prefix + key);
  }
}

module.exports = RedisStore;