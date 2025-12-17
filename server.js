// server.js
const express = require('express');
const { MongoClient } = require('mongodb');
const dotenv = require('dotenv');

dotenv.config();

const app = express();
const PORT = process.env.PORT || 3000;

// Middleware
app.use(express.json());

// Variable globale pour la base de données
let db;

// Fonction de connexion à MongoDB
async function connectDB() {
  if (!process.env.MONGODB_URI) {
    throw new Error('❌ MONGODB_URI manquante dans .env');
  }

  console.log('🔌 Tentative de connexion à MongoDB Atlas...');

  const client = new MongoClient(process.env.MONGODB_URI, {
    // Options recommandées
    serverSelectionTimeoutMS: 5000, // timeout rapide en cas d'erreur
  });

  await client.connect();
  db = client.db('tp-products');
  console.log('✅ Connecté à MongoDB Atlas !');
}

// Route racine
app.get('/', (req, res) => {
  res.json({ message: 'API Produits - OK' });
});

// Charger les routes après la connexion
async function setupRoutes() {
  const productRoutes = require('./routes/products');
  app.use('/api/products', (req, res, next) => {
    // Injecter `db` dans la requête ou utiliser une closure
    req.db = db;
    productRoutes(req, res, next);
  });
}

// Démarrage complet du serveur
async function startServer() {
  try {
    await connectDB();
    await setupRoutes();

    app.listen(PORT, () => {
      console.log(`🚀 Serveur démarré sur http://localhost:${PORT}`);
      console.log(`🔗 Teste : http://localhost:${PORT}/api/products`);
    });
  } catch (err) {
    console.error('❌ Erreur critique au démarrage :', err.message);
    console.error('💡 Vérifie :');
    console.error('   - Ton fichier .env');
    console.error('   - Le mot de passe MongoDB');
    console.error('   - L’accès réseau (IP autorisée sur Atlas)');
    process.exit(1);
  }
}

startServer();