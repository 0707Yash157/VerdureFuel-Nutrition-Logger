require("dotenv").config();

const express = require("express");
const cors = require("cors");
const axios = require("axios");

const app = express();

app.use(cors());
app.use(express.json());

const OPEN_FOOD_FACTS_BASE_URL = "https://world.openfoodfacts.org";

// Test route
app.get("/", (req, res) => {
  res.send("Open Food Facts Backend is running successfully");
});

// Helper function to format product nutrition data
const formatProductData = (product, source) => {
  const nutriments = product.nutriments || {};

  return {
    name:
      product.product_name ||
      product.generic_name ||
      product.brands ||
      "Unknown Product",

    brand: product.brands || "Not available",

    calories:
      nutriments["energy-kcal_100g"] ||
      nutriments["energy-kcal"] ||
      nutriments["energy-kcal_serving"] ||
      0,

    protein:
      nutriments.proteins_100g ||
      nutriments.proteins ||
      nutriments.proteins_serving ||
      0,

    fat:
      nutriments.fat_100g ||
      nutriments.fat ||
      nutriments.fat_serving ||
      0,

    carbs:
      nutriments.carbohydrates_100g ||
      nutriments.carbohydrates ||
      nutriments.carbohydrates_serving ||
      0,

    sugar:
      nutriments.sugars_100g ||
      nutriments.sugars ||
      nutriments.sugars_serving ||
      0,

    fiber:
      nutriments.fiber_100g ||
      nutriments.fiber ||
      nutriments.fiber_serving ||
      0,

    salt:
      nutriments.salt_100g ||
      nutriments.salt ||
      nutriments.salt_serving ||
      0,

    image:
      product.image_url ||
      product.image_front_url ||
      product.selected_images?.front?.display?.en ||
      "",

    quantity: product.quantity || "Not available",

    categories: product.categories || "Not available",

    ingredients: product.ingredients_text || "Not available",

    nutriScore: product.nutriscore_grade
      ? product.nutriscore_grade.toUpperCase()
      : "Not available",

    source,
  };
};

// 1. Search product by barcode
app.get("/api/barcode/:code", async (req, res) => {
  try {
    const barcode = req.params.code.trim();

    if (!barcode) {
      return res.status(400).json({
        message: "Please enter a barcode.",
      });
    }

    const response = await axios.get(
      `${OPEN_FOOD_FACTS_BASE_URL}/api/v0/product/${barcode}.json`
    );

    if (response.data.status === 0 || !response.data.product) {
      return res.status(404).json({
        message: "Product not found in Open Food Facts barcode database.",
      });
    }

    const product = response.data.product;

    res.json(formatProductData(product, "Open Food Facts Barcode API"));
  } catch (error) {
    console.log(error.message);

    res.status(500).json({
      message: "Server error while fetching barcode data.",
    });
  }
});

// 2. Search food/product by name
app.post("/api/meal", async (req, res) => {
  try {
    const { meal } = req.body;

    if (!meal || !meal.trim()) {
      return res.status(400).json({
        message: "Please enter a food or product name.",
      });
    }

    const searchTerm = meal.trim();

    const response = await axios.get(
      `${OPEN_FOOD_FACTS_BASE_URL}/cgi/search.pl`,
      {
        params: {
          search_terms: searchTerm,
          search_simple: 1,
          action: "process",
          json: 1,
          page_size: 10,
          fields:
            "product_name,generic_name,brands,nutriments,image_url,image_front_url,quantity,categories,ingredients_text,nutriscore_grade,selected_images",
        },
      }
    );

    const products = response.data.products || [];

    const validProducts = products.filter((product) => {
      return (
        product.product_name &&
        product.nutriments &&
        (
          product.nutriments["energy-kcal_100g"] ||
          product.nutriments["energy-kcal"] ||
          product.nutriments["energy-kcal_serving"]
        )
      );
    });

    if (validProducts.length === 0) {
      return res.status(404).json({
        message:
          "Food not found in Open Food Facts. Try a packaged food name, brand name, or barcode.",
      });
    }

    const bestProduct = validProducts[0];

    res.json(formatProductData(bestProduct, "Open Food Facts Search API"));
  } catch (error) {
    console.log(error.message);

    res.status(500).json({
      message: "Server error while searching food.",
    });
  }
});

// 3. Get multiple search results
app.post("/api/search-products", async (req, res) => {
  try {
    const { query } = req.body;

    if (!query || !query.trim()) {
      return res.status(400).json({
        message: "Please enter a search query.",
      });
    }

    const response = await axios.get(
      `${OPEN_FOOD_FACTS_BASE_URL}/cgi/search.pl`,
      {
        params: {
          search_terms: query.trim(),
          search_simple: 1,
          action: "process",
          json: 1,
          page_size: 10,
          fields:
            "product_name,generic_name,brands,nutriments,image_url,image_front_url,quantity,categories,ingredients_text,nutriscore_grade,selected_images",
        },
      }
    );

    const products = response.data.products || [];

    const formattedProducts = products
      .filter((product) => product.product_name)
      .map((product) =>
        formatProductData(product, "Open Food Facts Search API")
      );

    res.json(formattedProducts);
  } catch (error) {
    console.log(error.message);

    res.status(500).json({
      message: "Server error while searching products.",
    });
  }
});

const PORT = process.env.PORT || 5000;

app.listen(PORT, () => {
  console.log(`Backend running on http://localhost:${PORT}`);
});