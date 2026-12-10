
import { useEffect, useMemo, useState } from "react";
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import "./App.css";

const API_URL = "https://api.coingecko.com/api/v3";

const API_KEY = import.meta.env.VITE_COINGECKO_API_KEY;

const money = (value) =>
  new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    maximumFractionDigits: value < 1 ? 6 : 2,
  }).format(value ?? 0);

function App() {
  const [coins, setCoins] = useState([]);
  const [search, setSearch] = useState("");
  const [favorites, setFavorites] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem("crypto-favorites") || "[]");
    } catch {
      return [];
    }
  });
  const [showFavorites, setShowFavorites] = useState(false);
  const [selectedCoin, setSelectedCoin] = useState("bitcoin");
  const [chartData, setChartData] = useState([]);
  const [days, setDays] = useState(7);
  const [loading, setLoading] = useState(true);
  const [chartLoading, setChartLoading] = useState(true);
  const [error, setError] = useState("");
  const [chartError, setChartError] = useState("");

  const headers = API_KEY
    ? { "x-cg-demo-api-key": API_KEY }
    : {};

  // Fetch cryptocurrency market data
  const fetchCoins = async () => {
    setLoading(true);
    setError("");

    try {
      const response = await fetch(
        `${API_URL}/coins/markets?vs_currency=usd&order=market_cap_desc&per_page=50&page=1&sparkline=false&price_change_percentage=24h`,
        { headers }
      );

      if (!response.ok) {
        throw new Error(
          response.status === 429
            ? "API request limit reached. Please wait and try again."
            : "Could not load cryptocurrency data."
        );
      }

      const data = await response.json();
      setCoins(data);
    } catch (err) {
      setError(err.message || "Something went wrong.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchCoins();
  }, []);

  // Save favourites in the browser
  useEffect(() => {
    localStorage.setItem("crypto-favorites", JSON.stringify(favorites));
  }, [favorites]);

  // Fetch selected coin's chart
  useEffect(() => {
    const fetchChart = async () => {
      setChartLoading(true);
      setChartError("");

      try {
        const response = await fetch(
          `${API_URL}/coins/${selectedCoin}/market_chart?vs_currency=usd&days=${days}`,
          { headers }
        );

        if (!response.ok) {
          throw new Error("Could not load chart data.");
        }

        const data = await response.json();

        const formattedData = data.prices.map(([timestamp, price]) => ({
          date: new Date(timestamp).toLocaleDateString("en-US", {
            month: "short",
            day: "numeric",
            ...(days === 1 ? {
              hour: "numeric",
              minute: "2-digit",
            } : {}),
          }),
          price,
        }));

        setChartData(formattedData);
      } catch (err) {
        setChartError(err.message);
        setChartData([]);
      } finally {
        setChartLoading(false);
      }
    };

    fetchChart();
  }, [selectedCoin, days]);

  const toggleFavorite = (coinId) => {
    setFavorites((current) =>
      current.includes(coinId)
        ? current.filter((id) => id !== coinId)
        : [...current, coinId]
    );
  };

  const filteredCoins = useMemo(() => {
    return coins.filter((coin) => {
      const matchesSearch =
        coin.name.toLowerCase().includes(search.toLowerCase()) ||
        coin.symbol.toLowerCase().includes(search.toLowerCase());

      const matchesFavorites =
        !showFavorites || favorites.includes(coin.id);

      return matchesSearch && matchesFavorites;
    });
  }, [coins, search, showFavorites, favorites]);

  const selectedCoinData = coins.find(
    (coin) => coin.id === selectedCoin
  );

  const totalMarketCap = coins.reduce(
    (total, coin) => total + (coin.market_cap || 0),
    0
  );

  return (
    <div className="app">

      {/* NAVBAR */}
      <nav className="navbar">
        <a href="#home" className="brand">
          <span className="brand-icon">₿</span>
          CryptoTrack
        </a>

        <div className="nav-links">
          <a href="#home">Home</a>
          <a href="#markets">Markets</a>
          <a href="#chart">Charts</a>
        </div>

        <a href="#markets" className="nav-button">
          Explore Coins
        </a>
      </nav>

      {/* HERO */}
      <header className="hero" id="home">
        <div className="hero-content">
          <span className="hero-label">
            YOUR CRYPTO MARKET DASHBOARD
          </span>

          <h1>
            Track the crypto
            <span>market with ease.</span>
          </h1>

          <p>
            Explore cryptocurrency prices, follow market changes,
            view price charts and save your favourite coins.
          </p>

          <a href="#markets" className="hero-button">
            Explore Market →
          </a>
        </div>

        <div className="hero-visual">
          <div className="coin-circle coin-one">₿</div>
          <div className="coin-circle coin-two">Ξ</div>
          <div className="coin-circle coin-three">◎</div>
          <div className="hero-orbit"></div>
        </div>
      </header>

      <main className="main-content">

        {/* MARKET OVERVIEW */}
        <section className="overview">
          <div className="overview-heading">
            <div>
              <span className="eyebrow">MARKET OVERVIEW</span>
              <h2>Crypto at a glance</h2>
            </div>

            <button
              className="refresh-button"
              onClick={fetchCoins}
              disabled={loading}
            >
              {loading ? "Loading..." : "↻ Refresh"}
            </button>
          </div>

          <div className="overview-grid">
            <div className="overview-card">
              <span className="overview-icon">🌐</span>
              <p>Coins displayed</p>
              <h3>{coins.length || "—"}</h3>
            </div>

            <div className="overview-card">
              <span className="overview-icon">💰</span>
              <p>Combined market cap</p>
              <h3>
                {coins.length
                  ? `$${(totalMarketCap / 1e12).toFixed(2)}T`
                  : "—"}
              </h3>
            </div>

            <div className="overview-card">
              <span className="overview-icon">⭐</span>
              <p>Your favourites</p>
              <h3>{favorites.length}</h3>
            </div>
          </div>
        </section>

        {/* CHART */}
        <section className="chart-section" id="chart">
          <div className="section-heading">
            <div>
              <span className="eyebrow">PRICE ANALYSIS</span>
              <h2>Market chart</h2>
              <p>Explore historical prices for a selected coin.</p>
            </div>

            <select
              className="chart-coin-select"
              value={selectedCoin}
              onChange={(e) => setSelectedCoin(e.target.value)}
            >
              {coins.map((coin) => (
                <option key={coin.id} value={coin.id}>
                  {coin.name}
                </option>
              ))}
            </select>
          </div>

          <div className="chart-card">
            <div className="chart-top">
              <div>
                <span className="chart-coin-name">
                  {selectedCoinData?.name || "Loading coin..."}
                </span>
                <h3>
                  {selectedCoinData
                    ? money(selectedCoinData.current_price)
                    : "—"}
                </h3>
              </div>

              <div className="range-buttons">
                {[1, 7, 30].map((range) => (
                  <button
                    key={range}
                    className={days === range ? "active" : ""}
                    onClick={() => setDays(range)}
                  >
                    {range === 1 ? "24H" : `${range}D`}
                  </button>
                ))}
              </div>
            </div>

            {chartLoading ? (
              <div className="chart-message">Loading chart...</div>
            ) : chartError ? (
              <div className="chart-message">{chartError}</div>
            ) : (
              <div className="chart-container">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={chartData}>
                    <defs>
                      <linearGradient
                        id="chartGradient"
                        x1="0"
                        y1="0"
                        x2="0"
                        y2="1"
                      >
                        <stop
                          offset="0%"
                          stopColor="#3478f6"
                          stopOpacity={0.3}
                        />
                        <stop
                          offset="100%"
                          stopColor="#3478f6"
                          stopOpacity={0}
                        />
                      </linearGradient>
                    </defs>

                    <CartesianGrid
                      strokeDasharray="3 3"
                      vertical={false}
                      stroke="#e8edf5"
                    />

                    <XAxis
                      dataKey="date"
                      tick={{ fontSize: 11, fill: "#8390a5" }}
                      minTickGap={35}
                    />

                    <YAxis
                      domain={["auto", "auto"]}
                      tickFormatter={(value) =>
                        `$${Number(value).toLocaleString()}`
                      }
                      tick={{ fontSize: 11, fill: "#8390a5" }}
                      width={85}
                    />

                    <Tooltip
                      formatter={(value) => [money(value), "Price"]}
                      contentStyle={{
                        borderRadius: "10px",
                        border: "1px solid #e5eaf2",
                      }}
                    />

                    <Area
                      type="monotone"
                      dataKey="price"
                      stroke="#3478f6"
                      strokeWidth={2.5}
                      fill="url(#chartGradient)"
                    />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            )}
          </div>
        </section>

        {/* MARKET TABLE */}
        <section className="markets-section" id="markets">
          <div className="section-heading market-heading">
            <div>
              <span className="eyebrow">EXPLORE CRYPTO</span>
              <h2>Cryptocurrency prices</h2>
              <p>Browse prices and market performance.</p>
            </div>

            <div className="market-controls">
              <input
                type="search"
                placeholder="Search coins..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />

              <button
                className={showFavorites ? "filter-active" : ""}
                onClick={() => setShowFavorites(!showFavorites)}
              >
                ⭐ Favorites
              </button>
            </div>
          </div>

          {error && (
            <div className="error-message">
              {error}
              {!API_KEY && (
                <p>
                  Add your CoinGecko Demo API key to the .env file.
                </p>
              )}
            </div>
          )}

          {loading ? (
            <div className="loading-message">
              Loading cryptocurrency prices...
            </div>
          ) : (
            <div className="table-wrapper">
              <table>
                <thead>
                  <tr>
                    <th>Coin</th>
                    <th>Price</th>
                    <th>24H Change</th>
                    <th>Market Cap</th>
                    <th>Favourite</th>
                  </tr>
                </thead>

                <tbody>
                  {filteredCoins.map((coin) => {
                    const change =
                      coin.price_change_percentage_24h;

                    return (
                      <tr
                        key={coin.id}
                        className={
                          selectedCoin === coin.id
                            ? "selected-row"
                            : ""
                        }
                      >
                        <td>
                          <button
                            className="coin-name-button"
                            onClick={() => {
                              setSelectedCoin(coin.id);
                              document
                                .getElementById("chart")
                                ?.scrollIntoView({ behavior: "smooth" });
                            }}
                          >
                            <img src={coin.image} alt="" />
                            <span>
                              <strong>{coin.name}</strong>
                              <small>{coin.symbol.toUpperCase()}</small>
                            </span>
                          </button>
                        </td>

                        <td className="price-cell">
                          {money(coin.current_price)}
                        </td>

                        <td>
                          <span
                            className={
                              change >= 0 ? "positive" : "negative"
                            }
                          >
                            {change == null
                              ? "—"
                              : `${change >= 0 ? "+" : ""}${change.toFixed(2)}%`}
                          </span>
                        </td>

                        <td>
                          {money(coin.market_cap)}
                        </td>

                        <td>
                          <button
                            className={
                              favorites.includes(coin.id)
                                ? "favorite-button saved"
                                : "favorite-button"
                            }
                            onClick={() => toggleFavorite(coin.id)}
                            aria-label={`Toggle ${coin.name} favourite`}
                          >
                            {favorites.includes(coin.id) ? "★" : "☆"}
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>

              {filteredCoins.length === 0 && (
                <p className="empty-message">
                  No coins found. Try another search.
                </p>
              )}
            </div>
          )}

          <p className="data-note">
            Market data provided by CoinGecko. Prices and market
            information may be delayed.
          </p>
        </section>

      </main>

      {/* FOOTER */}
      <footer className="footer">
        <a href="#home" className="brand footer-brand">
          <span className="brand-icon">₿</span>
          CryptoTrack
        </a>

        <p>
          Your simple dashboard for exploring cryptocurrency markets.
        </p>

        <p className="footer-credit">
          Data provided by CoinGecko API.
        </p>

        <p className="copyright">
          © {new Date().getFullYear()} CryptoTrack. All rights reserved.
        </p>
      </footer>
    </div>
  );
}

export default App;
