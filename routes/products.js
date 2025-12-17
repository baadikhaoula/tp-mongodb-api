// routes/products.js
const express = require('express');
const router = express.Router();

// Middleware interne pour injecter `db`
router.use((req, res, next) => {
  if (!req.db) {
    return res.status(500).json({ error: 'Base de données non initialisée' });
  }
  next();
});

// GET /api/products
router.get('/', async (req, res) => {
  try {
    const db = req.db;
    const { page = 1, limit = 10, category, search, sort } = req.query;
    const pageNum = parseInt(page, 10);
    const limitNum = parseInt(limit, 10);
    const skip = (pageNum - 1) * limitNum;

    const filter = {};
    if (category) filter.category = category;
    if (search) {
      const regex = new RegExp(search, 'i');
      filter.$or = [{ title: regex }, { description: regex }];
    }

    const sortOption = {};
    if (sort) {
      const order = sort.startsWith('-') ? -1 : 1;
      const field = sort.startsWith('-') ? sort.slice(1) : sort;
      if (['price', 'rating', 'stock'].includes(field)) {
        sortOption[field] = order;
      }
    }

    const products = await db
      .collection('products')
      .find(filter)
      .sort(sortOption)
      .skip(skip)
      .limit(limitNum)
      .toArray();

    const total = await db.collection('products').countDocuments(filter);

    res.json({
      products,
      pagination: {
        currentPage: pageNum,
        totalPages: Math.ceil(total / limitNum),
        totalProducts: total,
        limit: limitNum
      }
    });
  } catch (err) {
    console.error('Erreur dans /api/products :', err);
    res.status(500).json({ error: 'Erreur serveur' });
  }
});

// GET /api/products/stats
router.get('/stats', async (req, res) => {
  try {
    const db = req.db;

    const statsByCategory = await db.collection('products').aggregate([
      { $group: {
        _id: '$category',
        totalProducts: { $sum: 1 },
        averagePrice: { $avg: '$price' },
        maxPrice: { $max: '$price' },
        minPrice: { $min: '$price' }
      }},
      { $sort: { averagePrice: -1 } },
      { $project: {
        _id: 0,
        categoryName: '$_id',
        totalProducts: 1,
        averagePrice: { $round: ['$averagePrice', 2] },
        maxPrice: 1,
        minPrice: 1
      }}
    ]).toArray();

    const topRatedExpensive = await db.collection('products').aggregate([
      { $match: { price: { $gt: 500 } } },
      { $sort: { rating: -1 } },
      { $limit: 5 },
      { $project: { _id: 0, title: 1, price: 1, rating: 1 } }
    ]).toArray();

    const brandValue = await db.collection('products').aggregate([
      { $group: {
        _id: '$brand',
        totalStock: { $sum: '$stock' },
        totalValue: { $sum: { $multiply: ['$price', '$stock'] } }
      }},
      { $project: {
        _id: 0,
        brand: '$_id',
        totalStock: 1,
        totalValue: { $round: ['$totalValue', 2] }
      }},
      { $sort: { totalValue: -1 } }
    ]).toArray();

    res.json({ statsByCategory, topRatedExpensive, brandValue });
  } catch (err) {
    console.error('Erreur dans /api/products/stats :', err);
    res.status(500).json({ error: 'Erreur agrégation' });
  }
});

module.exports = router;