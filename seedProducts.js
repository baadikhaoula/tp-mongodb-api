// seedProducts.js
const { MongoClient } = require('mongodb');
const dotenv = require('dotenv');

dotenv.config();

const MONGODB_URI = process.env.MONGODB_URI;

async function seedProducts() {
  const client = new MongoClient(MONGODB_URI);
  try {
    await client.connect();
    const db = client.db('tp-products');
    const products = db.collection('products');

    console.log(' Suppression des anciens produits...');
    await products.deleteMany({});

    console.log(' Récupération des données depuis dummyjson...');
    const response = await fetch('https://dummyjson.com/products?limit=194');
    const data = await response.json();

    console.log(' Insertion des produits...');
    await products.insertMany(data.products);
    console.log(` ${data.products.length} produits insérés.`);
  } catch (err) {
    console.error(' Erreur :', err);
  } finally {
    await client.close();
  }
}

seedProducts();