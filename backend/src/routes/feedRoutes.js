const express = require('express');
const Feed = require('../models/Feed');
const { getCache, setCache, deleteCache } = require('../config/redis');

const FEED_CACHE_KEY = 'feed:latest';
const FEED_LIMIT = 50;

function cleanText(value) {
  return typeof value === 'string' ? value.trim() : '';
}

function createFeedRoutes(io) {
  const router = express.Router();

  router.get('/', async (req, res) => {
    try {
      const cachedFeeds = await getCache(FEED_CACHE_KEY);

      if (cachedFeeds) {
        return res.json({
          cached: true,
          feeds: JSON.parse(cachedFeeds)
        });
      }

      const feeds = await Feed.find()
        .sort({ createdAt: -1 })
        .limit(FEED_LIMIT)
        .lean();

      await setCache(
        FEED_CACHE_KEY,
        JSON.stringify(feeds),
        Number(process.env.FEED_CACHE_SECONDS || 60)
      );

      res.json({
        cached: false,
        feeds
      });
    } catch (error) {
      console.error('GET /feed failed:', error.message);
      res.status(500).json({ message: 'Unable to load feeds' });
    }
  });

  router.post('/', async (req, res) => {
    try {
      const title = cleanText(req.body.title);
      const coach = cleanText(req.body.coach);
      const message = cleanText(req.body.message);
      const category = cleanText(req.body.category) || 'Coaching';

      if (!title || !coach || !message) {
        return res.status(400).json({
          message: 'Title, coach, and message are required'
        });
      }

      const feed = await Feed.create({
        title,
        coach,
        message,
        category
      });

      await deleteCache(FEED_CACHE_KEY);

      const savedFeed = feed.toObject();
      io.emit('feed:created', savedFeed);

      res.status(201).json({ feed: savedFeed });
    } catch (error) {
      console.error('POST /feed failed:', error.message);

      if (error.name === 'ValidationError') {
        return res.status(400).json({ message: 'Invalid feed data' });
      }

      res.status(500).json({ message: 'Unable to create feed' });
    }
  });

  return router;
}

module.exports = createFeedRoutes;
