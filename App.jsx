import { useState } from "react";
import axios from "axios";
import { Html5QrcodeScanner } from "html5-qrcode";
import "./App.css";

function App() {
  const [barcode, setBarcode] = useState("");
  const [meal, setMeal] = useState("");
  const [nutrition, setNutrition] = useState(null);
  const [logs, setLogs] = useState([]);
  const [error, setError] = useState("");
  const [scannerStarted, setScannerStarted] = useState(false);
  const [loading, setLoading] = useState(false);

  const API_BASE_URL = "http://localhost:5000";

  const searchByBarcode = async (code = barcode) => {
    try {
      setError("");
      setNutrition(null);

      if (!code.trim()) {
        setError("Please enter or scan a barcode.");
        return;
      }

      setLoading(true);

      const response = await axios.get(`${API_BASE_URL}/api/barcode/${code}`);

      setNutrition(response.data);
    } catch (err) {
      setError(
        err.response?.data?.message ||
          "Product not found. Try another barcode."
      );
    } finally {
      setLoading(false);
    }
  };

  const searchByMeal = async () => {
    try {
      setError("");
      setNutrition(null);

      if (!meal.trim()) {
        setError("Please enter a food or product name.");
        return;
      }

      setLoading(true);

      const response = await axios.post(`${API_BASE_URL}/api/meal`, {
        meal,
      });

      setNutrition(response.data);
    } catch (err) {
      setError(
        err.response?.data?.message ||
          "Food not found. Try a packaged food name or brand."
      );
    } finally {
      setLoading(false);
    }
  };

  const startScanner = () => {
    setScannerStarted(true);
    setError("");

    setTimeout(() => {
      const scanner = new Html5QrcodeScanner("reader", {
        fps: 10,
        qrbox: {
          width: 250,
          height: 250,
        },
      });

      scanner.render(
        async (decodedText) => {
          setBarcode(decodedText);
          await searchByBarcode(decodedText);
          scanner.clear();
          setScannerStarted(false);
        },
        (errorMessage) => {
          console.log(errorMessage);
        }
      );
    }, 100);
  };

  const logMeal = () => {
    if (nutrition) {
      setLogs([...logs, nutrition]);
      setNutrition(null);
      setBarcode("");
      setMeal("");
    }
  };

  const clearLog = () => {
    setLogs([]);
  };

  const totalCalories = logs.reduce(
    (sum, item) => sum + Number(item.calories || 0),
    0
  );

  const totalProtein = logs.reduce(
    (sum, item) => sum + Number(item.protein || 0),
    0
  );

  const totalFat = logs.reduce(
    (sum, item) => sum + Number(item.fat || 0),
    0
  );

  const totalCarbs = logs.reduce(
    (sum, item) => sum + Number(item.carbs || 0),
    0
  );

  return (
    <div className="app">
      <header className="hero">
        <h1>VerdureFuel Nutrition Logger</h1>
        <p>
          Powered by Open Food Facts API. Scan barcode or search packaged food
          products to view nutrition details.
        </p>
      </header>

      <div className="grid">
        <div className="card">
          <h2>Scan Food Barcode</h2>
          <p className="small-text">Use camera to scan packaged food barcode.</p>
          <button onClick={startScanner}>Open Camera Scanner</button>

          {scannerStarted && (
            <div className="scanner-box">
              <div id="reader"></div>
            </div>
          )}
        </div>

        <div className="card">
          <h2>Search Barcode Manually</h2>
          <input
            type="text"
            placeholder="Enter barcode number"
            value={barcode}
            onChange={(e) => setBarcode(e.target.value)}
          />
          <button onClick={() => searchByBarcode()}>Search Barcode</button>
        </div>

        <div className="card">
          <h2>Search Food/Product Name</h2>
          <input
            type="text"
            placeholder="Example: maggi, oats, bread, milk"
            value={meal}
            onChange={(e) => setMeal(e.target.value)}
          />
          <button onClick={searchByMeal}>Search Food</button>
        </div>
      </div>

      {loading && <p className="loading">Searching nutrition data...</p>}

      {error && <p className="error">{error}</p>}

      {nutrition && (
        <div className="result">
          <h2>{nutrition.name}</h2>

          {nutrition.image && (
            <img src={nutrition.image} alt={nutrition.name} />
          )}

          <p className="small-text">
            <strong>Brand:</strong> {nutrition.brand}
          </p>

          <p className="small-text">
            <strong>Quantity:</strong> {nutrition.quantity}
          </p>

          <div className="nutrition-grid">
            <div>
              <h3>{nutrition.calories}</h3>
              <p>Calories</p>
            </div>
            <div>
              <h3>{nutrition.protein}g</h3>
              <p>Protein</p>
            </div>
            <div>
              <h3>{nutrition.fat}g</h3>
              <p>Fat</p>
            </div>
            <div>
              <h3>{nutrition.carbs}g</h3>
              <p>Carbs</p>
            </div>
          </div>

          <div className="extra-grid">
            <div>
              <strong>Sugar:</strong> {nutrition.sugar}g
            </div>
            <div>
              <strong>Fiber:</strong> {nutrition.fiber}g
            </div>
            <div>
              <strong>Salt:</strong> {nutrition.salt}g
            </div>
            <div>
              <strong>Nutri-Score:</strong> {nutrition.nutriScore}
            </div>
          </div>

          <div className="details-box">
            <p>
              <strong>Categories:</strong> {nutrition.categories}
            </p>
            <p>
              <strong>Ingredients:</strong> {nutrition.ingredients}
            </p>
            <p>
              <strong>Source:</strong> {nutrition.source}
            </p>
          </div>

          <button onClick={logMeal}>Log This Food</button>
        </div>
      )}

      <div className="dashboard">
        <div className="dashboard-header">
          <h2>Daily Nutrition Log</h2>
          {logs.length > 0 && <button onClick={clearLog}>Clear Log</button>}
        </div>

        <div className="summary">
          <div>
            <h3>{totalCalories.toFixed(1)}</h3>
            <p>Total Calories</p>
          </div>
          <div>
            <h3>{totalProtein.toFixed(1)}g</h3>
            <p>Total Protein</p>
          </div>
          <div>
            <h3>{totalFat.toFixed(1)}g</h3>
            <p>Total Fat</p>
          </div>
          <div>
            <h3>{totalCarbs.toFixed(1)}g</h3>
            <p>Total Carbs</p>
          </div>
        </div>

        {logs.length === 0 ? (
          <p className="empty">No foods logged yet.</p>
        ) : (
          logs.map((item, index) => (
            <div className="log" key={index}>
              <strong>{item.name}</strong>
              <p>
                {item.calories} kcal | {item.protein}g protein | {item.fat}g
                fat | {item.carbs}g carbs
              </p>
            </div>
          ))
        )}
      </div>
    </div>
  );
}

export default App;