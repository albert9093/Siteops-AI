import express from 'express';
import { getSnowflakeDashboard } from '../services/snowflake.js';

const router = express.Router();

router.get('/', async (req, res, next) => {
  try {
    const dashboard = await getSnowflakeDashboard();
    res.json(dashboard);
  } catch (error) {
    next(error);
  }
});

export default router;
